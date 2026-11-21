/* ==========================================================================
   DIESEL DRIVE — CORE SPA CONTROLLER (v3.0 CRISP LIGHT WORKSHOP)
   Contract: .planning/phases/01-ui-upgrade/01-UI-SPEC.md
   ========================================================================== */

const API_BASE_URL = window.API_BASE_URL || (
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? ''
    : 'https://dieseldrive.onrender.com'
);

const BASE_PATH = window.location.pathname.startsWith('/dieseldrive') ? '/dieseldrive' : '';
const WHATSAPP_NUMBER = '642102583793';

// 1. Application State
const state = {
  currentRoute: '/',
  booking: {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    serviceType: '',
    preferredDate: '',
    preferredTime: '',
    additionalNotes: '',
    attachedFileName: null
  },
  selectedVehiclePreset: '',
  bookingConfirmation: null,

  // Public reviews
  reviews: [],

  // Admin dashboard state
  adminTab: 'bookings',
  adminSearchQuery: '',
  adminStatusFilter: 'all',
  bookingsList: [],
  adminReviewsList: [],
  currentAdminUsername: 'admin',
  generatedInviteUrl: '',
  inviteName: '',
  inviteVehicle: '',

  // Client review invite state
  reviewToken: '',
  reviewInviteStatus: 'loading',
  reviewInviteName: '',
  reviewInviteVehicle: '',
  reviewAvatarBase64: '',
  selectedRating: 5
};

// 2. SEO Metadata Configuration
const seoConfig = {
  '/': {
    title: 'Diesel Drive Auckland | Diesel Repair & Complete Engine Rebuilds',
    description: 'Trusted Auckland diesel mechanics specialising in diesel repair and complete engine rebuilds for Toyota Hilux, Toyota HiAce, and Ford Ranger in Ōtāhuhu since 1991.'
  },
  '/services': {
    title: 'Diesel Repair & Engine Rebuilds | Diesel Drive Auckland',
    description: 'Workshop diesel repair, complete engine rebuilds, and routine servicing & diagnostics for Toyota Hilux, Toyota HiAce, and Ford Ranger in Ōtāhuhu, Auckland.'
  },
  '/contact': {
    title: 'Contact & Workshop Location | Diesel Drive Auckland',
    description: 'Visit Diesel Drive at 31c Atkinson Avenue, Ōtāhuhu, Auckland. Call 021 0258 3793 or send a direct workshop message on WhatsApp.'
  },
  '/booking': {
    title: 'Book a Service | Diesel Drive Auckland',
    description: 'Request a diesel repair, complete engine rebuild, or servicing appointment online in under two minutes.'
  },
  '/admin-login': {
    title: 'Owner Portal Login | Diesel Drive',
    description: 'Authorized workshop owner sign-in for Diesel Drive Auckland.'
  },
  '/admin': {
    title: 'Owner Portal | Diesel Drive',
    description: 'Workshop booking requests, verified reviews, invite links, and account security management.'
  },
  '/submit-review': {
    title: 'Submit Service Review | Diesel Drive',
    description: 'Share your feedback for your recent visit to Diesel Drive Auckland.'
  },
  '/404': {
    title: 'Page Not Found | Diesel Drive Auckland',
    description: 'The requested page could not be found.'
  }
};

// 3. Utility Helpers
function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function isUploadedRasterAvatar(avatar) {
  return typeof avatar === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(avatar.trim());
}

function renderAvatarHtml(name, avatar) {
  const safeName = escapeHtml(name || 'Customer');
  if (isUploadedRasterAvatar(avatar)) {
    return `<div class="avatar-circle"><img src="${escapeHtml(avatar)}" alt="${safeName}"></div>`;
  }
  return `<div class="avatar-circle" aria-hidden="true">${escapeHtml(getInitials(name))}</div>`;
}

function renderStarsHtml(rating) {
  const safeRating = Math.max(1, Math.min(5, Number(rating) || 5));
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<i data-lucide="star" class="${i <= safeRating ? 'star-filled' : 'star-empty'}" aria-hidden="true"></i>`;
  }
  return `<div class="review-stars" aria-label="Rated ${safeRating} out of 5 stars">${html}</div>`;
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function showToast(title, message, type = 'success') {
  const container = document.getElementById('toast-container-id');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast-error' : 'toast-success'}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle'}" aria-hidden="true"></i>
    <div>
      <div class="toast-title">${escapeHtml(title)}</div>
      <div class="toast-message">${escapeHtml(message)}</div>
    </div>
  `;

  container.appendChild(toast);
  refreshIcons();

  setTimeout(() => {
    toast.remove();
  }, 4500);
}

// 4. SPA Router
const routes = {
  '/': renderHome,
  '/services': renderServices,
  '/contact': renderContact,
  '/booking': renderBooking,
  '/admin-login': renderAdminLogin,
  '/admin': renderAdminDashboard,
  '/submit-review': renderSubmitReview,
  '/404': renderNotFound
};

function getCurrentRoutePath() {
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    const legacyPath = window.location.hash.slice(1);
    const target = (BASE_PATH || '') + legacyPath;
    window.history.replaceState(null, '', target);
  }

  let pathname = window.location.pathname;
  if (BASE_PATH && pathname.startsWith(BASE_PATH)) {
    pathname = pathname.slice(BASE_PATH.length);
  }
  if (!pathname || pathname === '' || pathname === '/index.html') {
    pathname = '/';
  }
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }
  return pathname;
}

function navigateTo(path) {
  if (!path) path = '/';
  if (path.startsWith('#/')) path = path.slice(1);
  if (!path.startsWith('/')) path = '/' + path;

  const fullTarget = (BASE_PATH || '') + path;
  if (window.location.pathname + window.location.search !== fullTarget) {
    window.history.pushState(null, '', fullTarget);
  }
  router();
}

function closeMobileNav() {
  const mobileNav = document.getElementById('mobile-nav-id');
  const menuBtn = document.getElementById('mobile-menu-btn-id');
  const menuIcon = document.getElementById('menu-icon-id');
  if (mobileNav && mobileNav.classList.contains('open')) {
    mobileNav.classList.remove('open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (menuIcon) menuIcon.setAttribute('data-lucide', 'menu');
    refreshIcons();
  }
}

function updateNavLinks() {
  const current = state.currentRoute;
  document.querySelectorAll('#desktop-nav-id .nav-link, #mobile-nav-id .mobile-nav-link').forEach((link) => {
    const href = link.getAttribute('href') || '';
    if (href === current) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    } else {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    }
  });
}

function updateSEO(path) {
  const seo = seoConfig[path] || seoConfig['/404'];
  document.title = seo.title;
  let metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement('meta');
    metaDesc.name = 'description';
    document.head.appendChild(metaDesc);
  }
  metaDesc.content = seo.description;
}

function applyBookingQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const serviceParam = params.get('service');
  if (serviceParam) {
    state.booking.serviceType = serviceParam;
    state.bookingConfirmation = null;
  }
}

function router() {
  let path = getCurrentRoutePath();

  // Silent redirects for removed legacy routes
  if (path === '/tuning' || path === '/4x4') {
    const servicesTarget = (BASE_PATH || '') + '/services';
    window.history.replaceState(null, '', servicesTarget);
    path = '/services';
  }

  state.currentRoute = path;

  // Manage layout isolation for admin routes
  if (path === '/admin-login') {
    document.body.classList.add('standalone-auth-active');
    document.body.classList.remove('admin-mode-active');
  } else if (path === '/admin') {
    document.body.classList.remove('standalone-auth-active');
    document.body.classList.add('admin-mode-active');
  } else {
    document.body.classList.remove('standalone-auth-active');
    document.body.classList.remove('admin-mode-active');
  }

  updateNavLinks();
  updateSEO(path);
  closeMobileNav();

  const appContainer = document.getElementById('app-content');
  if (!appContainer) return;

  window.scrollTo({ top: 0, behavior: 'auto' });

  if (path === '/') {
    appContainer.innerHTML = `<div class="loader-container" aria-busy="true"><div class="loader"></div></div>`;
    fetchReviews().then(() => {
      renderPage(path, appContainer);
    });
  } else if (path === '/booking') {
    applyBookingQueryParams();
    renderPage(path, appContainer);
  } else if (path === '/admin') {
    if (!sessionStorage.getItem('adminToken')) {
      navigateTo('/admin-login');
      return;
    }
    appContainer.innerHTML = `<div class="loader-container" aria-busy="true"><div class="loader"></div></div>`;
    fetchAdminData().then(() => {
      renderPage(path, appContainer);
    });
  } else if (path === '/submit-review') {
    appContainer.innerHTML = `<div class="loader-container" aria-busy="true"><div class="loader"></div></div>`;
    validateReviewToken().then(() => {
      renderPage(path, appContainer);
    });
  } else if (routes[path]) {
    renderPage(path, appContainer);
  } else {
    renderNotFound(appContainer);
    refreshIcons();
  }
}

function renderPage(path, appContainer) {
  const renderFn = routes[path] || renderNotFound;
  renderFn(appContainer);
  refreshIcons();
}

