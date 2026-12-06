# Diesel Drive Auckland — Web Platform & Booking System

A hybrid **31-page static SEO website** and **Express 5 + SQLite3 web application** built for an Auckland diesel, 4x4, engine repair, and tuning workshop ([dieseldrive.co.nz](https://www.dieseldrive.co.nz)).

---

## Architecture & Features

- **Static SEO Site Generator (`scripts/build-site.js`)** — Compiles structured content into dedicated, fast-loading service and location pages (`/4x4-repairs`, `/engine-repairs`, `/tuning`, `/mechanic-otahuhu`, `/guides`, `/services`, and more) with clean `sitemap.xml` and `robots.txt`.
- **Booking Management API (`server.js`)** — Full CRUD booking pipeline (`POST /api/bookings`, `PATCH /api/bookings/:id`, `DELETE /api/bookings/:id`) backed by SQLite3 and managed via the `/admin` dashboard.
- **Verified Customer Reviews** — Token-gated review invite workflow (`/submit-review`, `review_invites` -> `reviews`) with automatic `4wd` / `commercial` categorization.
- **Hardened Admin Authentication** — Custom security layer using Node `crypto.scrypt` password hashing, HMAC-signed bearer session tokens, `token_version` session invalidation, and IP-based login rate limiting.
- **Persistent Disk Ready** — Supports configurable `DB_PATH` and `DATA_DIR` paths for seamless deployment on Render Persistent Disk or local environments.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Runtime & Server** | Node.js (`>=20.0.0`), Express 5 (`express`, `cors`) |
| **Database** | SQLite3 (`sqlite3`) |
| **Frontend** | Semantic HTML5, CSS3, Vanilla JavaScript |
| **Security** | Node `crypto` (`scrypt`, HMAC-SHA256 tokens), IP rate limiting |

---

## Project Structure

```text
dieseldrive/
├── server.js          # Express 5 server, auth, booking & review APIs
├── scripts/           # Static SEO site builder (build-site.js)
├── content/           # Structured page & service content
├── booking/           # Online workshop booking flow
├── submit-review/     # Token-gated customer review page
├── admin/             # Workshop admin dashboard
├── admin-login/       # Admin authentication page
├── 4x4-repairs/       # Dedicated SEO landing & service pages
├── engine-repairs/
├── tuning/
├── guides/
├── images/            # Optimized visual assets
├── package.json       # Scripts & dependencies
└── .env.example       # Environment configuration template
```

---

## Quick Start

```bash
# 1. Install dependencies (Node.js >= 20 required)
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Build static SEO pages
npm run build

# 4. Start the server (defaults to http://localhost:3000)
npm start
```

### Key Environment Variables
- `PORT` — Server port (defaults to `3000`)
- `DATA_DIR` / `DB_PATH` — Directory or explicit file path for the persistent SQLite database
