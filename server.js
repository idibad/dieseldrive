const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
app.set('trust proxy', 1);

const PORT = process.env.PORT || 3000;

// Persistent DB path resolution:
// 1. Explicit DB_PATH env var (e.g., /var/data/dieseldrive.db)
// 2. DATA_DIR env var (e.g., Render Persistent Disk mounted at /var/data)
// 3. Local workspace fallback
const HAS_CUSTOM_DB_PATH = Boolean(process.env.DB_PATH || process.env.DATA_DIR);
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : process.env.DATA_DIR
    ? path.join(path.resolve(process.env.DATA_DIR), 'dieseldrive.db')
    : path.join(__dirname, 'dieseldrive.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

// Security & Auth Configuration
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const LOGIN_WINDOW_MS = 15 * 60 * 1000;   // 15 minutes
const LOGIN_MAX_ATTEMPTS = 5;
const loginAttempts = new Map();

let SESSION_SECRET = process.env.SESSION_SECRET || null;

// Password hashing helpers (Node native scrypt + random 16-byte salt)
function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function isScryptHash(stored) {
  return typeof stored === 'string' && /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/i.test(stored.trim());
}

function timingSafeStringEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPassword(plainPassword, storedValue) {
  if (!storedValue || typeof plainPassword !== 'string') return false;
  const trimmed = storedValue.trim();
  if (isScryptHash(trimmed)) {
    const [, salt, expectedHex] = trimmed.split('$');
    const derived = crypto.scryptSync(plainPassword, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  // Legacy plaintext compatibility (immediately upgraded to scrypt on verification)
  return timingSafeStringEqual(plainPassword, trimmed);
}

// HMAC-SHA256 Signed Session Token helpers
function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function signSessionToken(username, tokenVersion) {
  const secret = SESSION_SECRET || 'fallback-ephemeral-secret';
  const payload = {
    sub: username,
    ver: Number(tokenVersion) || 1,
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function parseAndVerifyTokenSignature(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const secret = SESSION_SECRET || 'fallback-ephemeral-secret';
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (!timingSafeStringEqual(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || !payload.sub || !payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function extractBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  if (req.body && typeof req.body.token === 'string') return req.body.token.trim();
  return '';
}

// Rate limiting helpers for /api/login
function getClientIp(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function checkLoginRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return { blocked: false };
  }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
    return { blocked: true, retryAfterSec };
  }
  return { blocked: false };
}

function recordFailedLogin(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearFailedLogins(ip) {
  loginAttempts.delete(ip);
}

// Enable CORS so frontend on GitHub Pages can communicate with backend
app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));

// Legacy SEO 301 Redirects (preserve any shared old routes)
app.get(['/4x4', '/4x4/'], (req, res) => res.redirect(301, '/4x4-repairs/'));
app.get(['/services', '/services/'], (req, res) => res.redirect(301, '/engine-repairs/'));
app.get(['/services/engine-rebuilds', '/services/engine-rebuilds/'], (req, res) => res.redirect(301, '/engine-repairs/engine-rebuilds/'));
app.get(['/tuning', '/tuning/'], (req, res) => res.redirect(301, '/engine-repairs/'));

// Block access to internal source/config/database files
app.use((req, res, next) => {
  const p = req.path.toLowerCase();
  if (
    p.startsWith('/scripts/') ||
    p.startsWith('/content/') ||
    p.startsWith('/.planning/') ||
    p.startsWith('/.git/') ||
    p.startsWith('/node_modules/') ||
    p === '/server.js' ||
    p === '/package.json' ||
    p === '/package-lock.json' ||
    p.endsWith('.db') ||
    p.endsWith('.sqlite') ||
    p.endsWith('.sqlite3') ||
    p === '/.env' ||
    p === '/.env.example'
  ) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }
  next();
});

// Serve static frontend files (real HTTP 200 on all 31 pre-rendered trailing-slash pages)
app.use(express.static(path.join(__dirname), { redirect: true }));

// 1. Initialize SQLite Database Connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Failed to open database:', err.message);
  } else {
    console.log(`Connected to SQLite database: ${DB_PATH}`);
    initDatabase();
  }
});

// Helper: Determine env-configured credentials if provided
function getEnvCredentialConfig() {
  const envUser = (process.env.ADMIN_USER || '').trim();
  const envPassHash = (process.env.ADMIN_PASS_HASH || '').trim();
  const envPassPlain = (process.env.ADMIN_PASS || '').trim();
  const hasEnvPass = Boolean(envPassHash || envPassPlain);
  return {
    configured: Boolean(envUser && hasEnvPass),
    username: envUser || 'admin',
    passwordHash: envPassHash
      ? (isScryptHash(envPassHash) ? envPassHash : hashPassword(envPassHash))
      : envPassPlain
        ? hashPassword(envPassPlain)
        : hashPassword('admin')
  };
}