// 5. Data Fetchers
async function fetchReviews() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/reviews`);
    if (res.ok) {
      state.reviews = await res.json();
    } else {
      state.reviews = [];
    }
  } catch (err) {
    console.error('Error fetching reviews:', err);
    state.reviews = [];
  }
}

async function fetchAdminData() {
  try {
    const [resB, resR, resU] = await Promise.all([
      fetch(`${API_BASE_URL}/api/bookings`),
      fetch(`${API_BASE_URL}/api/reviews`),
      fetch(`${API_BASE_URL}/api/admin/current-user`)
    ]);
    if (resB.ok) state.bookingsList = await resB.json();
    if (resR.ok) state.adminReviewsList = await resR.json();
    if (resU.ok) {
      const userData = await resU.json();
      state.currentAdminUsername = userData.username || 'admin';
    }
  } catch (err) {
    console.error('Error fetching admin data:', err);
  }
}

async function validateReviewToken() {
  state.reviewToken = '';
  state.reviewInviteStatus = 'invalid';
  state.reviewInviteName = '';
  state.reviewInviteVehicle = '';

  const searchParams = new URLSearchParams(window.location.search);
  let token = searchParams.get('token');

  if (!token && window.location.hash.includes('?')) {
    const hashQuery = window.location.hash.substring(window.location.hash.indexOf('?'));
    token = new URLSearchParams(hashQuery).get('token');
  }

  if (!token) {
    state.reviewInviteStatus = 'invalid';
    return;
  }

  state.reviewToken = token;
  state.reviewInviteStatus = 'loading';

  try {
    const res = await fetch(`${API_BASE_URL}/api/invites/${encodeURIComponent(token)}`);
    if (res.ok) {
      const invite = await res.json();
      if (invite.status === 'Pending') {
        state.reviewInviteStatus = 'valid';
        state.reviewInviteName = invite.name;
        state.reviewInviteVehicle = invite.vehicle;
      } else {
        state.reviewInviteStatus = 'used';
      }
    } else {
      state.reviewInviteStatus = 'invalid';
    }
  } catch (err) {
    console.error('Token validation failed:', err);
    state.reviewInviteStatus = 'invalid';
  }
}

// 6. Page Views

// --- HOME PAGE (`/`) ---
function renderHome(container) {
  const recentReviews = state.reviews.slice(0, 3);
  const avgRating = state.reviews.length > 0
    ? (state.reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / state.reviews.length).toFixed(1)
    : '5.0';

  const reviewsHtml = recentReviews.length > 0
    ? `<div class="reviews-grid-3">
        ${recentReviews.map((rev) => `
          <article class="review-card">
            <div>
              ${renderStarsHtml(rev.rating)}
              <p class="review-quote">"${escapeHtml(rev.quote)}"</p>
            </div>
            <div class="review-author">
              ${renderAvatarHtml(rev.name, rev.avatar)}
              <div>
                <div class="review-author-name">${escapeHtml(rev.name)}</div>
                <div class="review-author-vehicle">${escapeHtml(rev.vehicle)}</div>
              </div>
            </div>
          </article>
        `).join('')}
      </div>`
    : `<div class="empty-state-box">Verified customer reviews will appear here as soon as they are published.</div>`;

  container.innerHTML = `
    <!-- Band 1: Crisp Workshop Hero -->
    <section class="hero-section">
      <div class="container hero-grid">
        <div class="hero-content">
          <span class="eyebrow">ŌTĀHUHU, AUCKLAND · ESTABLISHED 1991</span>
          <h1>Diesel Repair &amp; Complete Engine Rebuilds</h1>
          <p class="hero-lead">
            Trusted Auckland diesel mechanics specialising in Toyota Hilux, Toyota HiAce, and Ford Ranger. Honest diagnostics, clean workmanship, and reliable turnaround.
          </p>
          <div class="btn-group">
            <a href="/booking" class="btn btn-primary">Book a Service</a>
            <a href="tel:+642102583793" class="btn btn-secondary">
              <i data-lucide="phone" aria-hidden="true"></i>
              <span>Call 021 0258 3793</span>
            </a>
          </div>
          <div class="hero-trust-row">
            <div class="trust-item">
              <i data-lucide="award" aria-hidden="true"></i>
              <span>35+ Years Experience</span>
            </div>
            <div class="trust-item">
              <i data-lucide="shield-check" aria-hidden="true"></i>
              <span>1-Year / 20,000 km Warranty</span>
            </div>
            <div class="trust-item">
              <i data-lucide="map-pin" aria-hidden="true"></i>
              <span>31c Atkinson Ave, Ōtāhuhu</span>
            </div>
          </div>
        </div>

        <div class="hero-media">
          <img
            src="images/hero-hilux-workshop.png"
            alt="Toyota Hilux diesel ute parked inside the Diesel Drive workshop in Otahuhu, Auckland"
          >
        </div>
      </div>
    </section>

    <!-- Band 2: Core Services -->
    <section class="section section-secondary">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">OUR SERVICES</span>
          <h2 class="section-title">What We Do Best</h2>
          <p class="section-subtitle">Straightforward diesel mechanical repair and full engine rebuilds backed by warranty.</p>
        </div>

        <div class="services-grid-2">
          <article class="service-card">
            <div class="service-card-top">
              <div class="service-icon-badge" aria-hidden="true">
                <i data-lucide="wrench"></i>
              </div>
              <h3>Diesel Repair</h3>
              <p>
                Accurate fault finding and mechanical repairs for modern and older diesel engines — from fuel injectors and turbochargers to cooling systems and head gaskets.
              </p>
              <ul class="check-list">
                <li><i data-lucide="check" aria-hidden="true"></i><span>Fuel injector &amp; high-pressure pump repairs</span></li>
                <li><i data-lucide="check" aria-hidden="true"></i><span>Turbocharger, boost &amp; smoke fault repairs</span></li>
                <li><i data-lucide="check" aria-hidden="true"></i><span>Cylinder head gaskets &amp; cooling systems</span></li>
                <li><i data-lucide="check" aria-hidden="true"></i><span>Timing belts, chains &amp; mechanical leaks</span></li>
              </ul>
            </div>
            <a href="/booking?service=Diesel%20Repair" class="inline-action-link">
              <span>Book Diesel Repair</span>
              <i data-lucide="arrow-right" aria-hidden="true"></i>
            </a>
          </article>

          <article class="service-card">
            <div class="service-card-top">
              <div class="service-icon-badge" aria-hidden="true">
                <i data-lucide="cog"></i>
              </div>
              <h3>Complete Engine Rebuild</h3>
              <p>
                Full strip-down, precision machining, and OEM-specification reassembly to restore worn, knocking, or overheated diesel engines back to dependable working life.
              </p>
              <ul class="check-list">
                <li><i data-lucide="check" aria-hidden="true"></i><span>Complete engine strip-down &amp; inspection</span></li>
                <li><i data-lucide="check" aria-hidden="true"></i><span>Cylinder boring, honing &amp; head surfacing</span></li>
                <li><i data-lucide="check" aria-hidden="true"></i><span>New pistons, rings, bearings &amp; seals</span></li>
                <li><i data-lucide="check" aria-hidden="true"></i><span>Full compression &amp; road-test sign-off</span></li>
              </ul>
            </div>
            <a href="/booking?service=Complete%20Engine%20Rebuild" class="inline-action-link">
              <span>Book an Engine Rebuild</span>
              <i data-lucide="arrow-right" aria-hidden="true"></i>
            </a>
          </article>
        </div>

        <div class="secondary-service-strip">
          <p><strong>Also available:</strong> Regular diesel servicing &amp; fault-code diagnostics to keep work utes and vans on the road.</p>
          <a href="/services" class="inline-action-link">
            <span>See all services</span>
            <i data-lucide="arrow-right" aria-hidden="true"></i>
          </a>
        </div>
      </div>
    </section>

    <!-- Band 3: Vehicles We Specialise In -->
    <section class="section section-primary">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">SPECIALIST VEHICLES</span>
          <h2 class="section-title">Built for Working Utes &amp; Vans</h2>
          <p class="section-subtitle">Dedicated workshop experience across Auckland's most trusted diesel workhorses.</p>
        </div>

        <div class="vehicles-grid-3">
          <article class="vehicle-card">
            <div class="vehicle-card-media">
              <img src="images/vehicle-toyota-hilux.png" alt="Toyota Hilux diesel ute serviced at Diesel Drive Auckland" loading="lazy">
            </div>
            <div class="vehicle-card-body">
              <h3 class="vehicle-card-title">Toyota Hilux</h3>
              <p class="vehicle-card-desc">1KD, 1GD &amp; older diesel engine repairs, injectors, and complete engine rebuilds.</p>
            </div>
          </article>

          <article class="vehicle-card">
            <div class="vehicle-card-media">
              <img src="images/vehicle-toyota-hiace.png" alt="Toyota HiAce commercial diesel van maintained by Diesel Drive Auckland" loading="lazy">
            </div>
            <div class="vehicle-card-body">
              <h3 class="vehicle-card-title">Toyota HiAce</h3>
              <p class="vehicle-card-desc">Fast, dependable diesel repairs and engine rebuilds to keep commercial vans earning.</p>
            </div>
          </article>

          <article class="vehicle-card">
            <div class="vehicle-card-media">
              <img src="images/vehicle-ford-ranger.png" alt="Ford Ranger diesel ute repaired and rebuilt at Diesel Drive Auckland" loading="lazy">
            </div>
            <div class="vehicle-card-body">
              <h3 class="vehicle-card-title">Ford Ranger</h3>
              <p class="vehicle-card-desc">2.0L, 2.2L &amp; 3.2L diesel fault finding, mechanical repairs, and full engine overhauls.</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Band 4: Customer Reviews -->
    <section class="section section-secondary">
      <div class="container">
        <div class="reviews-header-row">
          <div class="section-header section-header-flush">
            <span class="eyebrow">CUSTOMER REVIEWS</span>
            <h2 class="section-title">What Auckland Drivers Say</h2>
          </div>
          <div class="rating-summary-pill">
            <i data-lucide="star" aria-hidden="true"></i>
            <span>${escapeHtml(avgRating)} Average · Verified Auckland Customers</span>
          </div>
        </div>

        ${reviewsHtml}
      </div>
    </section>

    <!-- Band 5: Workshop CTA -->
    <section class="section section-primary">
      <div class="container">
        <div class="cta-banner">
          <div class="cta-banner-copy">
            <h2>Need a Diesel Mechanic You Can Rely On?</h2>
            <p>31c Atkinson Avenue, Ōtāhuhu, Auckland · Mon–Fri 8:00 AM – 5:00 PM · Sat: By Appointment</p>
          </div>
          <div class="btn-group">
            <a href="/booking" class="btn btn-primary">Book Online</a>
            <a href="tel:+642102583793" class="btn btn-secondary">Call 021 0258 3793</a>
          </div>
        </div>
      </div>
    </section>
  `;
}

// --- SERVICES PAGE (`/services`) ---
function renderServices(container) {
  container.innerHTML = `
    <section class="page-header-band">
      <div class="container">
        <span class="eyebrow">WORKSHOP SERVICES</span>
        <h1 class="page-title">Diesel Repair &amp; Engine Rebuilds</h1>
        <p class="page-header-subtitle">Focused, reliable mechanical work for Toyota Hilux, Toyota HiAce, and Ford Ranger diesel vehicles.</p>
      </div>
    </section>

    <!-- Feature Block 1: Diesel Repair -->
    <section class="section section-primary">
      <div class="container service-feature-grid">
        <div class="service-feature-content">
          <span class="eyebrow">CORE SERVICE 01</span>
          <h2>Diesel Repair</h2>
          <p>
            Accurate fault finding and mechanical repairs for modern and older diesel engines — from fuel injectors and turbochargers to cooling systems and head gaskets. We diagnose the root cause clearly before turning a spanner.
          </p>
          <ul class="check-list">
            <li><i data-lucide="check" aria-hidden="true"></i><span>Fuel injector testing, seals &amp; high-pressure fuel system repairs</span></li>
            <li><i data-lucide="check" aria-hidden="true"></i><span>Turbocharger replacement, boost leak &amp; exhaust smoke repairs</span></li>
            <li><i data-lucide="check" aria-hidden="true"></i><span>Cooling system, radiator, water pump &amp; head gasket repairs</span></li>
            <li><i data-lucide="check" aria-hidden="true"></i><span>Timing belt, timing chain &amp; oil leak rectification</span></li>
            <li><i data-lucide="check" aria-hidden="true"></i><span>Backed by our 1-year / 20,000 km parts and labour warranty</span></li>
          </ul>
          <a href="/booking?service=Diesel%20Repair" class="btn btn-primary">Book Diesel Repair</a>
        </div>

        <div class="service-feature-media">
          <img
            src="images/service-diesel-repair.png"
            alt="Diesel engine bay inspection and repair on a Toyota Hilux at Diesel Drive"
          >
        </div>
      </div>
    </section>

    <!-- Feature Block 2: Complete Engine Rebuild -->
    <section class="section section-secondary">
      <div class="container service-feature-grid service-feature-grid-reverse">
        <div class="service-feature-content">
          <span class="eyebrow">CORE SERVICE 02</span>
          <h2>Complete Engine Rebuild</h2>
          <p>
            Full strip-down, precision machining, and OEM-specification reassembly to restore worn, knocking, or overheated diesel engines back to dependable working life for Toyota Hilux, HiAce, and Ford Ranger engines.
          </p>
          <ul class="check-list">
            <li><i data-lucide="check" aria-hidden="true"></i><span>Full engine removal, strip-down &amp; crack/wear inspection</span></li>
            <li><i data-lucide="check" aria-hidden="true"></i><span>Cylinder block re-boring, honing, decking &amp; crankshaft grinding</span></li>
            <li><i data-lucide="check" aria-hidden="true"></i><span>Cylinder head reconditioning, valves, guides &amp; pressure testing</span></li>
            <li><i data-lucide="check" aria-hidden="true"></i><span>OEM-grade pistons, rings, bearings, gaskets &amp; timing components</span></li>
            <li><i data-lucide="check" aria-hidden="true"></i><span>Thorough oil-pressure, compression &amp; road-test quality check</span></li>
          </ul>
          <a href="/booking?service=Complete%20Engine%20Rebuild" class="btn btn-primary">Book an Engine Rebuild</a>
        </div>

        <div class="service-feature-media">
          <img
            src="images/service-engine-rebuild.png"
            alt="Complete diesel engine rebuild assembled on a workshop stand at Diesel Drive Auckland"
            loading="lazy"
          >
        </div>
      </div>
    </section>

    <!-- Secondary Callout: Regular Servicing & Diagnostics -->
    <section class="section section-primary">
      <div class="container">
        <div class="service-callout-card">
          <div>
            <span class="eyebrow">ROUTINE CARE</span>
            <h2>Regular Servicing &amp; Diagnostics</h2>
          </div>
          <div class="service-callout-grid">
            <div>
              <h3 class="callout-sub-title">Routine Diesel Servicing</h3>
              <p>Scheduled oil, oil filter, fuel filter, air filter, belt, and fluid checks to keep Hilux, HiAce, and Ranger engines reliable between major jobs.</p>
            </div>
            <div>
              <h3 class="callout-sub-title">Fault-Code Diagnostics</h3>
              <p>Clear electronic fault scanning and mechanical pressure checks when warning lights appear, helping catch small issues before they become costly repairs.</p>
            </div>
          </div>
          <div>
            <a href="/booking?service=Regular%20Servicing%20%26%20Diagnostics" class="btn btn-secondary">Book Regular Servicing</a>
          </div>
        </div>
      </div>
    </section>
  `;
}

// --- SINGLE-PAGE BOOKING FORM (`/booking`) ---
function renderBooking(container) {
  const today = new Date().toISOString().split('T')[0];

  if (state.bookingConfirmation) {
    const c = state.bookingConfirmation;
    container.innerHTML = `
      <section class="page-header-band">
        <div class="container-narrow">
          <span class="eyebrow">ONLINE BOOKING</span>
          <h1 class="page-title">Book a Service</h1>
          <p class="page-header-subtitle">Tell us about your vehicle and what it needs. Takes under two minutes.</p>
        </div>
      </section>

      <section class="section section-primary">
        <div class="container-narrow">
          <div class="card confirmation-view">
            <div class="status-circle status-circle-success" aria-hidden="true">
              <i data-lucide="check"></i>
            </div>
            <h2>Booking Request Received</h2>
            <p>
              Booking Request Received — Reference <strong>${escapeHtml(c.ref)}</strong>. We have logged your request and will contact you shortly to confirm your bay time.
            </p>

            <div class="summary-box">
              <div class="summary-row">
                <span class="summary-key">Customer</span>
                <span class="summary-val">${escapeHtml(c.customer)}</span>
              </div>
              <div class="summary-row">
                <span class="summary-key">Vehicle</span>
                <span class="summary-val">${escapeHtml(c.vehicle)}</span>
              </div>
              <div class="summary-row">
                <span class="summary-key">Service</span>
                <span class="summary-val">${escapeHtml(c.service)}</span>
              </div>
              <div class="summary-row">
                <span class="summary-key">Preferred Schedule</span>
                <span class="summary-val">${escapeHtml(c.schedule)}</span>
              </div>
            </div>

            <div class="btn-group btn-group-center">
              <a href="${escapeHtml(c.waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">
                <i data-lucide="message-square" aria-hidden="true"></i>
                <span>Send Details on WhatsApp</span>
              </a>
              <button type="button" class="btn btn-secondary" onclick="resetBookingForm()">Book Another Vehicle</button>
              <a href="/" class="inline-action-link">Return Home</a>
            </div>
          </div>
        </div>
      </section>
    `;
    return;
  }

  const presets = [
    { key: 'hilux', label: 'Toyota Hilux', make: 'Toyota', model: 'Hilux' },
    { key: 'hiace', label: 'Toyota HiAce', make: 'Toyota', model: 'HiAce' },
    { key: 'ranger', label: 'Ford Ranger', make: 'Ford', model: 'Ranger' },
    { key: 'other', label: 'Other Vehicle', make: '', model: '' }
  ];

  const presetsHtml = presets.map((p) => {
    const isSelected = state.selectedVehiclePreset === p.key;
    return `
      <button
        type="button"
        class="preset-chip ${isSelected ? 'selected' : ''}"
        aria-pressed="${isSelected ? 'true' : 'false'}"
        onclick="selectVehiclePreset('${p.key}', '${p.make}', '${p.model}')"
      >${p.label}</button>
    `;
  }).join('');

  container.innerHTML = `
    <section class="page-header-band">
      <div class="container-narrow">
        <span class="eyebrow">ONLINE BOOKING</span>
        <h1 class="page-title">Book a Service</h1>
        <p class="page-header-subtitle">Tell us about your vehicle and what it needs. Takes under two minutes.</p>
      </div>
    </section>

    <section class="section section-primary">
      <div class="container-narrow">
        <div class="card">
          <div id="booking-error-region" class="form-error-banner" role="alert" aria-live="polite"></div>

          <form id="booking-form" onsubmit="handleBookingSubmit(event)" novalidate>
            <!-- Group 1: Vehicle Details -->
            <div class="form-section-group">
              <h2 class="form-section-title">1. Vehicle Details</h2>
              <div class="preset-row" role="group" aria-label="Quick select vehicle">
                ${presetsHtml}
              </div>
              <div class="form-grid-3">
                <div class="form-field">
                  <label for="vehicle-make" class="form-label">Make</label>
                  <input type="text" id="vehicle-make" class="form-input" placeholder="e.g. Toyota" value="${escapeHtml(state.booking.vehicleMake)}" oninput="updateBookingField('vehicleMake', this.value)">
                </div>
                <div class="form-field">
                  <label for="vehicle-model" class="form-label">Model</label>
                  <input type="text" id="vehicle-model" class="form-input" placeholder="e.g. Hilux" value="${escapeHtml(state.booking.vehicleModel)}" oninput="updateBookingField('vehicleModel', this.value)">
                </div>
                <div class="form-field">
                  <label for="vehicle-year" class="form-label">Year</label>
                  <input type="number" id="vehicle-year" class="form-input" placeholder="e.g. 2019" min="1980" max="2027" value="${escapeHtml(state.booking.vehicleYear)}" oninput="updateBookingField('vehicleYear', this.value)">
                </div>
              </div>
            </div>

            <!-- Group 2: Service & Preferred Time -->
            <div class="form-section-group">
              <h2 class="form-section-title">2. Service &amp; Preferred Time</h2>
              <div class="form-field">
                <label for="service-type" class="form-label">Service Needed</label>
                <select id="service-type" class="form-input" onchange="updateBookingField('serviceType', this.value)">
                  <option value="" ${state.booking.serviceType === '' ? 'selected' : ''}>Select a service</option>
                  <option value="Diesel Repair" ${state.booking.serviceType === 'Diesel Repair' ? 'selected' : ''}>Diesel Repair</option>
                  <option value="Complete Engine Rebuild" ${state.booking.serviceType === 'Complete Engine Rebuild' ? 'selected' : ''}>Complete Engine Rebuild</option>
                  <option value="Regular Servicing & Diagnostics" ${state.booking.serviceType === 'Regular Servicing & Diagnostics' ? 'selected' : ''}>Regular Servicing &amp; Diagnostics</option>
                  <option value="Other / Not Sure" ${state.booking.serviceType === 'Other / Not Sure' ? 'selected' : ''}>Other / Not Sure</option>
                </select>
              </div>
              <div class="form-grid-2">
                <div class="form-field">
                  <label for="preferred-date" class="form-label">Preferred Date</label>
                  <input type="date" id="preferred-date" class="form-input" min="${today}" value="${escapeHtml(state.booking.preferredDate)}" onchange="updateBookingField('preferredDate', this.value)">
                </div>
                <div class="form-field">
                  <label for="preferred-time" class="form-label">Preferred Time</label>
                  <select id="preferred-time" class="form-input" onchange="updateBookingField('preferredTime', this.value)">
                    <option value="" ${state.booking.preferredTime === '' ? 'selected' : ''}>Choose time window</option>
                    <option value="Morning (8:00 AM - 12:00 PM)" ${state.booking.preferredTime === 'Morning (8:00 AM - 12:00 PM)' ? 'selected' : ''}>Morning (8:00 AM - 12:00 PM)</option>
                    <option value="Afternoon (12:00 PM - 5:00 PM)" ${state.booking.preferredTime === 'Afternoon (12:00 PM - 5:00 PM)' ? 'selected' : ''}>Afternoon (12:00 PM - 5:00 PM)</option>
                    <option value="Flexible" ${state.booking.preferredTime === 'Flexible' ? 'selected' : ''}>Flexible</option>
                  </select>
                </div>
              </div>
              <div class="form-field">
                <label for="additional-notes" class="form-label">Notes or Symptoms (Optional)</label>
                <textarea id="additional-notes" class="form-input" rows="3" placeholder="Tell us about any smoke, knocking, overheating, leaks, or warning lights..." oninput="updateBookingField('additionalNotes', this.value)">${escapeHtml(state.booking.additionalNotes)}</textarea>
              </div>
            </div>

            <!-- Group 3: Contact Details -->
            <div class="form-section-group">
              <h2 class="form-section-title">3. Your Contact Details</h2>
              <div class="form-grid-2">
                <div class="form-field">
                  <label for="first-name" class="form-label">First Name <span class="required-mark">*</span></label>
                  <input type="text" id="first-name" class="form-input" autocomplete="given-name" required value="${escapeHtml(state.booking.firstName)}" oninput="updateBookingField('firstName', this.value)">
                </div>
                <div class="form-field">
                  <label for="last-name" class="form-label">Last Name <span class="required-mark">*</span></label>
                  <input type="text" id="last-name" class="form-input" autocomplete="family-name" required value="${escapeHtml(state.booking.lastName)}" oninput="updateBookingField('lastName', this.value)">
                </div>
                <div class="form-field">
                  <label for="phone-number" class="form-label">Phone Number <span class="required-mark">*</span></label>
                  <input type="tel" id="phone-number" class="form-input" autocomplete="tel" placeholder="e.g. 021 123 4567" required value="${escapeHtml(state.booking.phone)}" oninput="updateBookingField('phone', this.value)">
                </div>
                <div class="form-field">
                  <label for="email-address" class="form-label">Email Address <span class="required-mark">*</span></label>
                  <input type="email" id="email-address" class="form-input" autocomplete="email" placeholder="e.g. name@example.com" required value="${escapeHtml(state.booking.email)}" oninput="updateBookingField('email', this.value)">
                </div>
              </div>
            </div>

            <div class="booking-submit-row">
              <button type="submit" id="submit-booking-btn" class="btn btn-primary">Request Booking</button>
              <span class="form-helper">No payment required today. We'll call or message to confirm your bay time.</span>
            </div>
          </form>
        </div>

        <div class="workshop-strip-bar">
          <span>31c Atkinson Avenue, Ōtāhuhu, Auckland 1062</span>
          <a href="tel:+642102583793">021 0258 3793</a>
          <span>Mon–Fri 8:00 AM – 5:00 PM · Sat: By Appointment</span>
        </div>
      </div>
    </section>
  `;
}

window.updateBookingField = function(field, value) {
  state.booking[field] = value;
};

window.selectVehiclePreset = function(key, make, model) {
  state.selectedVehiclePreset = key;
  state.booking.vehicleMake = make;
  state.booking.vehicleModel = model;

  const makeEl = document.getElementById('vehicle-make');
  const modelEl = document.getElementById('vehicle-model');
  if (makeEl) makeEl.value = make;
  if (modelEl) modelEl.value = model;

  document.querySelectorAll('.preset-chip').forEach((btn) => {
    const active = btn.textContent.toLowerCase().includes(key === 'other' ? 'other' : key);
    btn.classList.toggle('selected', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  if (key === 'other' && makeEl) {
    makeEl.focus();
  }
};

window.handleBookingSubmit = async function(event) {
  event.preventDefault();
  const errorBox = document.getElementById('booking-error-region');
  if (errorBox) errorBox.textContent = '';

  const firstName = state.booking.firstName.trim();
  const lastName = state.booking.lastName.trim();
  const phone = state.booking.phone.trim();
  const email = state.booking.email.trim();

  if (!firstName || !lastName || !phone || !validateEmail(email)) {
    if (errorBox) {
      errorBox.textContent = 'Please complete your first name, last name, phone number, and a valid email address before submitting.';
    }
    return;
  }

  const submitBtn = document.getElementById('submit-booking-btn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending Request...';
  }

  const payload = {
    firstName,
    lastName,
    email,
    phone,
    vehicleMake: state.booking.vehicleMake.trim() || null,
    vehicleModel: state.booking.vehicleModel.trim() || null,
    vehicleYear: state.booking.vehicleYear ? parseInt(state.booking.vehicleYear, 10) : null,
    serviceType: state.booking.serviceType || 'Diesel Repair',
    preferredDate: state.booking.preferredDate || null,
    preferredTime: state.booking.preferredTime || null,
    additionalNotes: state.booking.additionalNotes.trim() || null,
    attachedFileName: null
  };

  try {
    const res = await fetch(`${API_BASE_URL}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      throw new Error('Booking request failed');
    }

    const data = await res.json();
    const ref = `#DD-${1000 + (Number(data.id) || 1)}`;
    const vehicleText = [payload.vehicleMake, payload.vehicleModel, payload.vehicleYear ? `(${payload.vehicleYear})` : '']
      .filter(Boolean)
      .join(' ') || 'Not specified';
    const scheduleText = [payload.preferredDate || 'Flexible', payload.preferredTime ? `· ${payload.preferredTime}` : '']
      .filter(Boolean)
      .join(' ');

    const waMessage =
      `*DIESEL DRIVE SERVICE BOOKING (${ref})*\n\n` +
      `*Name*: ${firstName} ${lastName}\n` +
      `*Phone*: ${phone}\n` +
      `*Email*: ${email}\n` +
      `*Vehicle*: ${vehicleText}\n` +
      `*Service*: ${payload.serviceType}\n` +
      `*Preferred Schedule*: ${scheduleText}\n` +
      `*Notes*: ${payload.additionalNotes || 'None'}`;

    state.bookingConfirmation = {
      ref,
      customer: `${firstName} ${lastName} · ${phone}`,
      vehicle: vehicleText,
      service: payload.serviceType,
      schedule: scheduleText,
      waUrl: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`
    };

    renderPage('/booking', document.getElementById('app-content'));
    window.scrollTo({ top: 0, behavior: 'auto' });
  } catch (err) {
    console.error('Booking submission error:', err);
    if (errorBox) {
      errorBox.textContent = "We couldn't save your online booking right now. Please try again in a moment, or call the workshop directly on 021 0258 3793.";
    }
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Request Booking';
    }
  }
};

window.resetBookingForm = function() {
  state.booking = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    serviceType: '',
    preferredDate: '',
    preferredTime: '',
    additionalNotes: '',
    attachedFileName: null
  };
  state.selectedVehiclePreset = '';
  state.bookingConfirmation = null;
  renderPage('/booking', document.getElementById('app-content'));
};

// --- CONTACT PAGE (`/contact`) ---
function renderContact(container) {
  container.innerHTML = `
    <section class="page-header-band">
      <div class="container">
        <span class="eyebrow">GET IN TOUCH</span>
        <h1 class="page-title">Contact &amp; Workshop Location</h1>
        <p class="page-header-subtitle">Visit our workshop in Ōtāhuhu, call us directly, or send a quick enquiry on WhatsApp.</p>
      </div>
    </section>

    <section class="section section-primary">
      <div class="container contact-grid">
        <div class="contact-left-stack">
          <div class="card">
            <h2>Workshop Details</h2>
            <ul class="contact-info-list">
              <li>
                <i data-lucide="map-pin" aria-hidden="true"></i>
                <span>31c Atkinson Avenue, Ōtāhuhu, Auckland 1062, NZ</span>
              </li>
              <li>
                <i data-lucide="phone" aria-hidden="true"></i>
                <a href="tel:+642102583793">021 0258 3793</a>
              </li>
              <li>
                <i data-lucide="mail" aria-hidden="true"></i>
                <a href="mailto:z.ali0067@gmail.com">z.ali0067@gmail.com</a>
              </li>
              <li>
                <i data-lucide="clock" aria-hidden="true"></i>
                <span>Mon–Fri 8:00 AM – 5:00 PM · Sat: By Appointment</span>
              </li>
            </ul>
          </div>

          <div class="map-frame-box">
            <iframe
              title="Diesel Drive Workshop Location Map"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2836.7570417726487!2d174.84221131557088!3d-36.94470007967965!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6d0d4eccb87ca7bb%3A0xe54e3895e69e0618!2s31c%20Atkinson%20Avenue%2C%20%C5%8Ct%C4%81huhu%2C%20Auckland%201062!5e0!3m2!1sen!2snz!4v1655000000000!5m2!1sen!2snz"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              allowfullscreen
            ></iframe>
          </div>
        </div>

        <div class="card">
          <h2>Direct Workshop Enquiry</h2>
          <div id="contact-error-region" class="form-error-banner form-stack-spaced" role="alert" aria-live="polite"></div>
          <form onsubmit="handleDirectContactSubmit(event)" novalidate class="form-stack form-stack-spaced">
            <div class="form-field">
              <label for="contact-name" class="form-label">Full Name <span class="required-mark">*</span></label>
              <input type="text" id="contact-name" class="form-input" autocomplete="name" required>
            </div>
            <div class="form-field">
              <label for="contact-phone" class="form-label">Phone Number <span class="required-mark">*</span></label>
              <input type="tel" id="contact-phone" class="form-input" autocomplete="tel" placeholder="e.g. 021 123 4567" required>
            </div>
            <div class="form-field">
              <label for="contact-email" class="form-label">Email Address <span class="required-mark">*</span></label>
              <input type="email" id="contact-email" class="form-input" autocomplete="email" required>
            </div>
            <div class="form-field">
              <label for="contact-message" class="form-label">How can we help? <span class="required-mark">*</span></label>
              <textarea id="contact-message" class="form-input" rows="4" placeholder="Tell us your vehicle model (e.g. Hilux, HiAce, Ranger) and what repair or rebuild help you need..." required></textarea>
            </div>
            <div>
              <button type="submit" class="btn btn-primary">Send Message on WhatsApp</button>
            </div>
            <p class="form-helper">Opens WhatsApp with your message pre-filled for a fast reply from the workshop.</p>
          </form>
        </div>
      </div>
    </section>
  `;
}

window.handleDirectContactSubmit = function(event) {
  event.preventDefault();
  const errorBox = document.getElementById('contact-error-region');
  if (errorBox) errorBox.textContent = '';

  const name = (document.getElementById('contact-name')?.value || '').trim();
  const phone = (document.getElementById('contact-phone')?.value || '').trim();
  const email = (document.getElementById('contact-email')?.value || '').trim();
  const message = (document.getElementById('contact-message')?.value || '').trim();

  if (!name || !phone || !validateEmail(email) || !message) {
    if (errorBox) {
      errorBox.textContent = 'Please enter your name, phone number, a valid email address, and your message before opening WhatsApp.';
    }
    return;
  }

  const waMessage =
    `*DIESEL DRIVE WORKSHOP ENQUIRY*\n\n` +
    `*Name*: ${name}\n` +
    `*Phone*: ${phone}\n` +
    `*Email*: ${email}\n\n` +
    `*Message*:\n${message}`;
  const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;

  window.open(waUrl, '_blank', 'noopener,noreferrer');
  event.target.reset();
  showToast('WhatsApp Ready', 'Your message has been opened in WhatsApp.', 'success');
};

// --- 404 PAGE (`/404`) ---
function renderNotFound(container) {
  container.innerHTML = `
    <section class="not-found-section">
      <div class="container not-found-container">
        <span class="eyebrow">ERROR 404</span>
        <p class="not-found-code" aria-hidden="true">404</p>
        <h1 class="page-title">Page Not Found</h1>
        <p class="not-found-copy">
          The page you are looking for could not be found. Return to the home page or book a diesel service online.
        </p>
        <div class="btn-group btn-group-center">
          <a href="/" class="btn btn-primary">Return Home</a>
          <a href="/booking" class="btn btn-secondary">Book a Service</a>
        </div>
      </div>
    </section>
  `;
}

// --- OWNER PORTAL LOGIN (`/admin-login`) ---
function renderAdminLogin(container) {
  container.innerHTML = `
    <div class="auth-viewport">
      <a href="/" class="logo" aria-label="Diesel Drive Home">
        DIESEL<span class="logo-accent">DRIVE</span>
      </a>

      <div class="auth-card">
        <div class="auth-header">
          <span class="eyebrow">OWNER PORTAL</span>
          <h1>Sign In</h1>
          <p class="form-helper">Manage workshop bookings, verified reviews, and invite links.</p>
        </div>

        <div id="admin-login-error" class="form-error-banner" role="alert" aria-live="polite"></div>

        <form onsubmit="handleAdminLoginSubmit(event)" class="form-stack">
          <div class="form-field">
            <label for="admin-user" class="form-label">Username</label>
            <input type="text" id="admin-user" class="form-input" autocomplete="username" required>
          </div>

          <div class="form-field">
            <label for="admin-pass" class="form-label">Password</label>
            <div class="password-input-wrap">
              <input type="password" id="admin-pass" class="form-input" autocomplete="current-password" required>
              <button
                type="button"
                class="password-toggle-btn"
                aria-label="Show password"
                aria-pressed="false"
                onclick="togglePasswordVisibility('admin-pass', this)"
              >
                <i data-lucide="eye" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <button type="submit" id="admin-login-btn" class="btn btn-primary btn-block">Sign In</button>
        </form>

        <div>
          <a href="/" class="inline-action-link">
            <i data-lucide="arrow-left" aria-hidden="true"></i>
            <span>Return to Website</span>
          </a>
        </div>
      </div>
    </div>
  `;
}

// Unified accessible password visibility toggle
window.togglePasswordVisibility = function(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input || !btn) return;
  const showing = input.type === 'password';
  input.type = showing ? 'text' : 'password';
  btn.setAttribute('aria-pressed', showing ? 'true' : 'false');
  btn.setAttribute('aria-label', showing ? 'Hide password' : 'Show password');
  const icon = btn.querySelector('svg, i');
  if (icon) {
    btn.innerHTML = `<i data-lucide="${showing ? 'eye-off' : 'eye'}" aria-hidden="true"></i>`;
    refreshIcons();
  }
};

window.handleAdminLoginSubmit = async function(event) {
  event.preventDefault();
  const errorBox = document.getElementById('admin-login-error');
  if (errorBox) errorBox.textContent = '';

  const username = (document.getElementById('admin-user')?.value || '').trim();
  const password = document.getElementById('admin-pass')?.value || '';

  try {
    const res = await fetch(`${API_BASE_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    if (res.ok) {
      const data = await res.json();
      sessionStorage.setItem('adminToken', data.token);
      showToast('Signed In', 'Welcome to the Diesel Drive Owner Portal.', 'success');
      navigateTo('/admin');
    } else if (errorBox) {
      errorBox.textContent = 'Incorrect username or password. Please check your credentials and try again.';
    }
  } catch (err) {
    console.error('Login error:', err);
    if (errorBox) {
      errorBox.textContent = 'Unable to connect to the workshop server right now. Please try again.';
    }
  }
};

// --- OWNER DASHBOARD (`/admin`) ---
function renderAdminDashboard(container) {
  const totalBookings = state.bookingsList.length;
  const pendingCount = state.bookingsList.filter((b) => b.status === 'Pending').length;
  const confirmedCount = state.bookingsList.filter((b) => b.status === 'Confirmed').length;
  const completedCount = state.bookingsList.filter((b) => b.status === 'Completed').length;
  const totalReviews = state.adminReviewsList.length;
  const avgRating = totalReviews > 0
    ? (state.adminReviewsList.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / totalReviews).toFixed(1)
    : '5.0';

  let tabHtml = '';

  if (state.adminTab === 'bookings') {
    let filtered = state.bookingsList;
    if (state.adminStatusFilter !== 'all') {
      filtered = filtered.filter((b) => b.status === state.adminStatusFilter);
    }
    if (state.adminSearchQuery.trim()) {
      const q = state.adminSearchQuery.toLowerCase();
      filtered = filtered.filter((b) =>
        `${b.firstName || ''} ${b.lastName || ''} ${b.phone || ''} ${b.email || ''} ${b.vehicleMake || ''} ${b.vehicleModel || ''} ${b.serviceType || ''}`
          .toLowerCase()
          .includes(q)
      );
    }

    const rowsHtml = filtered.length === 0
      ? `<tr><td colspan="7"><div class="empty-state-box">No bookings match your current filter. Clear your search or switch status tabs to view all requests.</div></td></tr>`
      : filtered.map((b) => {
          const statusClass =
            b.status === 'Confirmed' ? 'status-confirmed' :
            b.status === 'Completed' ? 'status-completed' : 'status-pending';

          const cleanPhone = String(b.phone || '').replace(/[^0-9]/g, '');
          const intlPhone = cleanPhone.startsWith('0') ? '64' + cleanPhone.slice(1) : cleanPhone;
          const waMsg = `Hello ${b.firstName}, Diesel Drive here regarding your booking for your ${b.vehicleMake || ''} ${b.vehicleModel || ''} (${b.preferredDate || 'requested date'}).`;
          const waUrl = `https://wa.me/${intlPhone}?text=${encodeURIComponent(waMsg)}`;
          const fullName = `${b.firstName || ''} ${b.lastName || ''}`.trim();

          return `
            <tr>
              <td><span class="table-primary-text">#${escapeHtml(b.id)}</span></td>
              <td>
                <span class="table-primary-text">${escapeHtml(fullName)}</span>
                <span class="table-sub-text">${escapeHtml(b.phone)}</span>
                <span class="table-sub-text">${escapeHtml(b.email)}</span>
              </td>
              <td>
                <span class="table-primary-text">${escapeHtml([b.vehicleMake, b.vehicleModel].filter(Boolean).join(' ') || 'Not specified')}</span>
                <span class="table-sub-text">${b.vehicleYear ? escapeHtml(b.vehicleYear) : ''}</span>
              </td>
              <td>
                <span class="table-primary-text">${escapeHtml(b.serviceType || 'Diesel Repair')}</span>
                ${b.additionalNotes ? `<span class="table-sub-text">${escapeHtml(b.additionalNotes)}</span>` : ''}
              </td>
              <td>
                <span class="table-primary-text">${escapeHtml(b.preferredDate || 'Flexible')}</span>
                <span class="table-sub-text">${escapeHtml(b.preferredTime || 'Any time')}</span>
              </td>
              <td><span class="status-pill ${statusClass}">${escapeHtml(b.status || 'Pending')}</span></td>
              <td>
                <div class="admin-actions-row">
                  ${b.status === 'Pending' ? `<button type="button" class="btn btn-secondary btn-sm" aria-label="Confirm booking #${b.id} for ${escapeHtml(fullName)}" onclick="updateBookingStatus(${b.id}, 'Confirmed')">Confirm</button>` : ''}
                  ${b.status === 'Confirmed' ? `<button type="button" class="btn btn-secondary btn-sm" aria-label="Mark booking #${b.id} as completed" onclick="updateBookingStatus(${b.id}, 'Completed')">Complete</button>` : ''}
                  <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm" aria-label="Message ${escapeHtml(fullName)} on WhatsApp">WhatsApp</a>
                  <button type="button" class="btn btn-danger btn-sm" aria-label="Delete booking #${b.id}" onclick="deleteBooking(${b.id}, '${escapeHtml(fullName).replace(/'/g, "\\'")}')">
                    <i data-lucide="trash-2" aria-hidden="true"></i>
                    <span>Delete</span>
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');

    tabHtml = `
      <div class="admin-control-bar">
        <input
          type="search"
          class="form-input admin-search-input"
          aria-label="Search bookings"
          placeholder="Search customer, phone, or vehicle..."
          value="${escapeHtml(state.adminSearchQuery)}"
          oninput="handleAdminSearch(this.value)"
        >
        <div class="filter-chip-group" role="group" aria-label="Filter bookings by status">
          <button type="button" class="preset-chip ${state.adminStatusFilter === 'all' ? 'selected' : ''}" onclick="handleAdminFilter('all')">All (${totalBookings})</button>
          <button type="button" class="preset-chip ${state.adminStatusFilter === 'Pending' ? 'selected' : ''}" onclick="handleAdminFilter('Pending')">Pending (${pendingCount})</button>
          <button type="button" class="preset-chip ${state.adminStatusFilter === 'Confirmed' ? 'selected' : ''}" onclick="handleAdminFilter('Confirmed')">Confirmed (${confirmedCount})</button>
          <button type="button" class="preset-chip ${state.adminStatusFilter === 'Completed' ? 'selected' : ''}" onclick="handleAdminFilter('Completed')">Completed (${completedCount})</button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Customer</th>
              <th>Vehicle</th>
              <th>Service &amp; Notes</th>
              <th>Preferred Schedule</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  } else if (state.adminTab === 'reviews') {
    tabHtml = state.adminReviewsList.length === 0
      ? `<div class="empty-state-box">No customer reviews have been published yet. Generate a one-time invite link from the Review Invites tab to collect verified feedback.</div>`
      : `<div class="admin-review-list">
          ${state.adminReviewsList.map((rev) => `
            <article class="admin-review-item">
              <div class="admin-review-body">
                <div class="review-author">
                  ${renderAvatarHtml(rev.name, rev.avatar)}
                  <div>
                    <div class="review-author-name">${escapeHtml(rev.name)}</div>
                    <div class="review-author-vehicle">${escapeHtml(rev.vehicle)}</div>
                  </div>
                </div>
                ${renderStarsHtml(rev.rating)}
                <p>"${escapeHtml(rev.quote)}"</p>
              </div>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                aria-label="Delete review by ${escapeHtml(rev.name)}"
                onclick="deleteReview(${rev.id}, '${escapeHtml(rev.name).replace(/'/g, "\\'")}')"
              >
                <i data-lucide="trash-2" aria-hidden="true"></i>
                <span>Delete</span>
              </button>
            </article>
          `).join('')}
        </div>`;
  } else if (state.adminTab === 'invite') {
    const waShareUrl = state.generatedInviteUrl
      ? `https://wa.me/?text=${encodeURIComponent(`Hello ${state.inviteName}, thank you for choosing Diesel Drive for your ${state.inviteVehicle}. We would appreciate a quick review here: ${state.generatedInviteUrl}`)}`
      : '';

    tabHtml = `
      <div class="card admin-narrow-card">
        <h2>Generate One-Time Review Invite</h2>
        <p class="form-helper admin-card-intro">
          Create a single-use link pre-filled with the customer's name and vehicle. The link expires automatically after submission.
        </p>

        <form onsubmit="handleGenerateInviteSubmit(event)" class="form-stack">
          <div class="form-grid-2">
            <div class="form-field">
              <label for="invite-name" class="form-label">Customer Name <span class="required-mark">*</span></label>
              <input type="text" id="invite-name" class="form-input" placeholder="e.g. Sarah Thompson" value="${escapeHtml(state.inviteName)}" oninput="state.inviteName = this.value" required>
            </div>
            <div class="form-field">
              <label for="invite-vehicle" class="form-label">Vehicle <span class="required-mark">*</span></label>
              <input type="text" id="invite-vehicle" class="form-input" placeholder="e.g. Toyota Hilux" value="${escapeHtml(state.inviteVehicle)}" oninput="state.inviteVehicle = this.value" required>
            </div>
          </div>
          <div>
            <button type="submit" class="btn btn-primary">Generate Review Link</button>
          </div>
        </form>

        ${state.generatedInviteUrl ? `
          <div class="invite-result-box">
            <div class="form-label">One-Time Review Link</div>
            <div class="invite-url-bar" id="invite-link-text">${escapeHtml(state.generatedInviteUrl)}</div>
            <div class="btn-group">
              <button type="button" class="btn btn-secondary" onclick="copyInviteLinkToClipboard()">Copy Invite Link</button>
              <a href="${escapeHtml(waShareUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">Send via WhatsApp</a>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  } else if (state.adminTab === 'security') {
    tabHtml = `
      <div class="card admin-narrow-card">
        <h2>Account Security</h2>
        <p class="form-helper admin-card-intro">
          Signed in as <strong>${escapeHtml(state.currentAdminUsername)}</strong>. Update your Owner Portal credentials below.
        </p>

        <form id="admin-security-form" onsubmit="handleUpdateCredentialsSubmit(event)" class="form-stack">
          <div class="form-field">
            <label for="sec-curr-pass" class="form-label">Current Password <span class="required-mark">*</span></label>
            <div class="password-input-wrap">
              <input type="password" id="sec-curr-pass" class="form-input" required>
              <button type="button" class="password-toggle-btn" aria-label="Show password" aria-pressed="false" onclick="togglePasswordVisibility('sec-curr-pass', this)">
                <i data-lucide="eye" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-field">
              <label for="sec-new-user" class="form-label">New Username <span class="required-mark">*</span></label>
              <input type="text" id="sec-new-user" class="form-input" required minlength="3" value="${escapeHtml(state.currentAdminUsername)}">
            </div>
            <div class="form-field">
              <label for="sec-new-pass" class="form-label">New Password <span class="required-mark">*</span></label>
              <div class="password-input-wrap">
                <input type="password" id="sec-new-pass" class="form-input" required minlength="4">
                <button type="button" class="password-toggle-btn" aria-label="Show password" aria-pressed="false" onclick="togglePasswordVisibility('sec-new-pass', this)">
                  <i data-lucide="eye" aria-hidden="true"></i>
                </button>
              </div>
            </div>
          </div>

          <div class="form-field">
            <label for="sec-confirm-pass" class="form-label">Confirm New Password <span class="required-mark">*</span></label>
            <input type="password" id="sec-confirm-pass" class="form-input" required minlength="4">
          </div>

          <div>
            <button type="submit" id="save-sec-btn" class="btn btn-primary">Update Credentials</button>
          </div>
        </form>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="admin-shell">
      <header class="admin-header">
        <div class="container admin-header-flex">
          <div class="admin-brand-group">
            <a href="/admin" class="logo" aria-label="Diesel Drive Owner Portal">
              DIESEL<span class="logo-accent">DRIVE</span>
            </a>
            <span class="admin-badge">Owner Portal</span>
          </div>
          <div class="btn-group">
            <a href="/" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">View Website</a>
            <button type="button" class="btn btn-secondary btn-sm" onclick="handleAdminLogout()">Sign Out</button>
          </div>
        </div>
      </header>

      <div class="container">
        <div class="admin-kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Total Bookings</span>
            <span class="kpi-value">${totalBookings}</span>
          </div>
          <div class="kpi-card kpi-card-warning">
            <span class="kpi-label">Pending</span>
            <span class="kpi-value">${pendingCount}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Confirmed</span>
            <span class="kpi-value">${confirmedCount}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Avg Rating (${totalReviews})</span>
            <span class="kpi-value">${escapeHtml(avgRating)} ★</span>
          </div>
        </div>

        <div class="admin-tabs" role="tablist" aria-label="Owner Portal Sections">
          <button type="button" role="tab" aria-selected="${state.adminTab === 'bookings'}" class="admin-tab-btn ${state.adminTab === 'bookings' ? 'active' : ''}" onclick="switchAdminTab('bookings')">
            <i data-lucide="calendar" aria-hidden="true"></i>
            <span>Bookings (${totalBookings})</span>
          </button>
          <button type="button" role="tab" aria-selected="${state.adminTab === 'reviews'}" class="admin-tab-btn ${state.adminTab === 'reviews' ? 'active' : ''}" onclick="switchAdminTab('reviews')">
            <i data-lucide="message-square" aria-hidden="true"></i>
            <span>Reviews (${totalReviews})</span>
          </button>
          <button type="button" role="tab" aria-selected="${state.adminTab === 'invite'}" class="admin-tab-btn ${state.adminTab === 'invite' ? 'active' : ''}" onclick="switchAdminTab('invite')">
            <i data-lucide="link" aria-hidden="true"></i>
            <span>Review Invites</span>
          </button>
          <button type="button" role="tab" aria-selected="${state.adminTab === 'security'}" class="admin-tab-btn ${state.adminTab === 'security' ? 'active' : ''}" onclick="switchAdminTab('security')">
            <i data-lucide="shield-check" aria-hidden="true"></i>
            <span>Account Security</span>
          </button>
        </div>

        <div id="admin-tab-panel">${tabHtml}</div>
      </div>
    </div>
  `;
}

window.handleAdminSearch = function(val) {
  state.adminSearchQuery = val;
  renderPage('/admin', document.getElementById('app-content'));
  const input = document.querySelector('.admin-search-input');
  if (input) {
    input.focus();
    input.setSelectionRange(val.length, val.length);
  }
};

window.handleAdminFilter = function(status) {
  state.adminStatusFilter = status;
  renderPage('/admin', document.getElementById('app-content'));
};

window.switchAdminTab = function(tab) {
  state.adminTab = tab;
  renderPage('/admin', document.getElementById('app-content'));
};

window.handleAdminLogout = function() {
  sessionStorage.removeItem('adminToken');
  showToast('Signed Out', 'You have signed out of the Owner Portal.', 'success');
  navigateTo('/');
};

window.updateBookingStatus = async function(id, status) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      showToast('Status Updated', `Booking #${id} marked as ${status}.`, 'success');
      await fetchAdminData();
      renderPage('/admin', document.getElementById('app-content'));
    } else {
      showToast('Update Failed', 'Could not update booking status.', 'error');
    }
  } catch (err) {
    console.error('Update status error:', err);
    showToast('Connection Error', 'Could not reach the server.', 'error');
  }
};