// 2. Database Schema Initialization & Secure Credential Bootstrap
function initDatabase() {
  db.serialize(() => {
    // Bookings Table
    db.run(`
      CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        firstName TEXT NOT NULL,
        lastName TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        vehicleMake TEXT,
        vehicleModel TEXT,
        vehicleYear INTEGER,
        serviceType TEXT,
        preferredDate TEXT,
        preferredTime TEXT,
        additionalNotes TEXT,
        attachedFileName TEXT,
        status TEXT DEFAULT 'Pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Reviews Table
    db.run(`
      CREATE TABLE IF NOT EXISTS reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        vehicle TEXT NOT NULL,
        rating INTEGER NOT NULL,
        quote TEXT NOT NULL,
        avatar TEXT,
        category TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Review Invites Table (One-time links)
    db.run(`
      CREATE TABLE IF NOT EXISTS review_invites (
        token TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        vehicle TEXT NOT NULL,
        status TEXT DEFAULT 'Pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Server Secrets Table (persists HMAC signing secret across restarts when DB persists)
    db.run(`
      CREATE TABLE IF NOT EXISTS server_secrets (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    if (!SESSION_SECRET) {
      db.get("SELECT value FROM server_secrets WHERE key = 'session_secret'", (err, row) => {
        if (row && row.value) {
          SESSION_SECRET = row.value;
        } else {
          SESSION_SECRET = crypto.randomBytes(32).toString('hex');
          db.run(
            "INSERT OR REPLACE INTO server_secrets (key, value, updated_at) VALUES ('session_secret', ?, CURRENT_TIMESTAMP)",
            [SESSION_SECRET]
          );
        }
      });
    }

    // Admin Credentials Table (hashed password + token_version for instant revocation)
    db.run(`
      CREATE TABLE IF NOT EXISTS admin_credentials (
        id INTEGER PRIMARY KEY,
        username TEXT NOT NULL,
        password TEXT NOT NULL,
        token_version INTEGER NOT NULL DEFAULT 1,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, () => {
      // Ensure token_version column exists on older SQLite databases
      db.all("PRAGMA table_info(admin_credentials)", (err, cols) => {
        if (!err && Array.isArray(cols) && !cols.some((c) => c.name === 'token_version')) {
          db.run("ALTER TABLE admin_credentials ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1");
        }

        // Initialize or migrate admin credentials cleanly
        db.get("SELECT * FROM admin_credentials WHERE id = 1", (err2, row) => {
          if (err2) {
            console.error('Failed to read admin credentials:', err2.message);
            return;
          }
          const envCfg = getEnvCredentialConfig();

          if (!row) {
            // Fresh DB (e.g. after ephemeral deploy): seed from env vars if configured
            db.run(
              "INSERT OR REPLACE INTO admin_credentials (id, username, password, token_version, updated_at) VALUES (1, ?, ?, 1, CURRENT_TIMESTAMP)",
              [envCfg.username, envCfg.passwordHash],
              () => {
                if (envCfg.configured) {
                  console.log(`Admin credentials initialized from environment variables for user "${envCfg.username}".`);
                } else {
                  console.warn('WARNING: ADMIN_USER / ADMIN_PASS_HASH environment variables are not set. Using fallback credentials until configured.');
                }
              }
            );
          } else if (!isScryptHash(row.password)) {
            // Transparently upgrade any legacy plaintext DB password to salted scrypt hash
            const upgradedHash = hashPassword(row.password);
            db.run(
              "UPDATE admin_credentials SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1",
              [upgradedHash],
              () => console.log('Upgraded legacy plaintext admin password to salted scrypt hash.')
            );
          }
        });
      });
    });

    // Pre-populate Default Bookings for Owner preview if empty (only when DB has no rows)
    db.get("SELECT COUNT(*) AS count FROM bookings", (err, row) => {
      if (row && row.count === 0) {
        const stmt = db.prepare(`
          INSERT INTO bookings (firstName, lastName, email, phone, vehicleMake, vehicleModel, vehicleYear, serviceType, preferredDate, preferredTime, additionalNotes, attachedFileName, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        stmt.run("John", "Miller", "john.miller@example.com", "021 998 8871", "Toyota", "Hilux", 2019, "Engine repair", "2026-11-26", "Morning (8:00 AM - 12:00 PM)", "Cold-start roughness and fuel injector check.", null, "Confirmed");
        stmt.run("David", "Patel", "david.patel@example.com", "022 123 4567", "Toyota", "Land Cruiser", 2017, "Engine rebuild", "2026-11-28", "Afternoon (12:00 PM - 5:00 PM)", "Engine overheating and loss of compression — requesting rebuild quote.", null, "Pending");
        stmt.finalize();
      }
    });
  });
}

// Authentication Middleware for Admin Endpoints
function requireAdmin(req, res, next) {
  const token = extractBearerToken(req);
  const payload = parseAndVerifyTokenSignature(token);
  if (!payload) {
    return res.status(401).json({ error: 'Unauthorized: please sign in again.' });
  }

  db.get("SELECT username, token_version FROM admin_credentials WHERE id = 1", (err, row) => {
    if (err || !row) {
      return res.status(401).json({ error: 'Unauthorized: session invalid.' });
    }
    const currentVer = Number(row.token_version) || 1;
    if (!timingSafeStringEqual(payload.sub, row.username) || Number(payload.ver) !== currentVer) {
      return res.status(401).json({ error: 'Session expired because credentials were updated. Please sign in again.' });
    }
    req.adminUser = row.username;
    next();
  });
}

// 3. API ROUTES

// Admin Login Route (Rate-limited, scrypt verified, HMAC session token)
app.post('/api/login', (req, res) => {
  const ip = getClientIp(req);
  const limit = checkLoginRateLimit(ip);
  if (limit.blocked) {
    const mins = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return res.status(429).json({
      success: false,
      error: `Too many failed sign-in attempts. Please wait ${mins} minute(s) and try again.`
    });
  }

  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');

  if (!username || !password) {
    return res.status(400).json({ success: false, error: 'Username and password are required.' });
  }

  db.get("SELECT * FROM admin_credentials WHERE id = 1", (err, row) => {
    if (err) return res.status(500).json({ success: false, error: 'Authentication service error.' });

    const envCfg = getEnvCredentialConfig();
    const validUser = row ? row.username : envCfg.username;
    const validHash = row ? row.password : envCfg.passwordHash;
    const tokenVer = row ? (Number(row.token_version) || 1) : 1;

    const userMatches = timingSafeStringEqual(username, validUser);
    const passMatches = verifyPassword(password, validHash);

    if (userMatches && passMatches) {
      clearFailedLogins(ip);
      // Upgrade legacy plaintext if needed
      if (row && !isScryptHash(row.password)) {
        db.run("UPDATE admin_credentials SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [hashPassword(password)]);
      }
      const token = signSessionToken(validUser, tokenVer);
      res.json({ success: true, token, username: validUser });
    } else {
      recordFailedLogin(ip);
      res.status(401).json({ success: false, error: 'Invalid username or password.' });
    }
  });
});

// Get Current Admin User & Persistence Status (Protected)
app.get('/api/admin/current-user', requireAdmin, (req, res) => {
  const envCfg = getEnvCredentialConfig();
  res.json({
    username: req.adminUser,
    persistence: {
      hasPersistentDisk: HAS_CUSTOM_DB_PATH,
      hasEnvCredentials: envCfg.configured,
      hasSessionSecret: Boolean(process.env.SESSION_SECRET),
      isRender: Boolean(process.env.RENDER)
    }
  });
});

// Update Admin Username and Password Route (Protected)
app.post('/api/admin/credentials', requireAdmin, (req, res) => {
  const { currentPassword, newUsername, newPassword } = req.body || {};

  if (!currentPassword || !newUsername || !newPassword) {
    return res.status(400).json({ error: 'All fields (current password, new username, new password) are required.' });
  }

  const cleanUser = String(newUsername).trim();
  const cleanPass = String(newPassword);

  if (cleanUser.length < 3 || cleanUser.length > 64) {
    return res.status(400).json({ error: 'New username must be between 3 and 64 characters.' });
  }
  if (cleanPass.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
  }

  db.get("SELECT * FROM admin_credentials WHERE id = 1", (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    const envCfg = getEnvCredentialConfig();
    const validHash = row ? row.password : envCfg.passwordHash;

    if (!verifyPassword(String(currentPassword), validHash)) {
      return res.status(400).json({ error: 'Current password does not match.' });
    }

    const newHash = hashPassword(cleanPass);
    const nextVersion = (row ? Number(row.token_version) || 1 : 1) + 1;

    db.run(
      "INSERT OR REPLACE INTO admin_credentials (id, username, password, token_version, updated_at) VALUES (1, ?, ?, ?, CURRENT_TIMESTAMP)",
      [cleanUser, newHash, nextVersion],
      function(err2) {
        if (err2) return res.status(500).json({ error: err2.message });
        const freshToken = signSessionToken(cleanUser, nextVersion);
        console.log(`Admin credentials updated securely for user: ${cleanUser}`);
        res.json({
          success: true,
          message: 'Username and password updated securely.',
          username: cleanUser,
          token: freshToken,
          envSync: {
            ADMIN_USER: cleanUser,
            ADMIN_PASS_HASH: newHash
          }
        });
      }
    );
  });
});

// Bookings Endpoints (Admin reads/updates/deletes are protected; public POST creates a booking)
app.get('/api/bookings', requireAdmin, (req, res) => {
  db.all("SELECT * FROM bookings ORDER BY id DESC", [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.post('/api/bookings', (req, res) => {
  const {
    firstName, lastName, email, phone,
    vehicleMake, vehicleModel, vehicleYear,
    serviceType, preferredDate, preferredTime,
    additionalNotes, attachedFileName
  } = req.body || {};

  if (!firstName || !lastName || !email || !phone) {
    return res.status(400).json({ error: 'Missing required contact fields (firstName, lastName, email, phone)' });
  }

  const query = `
    INSERT INTO bookings
    (firstName, lastName, email, phone, vehicleMake, vehicleModel, vehicleYear, serviceType, preferredDate, preferredTime, additionalNotes, attachedFileName)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const formattedYear = vehicleYear ? parseInt(vehicleYear, 10) : null;

  const params = [
    firstName, lastName, email, phone,
    vehicleMake || null,
    vehicleModel || null,
    Number.isNaN(formattedYear) ? null : formattedYear,
    serviceType || null,
    preferredDate || null,
    preferredTime || null,
    additionalNotes || null,
    attachedFileName || null
  ];

  db.run(query, params, function(err) {
    if (err) {
      console.error('SQLite booking insert failed:', err.message);
      res.status(500).json({ error: err.message });
    } else {
      res.json({ success: true, id: this.lastID });
    }
  });
});

app.patch('/api/bookings/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  const allowed = ['Pending', 'Confirmed', 'Completed'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid booking status.' });
  }
  db.run("UPDATE bookings SET status = ? WHERE id = ?", [status, id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ success: true, changes: this.changes });
    }
  });
});

app.delete('/api/bookings/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM bookings WHERE id = ?", [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ success: true, changes: this.changes });
    }
  });
});

// Reviews Endpoints
app.get('/api/reviews', (req, res) => {
  db.all("SELECT * FROM reviews ORDER BY id DESC", [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.post('/api/reviews', (req, res) => {
  const { name, vehicle, rating, quote, avatar, token } = req.body || {};

  if (!name || !vehicle || !rating || !quote) {
    return res.status(400).json({ error: 'Missing required review fields' });
  }

  if (!token) {
    return res.status(400).json({ error: 'Review submission requires a valid, one-time invite token.' });
  }

  db.get("SELECT * FROM review_invites WHERE token = ? AND status = 'Pending'", [token], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(400).json({ error: 'This review invitation has already been used or is invalid.' });
    }

    const placeholder = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><rect width='100%' height='100%' fill='%23E2E8F0'/><path d='M50,45 A15,15 0 1,0 50,15 A15,15 0 1,0 50,45 Z M20,80 C20,60 30,55 50,55 C70,55 80,60 80,80 Z' fill='%2394A3B8'/></svg>`;
    const finalAvatar = avatar || placeholder;

    let category = '4wd';
    const vLower = String(vehicle).toLowerCase();
    if (vLower.includes('van') || vLower.includes('truck') || vLower.includes('commercial')) {
      category = 'commercial';
    }

    db.run(
      "INSERT INTO reviews (name, vehicle, rating, quote, avatar, category) VALUES (?, ?, ?, ?, ?, ?)",
      [name, vehicle, parseInt(rating, 10), quote, finalAvatar, category],
      function(err2) {
        if (err2) {
          res.status(500).json({ error: err2.message });
        } else {
          db.run("UPDATE review_invites SET status = 'Used' WHERE token = ?", [token], (err3) => {
            if (err3) console.error('Failed to mark token as used:', err3.message);
            res.json({ success: true, id: this.lastID });
          });
        }
      }
    );
  });
});

app.delete('/api/reviews/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM reviews WHERE id = ?", [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ success: true, changes: this.changes });
    }
  });
});

// Review Invitations Endpoints
app.get('/api/invites/:token', (req, res) => {
  const { token } = req.params;
  db.get("SELECT * FROM review_invites WHERE token = ?", [token], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else if (!row) {
      res.status(404).json({ error: 'Invite link is invalid or not found.' });
    } else {
      res.json(row);
    }
  });
});

app.post('/api/invites', requireAdmin, (req, res) => {
  const { name, vehicle } = req.body || {};
  if (!name || !vehicle) {
    return res.status(400).json({ error: 'Missing name or vehicle for review invite' });
  }

  const token = 'invite_' + crypto.randomBytes(16).toString('hex');
  db.run("INSERT INTO review_invites (token, name, vehicle) VALUES (?, ?, ?)", [token, name, vehicle], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ success: true, token });
    }
  });
});

// Real HTTP 404 Fallback (no soft-404 index.html redirect on unknown URLs)
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  res.status(404).sendFile(path.join(__dirname, '404.html'));
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`Server running at http://127.0.0.1:${PORT}/`);
});