window.deleteBooking = async function(id, customerName) {
  const confirmed = window.confirm(`Permanently delete Booking #${id} for ${customerName || 'this customer'}? This cannot be undone.`);
  if (!confirmed) return;

  try {
    const res = await fetch(`${API_BASE_URL}/api/bookings/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Booking Deleted', `Booking #${id} has been removed.`, 'success');
      await fetchAdminData();
      renderPage('/admin', document.getElementById('app-content'));
    } else {
      showToast('Delete Failed', 'Could not delete this booking.', 'error');
    }
  } catch (err) {
    console.error('Delete booking error:', err);
    showToast('Connection Error', 'Could not reach the server.', 'error');
  }
};

window.deleteReview = async function(id, name) {
  const confirmed = window.confirm(`Permanently remove this review by ${name || 'this customer'} from the public website? This cannot be undone.`);
  if (!confirmed) return;

  try {
    const res = await fetch(`${API_BASE_URL}/api/reviews/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Review Deleted', 'The customer review has been removed.', 'success');
      await fetchAdminData();
      renderPage('/admin', document.getElementById('app-content'));
    } else {
      showToast('Delete Failed', 'Could not delete this review.', 'error');
    }
  } catch (err) {
    console.error('Delete review error:', err);
    showToast('Connection Error', 'Could not reach the server.', 'error');
  }
};

window.handleGenerateInviteSubmit = async function(event) {
  event.preventDefault();
  const name = state.inviteName.trim();
  const vehicle = state.inviteVehicle.trim();
  if (!name || !vehicle) return;

  try {
    const res = await fetch(`${API_BASE_URL}/api/invites`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, vehicle })
    });
    if (res.ok) {
      const data = await res.json();
      state.generatedInviteUrl = `${window.location.origin}${BASE_PATH}/submit-review?token=${data.token}`;
      showToast('Invite Link Ready', 'One-time review link generated.', 'success');
      renderPage('/admin', document.getElementById('app-content'));
    } else {
      showToast('Error', 'Could not generate invite link.', 'error');
    }
  } catch (err) {
    console.error('Invite error:', err);
    showToast('Connection Error', 'Could not reach the server.', 'error');
  }
};

window.copyInviteLinkToClipboard = function() {
  const el = document.getElementById('invite-link-text');
  if (!el) return;
  navigator.clipboard.writeText(el.textContent).then(() => {
    showToast('Link Copied', 'Invite link copied to clipboard.', 'success');
  }).catch(() => {
    showToast('Copy Failed', 'Please select and copy the link manually.', 'error');
  });
};

window.handleUpdateCredentialsSubmit = async function(event) {
  event.preventDefault();
  const currentPassword = document.getElementById('sec-curr-pass').value;
  const newUsername = document.getElementById('sec-new-user').value.trim();
  const newPassword = document.getElementById('sec-new-pass').value;
  const confirmPassword = document.getElementById('sec-confirm-pass').value;
  const token = sessionStorage.getItem('adminToken');

  if (newPassword !== confirmPassword) {
    showToast('Password Mismatch', 'New password and confirmation must match.', 'error');
    return;
  }

  const btn = document.getElementById('save-sec-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Updating...';
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newUsername, newPassword, token })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      state.currentAdminUsername = data.username || newUsername;
      showToast('Credentials Updated', 'Owner Portal login details have been updated.', 'success');
      renderPage('/admin', document.getElementById('app-content'));
    } else {
      showToast('Update Failed', data.error || 'Could not update credentials.', 'error');
    }
  } catch (err) {
    console.error('Credentials update error:', err);
    showToast('Connection Error', 'Could not reach the server.', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Update Credentials';
    }
  }
};

// --- SUBMIT REVIEW PAGE (`/submit-review`) ---
function renderSubmitReview(container) {
  let bodyHtml = '';

  if (state.reviewInviteStatus === 'loading') {
    bodyHtml = `<div class="loader-container"><div class="loader"></div></div>`;
  } else if (state.reviewInviteStatus === 'invalid') {
    bodyHtml = `
      <div class="confirmation-view">
        <div class="status-circle status-circle-error" aria-hidden="true">
          <i data-lucide="alert-circle"></i>
        </div>
        <h2>Invalid Invite Link</h2>
        <p>This review link is invalid or has expired. Please contact Diesel Drive on 021 0258 3793 if you need a new link.</p>
        <a href="/" class="btn btn-secondary">Return Home</a>
      </div>
    `;
  } else if (state.reviewInviteStatus === 'used') {
    bodyHtml = `
      <div class="confirmation-view">
        <div class="status-circle status-circle-success" aria-hidden="true">
          <i data-lucide="check"></i>
        </div>
        <h2>Feedback Already Submitted</h2>
        <p>Thank you — feedback has already been submitted with this link.</p>
        <a href="/" class="btn btn-secondary">Return Home</a>
      </div>
    `;
  } else {
    let starsButtons = '';
    for (let s = 1; s <= 5; s++) {
      const active = s <= state.selectedRating;
      starsButtons += `
        <button
          type="button"
          class="star-btn ${active ? 'active' : ''}"
          aria-label="Rate ${s} out of 5 stars"
          aria-pressed="${active ? 'true' : 'false'}"
          onclick="selectRatingStar(${s})"
        >
          <i data-lucide="star" aria-hidden="true"></i>
        </button>
      `;
    }

    bodyHtml = `
      <div id="review-error-region" class="form-error-banner" role="alert" aria-live="polite"></div>

      <form onsubmit="handleClientReviewSubmit(event)" class="form-stack">
        <div class="form-field">
          <label for="rev-client-name" class="form-label">Your Name</label>
          <input type="text" id="rev-client-name" class="form-input" value="${escapeHtml(state.reviewInviteName)}" readonly required>
        </div>

        <div class="form-field">
          <label for="rev-client-vehicle" class="form-label">Your Vehicle</label>
          <input type="text" id="rev-client-vehicle" class="form-input" value="${escapeHtml(state.reviewInviteVehicle)}" readonly required>
        </div>

        <div class="form-field">
          <span class="form-label">Rating</span>
          <div class="review-star-selector" role="group" aria-label="Select star rating">
            ${starsButtons}
          </div>
        </div>

        <div class="form-field">
          <label for="rev-file-input" class="form-label">Profile Photo (Optional, max 2MB)</label>
          <div class="photo-upload-row">
            ${state.reviewAvatarBase64
              ? `${renderAvatarHtml(state.reviewInviteName, state.reviewAvatarBase64)}
                 <button type="button" class="btn btn-danger btn-sm" onclick="removeReviewAvatar()">Remove Photo</button>`
              : `<input type="file" id="rev-file-input" class="form-input" accept="image/*" onchange="handleReviewAvatarChange(this)">`
            }
          </div>
        </div>

        <div class="form-field">
          <label for="rev-client-quote" class="form-label">Your Review <span class="required-mark">*</span></label>
          <textarea id="rev-client-quote" class="form-input" rows="4" placeholder="Share how your repair or engine rebuild went..." required></textarea>
        </div>

        <div>
          <button type="submit" id="submit-review-btn" class="btn btn-primary btn-block">Submit Review</button>
        </div>
      </form>
    `;
  }

  container.innerHTML = `
    <section class="page-header-band">
      <div class="container-compact">
        <span class="eyebrow">VERIFIED FEEDBACK</span>
        <h1 class="page-title">Submit Service Review</h1>
        <p class="page-header-subtitle">Thank you for choosing Diesel Drive Auckland.</p>
      </div>
    </section>

    <section class="section section-secondary">
      <div class="container-compact">
        <div class="card">${bodyHtml}</div>
      </div>
    </section>
  `;
}

window.selectRatingStar = function(val) {
  state.selectedRating = val;
  document.querySelectorAll('.star-btn').forEach((btn, idx) => {
    const active = idx < val;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
};

window.handleReviewAvatarChange = function(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  if (file.size > 2 * 1024 * 1024) {
    showToast('Photo Too Large', 'Please choose an image smaller than 2MB.', 'error');
    input.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = function(e) {
    state.reviewAvatarBase64 = e.target.result;
    renderPage('/submit-review', document.getElementById('app-content'));
  };
  reader.readAsDataURL(file);
};

window.removeReviewAvatar = function() {
  state.reviewAvatarBase64 = '';
  renderPage('/submit-review', document.getElementById('app-content'));
};

window.handleClientReviewSubmit = async function(event) {
  event.preventDefault();
  const errorBox = document.getElementById('review-error-region');
  if (errorBox) errorBox.textContent = '';

  const name = (document.getElementById('rev-client-name')?.value || '').trim();
  const vehicle = (document.getElementById('rev-client-vehicle')?.value || '').trim();
  const quote = (document.getElementById('rev-client-quote')?.value || '').trim();

  if (!name || !vehicle || !quote) {
    if (errorBox) errorBox.textContent = 'Please write your review comment before submitting.';
    return;
  }

  const btn = document.getElementById('submit-review-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Submitting...';
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        vehicle,
        rating: state.selectedRating,
        quote,
        avatar: state.reviewAvatarBase64 || null,
        token: state.reviewToken
      })
    });

    if (res.ok) {
      showToast('Review Published', 'Thank you for sharing your feedback.', 'success');
      state.reviewAvatarBase64 = '';
      state.selectedRating = 5;
      setTimeout(() => navigateTo('/'), 1200);
    } else {
      const errData = await res.json().catch(() => ({}));
      if (errorBox) {
        errorBox.textContent = errData.error || "We couldn't submit your review right now. Please check your connection and try again.";
      }
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Submit Review';
      }
    }
  } catch (err) {
    console.error('Review submission error:', err);
    if (errorBox) {
      errorBox.textContent = "We couldn't submit your review right now. Please check your connection and try again.";
    }
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Submit Review';
    }
  }
};

// 7. Global Event Listeners & Boot
window.addEventListener('scroll', () => {
  const header = document.getElementById('main-header-id');
  if (!header) return;
  header.classList.toggle('scrolled', window.scrollY > 40);
});

const mobileMenuBtn = document.getElementById('mobile-menu-btn-id');
if (mobileMenuBtn) {
  mobileMenuBtn.addEventListener('click', () => {
    const mobileNav = document.getElementById('mobile-nav-id');
    const menuIcon = document.getElementById('menu-icon-id');
    if (!mobileNav) return;

    const isOpen = mobileNav.classList.toggle('open');
    mobileMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (menuIcon) {
      mobileMenuBtn.innerHTML = `<i data-lucide="${isOpen ? 'x' : 'menu'}" id="menu-icon-id" aria-hidden="true"></i>`;
      refreshIcons();
    }
  });
}

const yearEl = document.getElementById('copyright-year');
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}

document.addEventListener('click', (e) => {
  const anchor = e.target.closest('a');
  if (!anchor) return;
  if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;

  const href = anchor.getAttribute('href');
  if (!href) return;
  if (
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('tel:') ||
    href.startsWith('mailto:') ||
    href.startsWith('javascript:') ||
    href.startsWith('#')
  ) {
    if (href.startsWith('#/')) {
      e.preventDefault();
      navigateTo(href);
    }
    return;
  }

  if (href.startsWith('/')) {
    e.preventDefault();
    navigateTo(href);
  }
});

window.addEventListener('popstate', router);
window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', () => {
  refreshIcons();
  router();
});
