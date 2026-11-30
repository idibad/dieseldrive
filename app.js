/* ==========================================================================
   DIESEL DRIVE — MULTI-PAGE CLIENT CONTROLLER (v4.1 SEO + SECURE ADMIN UI)
   Handles:
   - Global navigation drawer, sticky header, copyright year & Lucide icons
   - Interactive Booking Form on /booking/ (with ?service= pre-selection)
   - Interactive WhatsApp Enquiry Form on /contact/
   - Secure Owner Portal (/admin-login/, /admin/) with Left Vertical Sidebar,
     Mobile Drawer + Bottom Nav, Native Mobile Booking Cards, & Bearer Auth
   - Review Invite Submission (/submit-review/)
   ========================================================================== */

const API_BASE_URL = window.API_BASE_URL || (
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? ''
    : 'https://dieseldrive.onrender.com'
);

const WHATSAPP_NUMBER = '642102583793';

// Application State (Admin & Review Portal)
const state = {
  adminTab: 'bookings',
  adminSidebarOpen: false,
  adminSearchQuery: '',
  adminStatusFilter: 'all',
  bookingsList: [],
  adminReviewsList: [],
  currentAdminUsername: 'admin',
  persistenceInfo: null,
  lastEnvSync: null,
  generatedInviteUrl: '',
  inviteName: '',
  inviteVehicle: '',

  reviewToken: '',
  reviewInviteStatus: 'loading',
  reviewInviteName: '',
  reviewInviteVehicle: '',
  reviewAvatarBase64: '',
  selectedRating: 5
};

// 1. Utility Helpers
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

function getAdminToken() {
  return sessionStorage.getItem('adminToken') || '';
}

function getAdminAuthHeaders(extra = {}) {
  const token = getAdminToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

function handleAdminUnauthorized() {
  sessionStorage.removeItem('adminToken');
  window.location.replace('/admin-login/?expired=1');
}

// 2. Global Navigation Chrome
function initGlobalChrome() {
  window.addEventListener('scroll', () => {
    const header = document.getElementById('main-header-id');
    if (header) header.classList.toggle('scrolled', window.scrollY > 40);
  });

  const mobileMenuBtn = document.getElementById('mobile-menu-btn-id');
  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => {
      const mobileNav = document.getElementById('mobile-nav-id');
      if (!mobileNav) return;
      const isOpen = mobileNav.classList.toggle('open');
      mobileMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      mobileMenuBtn.innerHTML = `<i data-lucide="${isOpen ? 'x' : 'menu'}" id="menu-icon-id" aria-hidden="true"></i>`;
      refreshIcons();
    });
  }

  const yearEl = document.getElementById('copyright-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Close mobile admin sidebar on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.adminSidebarOpen) {
      window.setAdminSidebarOpen(false);
    }
  });
}

// 3. Booking Page Interactivity (/booking/)
function resolveServiceQueryValue(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return '';
  if (val === '4x4' || val === '4x4 repair' || val === '4wd' || val === 'repair') return '4x4 repair';
  if (val === 'engine' || val === 'engine repair' || val === 'diesel' || val === 'petrol') return 'Engine repair';
  if (val === 'rebuild' || val === 'engine rebuild' || val === 'complete engine rebuild') return 'Engine rebuild';
  if (val === 'other') return 'Other';
  return '';
}

function initBookingPage() {
  const form = document.getElementById('booking-form');
  if (!form) return;

  const dateInput = document.getElementById('preferred-date');
  if (dateInput) {
    dateInput.min = new Date().toISOString().split('T')[0];
  }

  const params = new URLSearchParams(window.location.search);
  const resolvedService = resolveServiceQueryValue(params.get('service'));
  const serviceSelect = document.getElementById('service-type');
  if (resolvedService && serviceSelect) {
    serviceSelect.value = resolvedService;
  }

  const presetChips = form.querySelectorAll('.preset-chip[data-preset-key]');
  presetChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const make = chip.getAttribute('data-make') || '';
      const model = chip.getAttribute('data-model') || '';
      const key = chip.getAttribute('data-preset-key') || '';
      const makeEl = document.getElementById('vehicle-make');
      const modelEl = document.getElementById('vehicle-model');
      if (makeEl) makeEl.value = make;
      if (modelEl) modelEl.value = model;

      presetChips.forEach((c) => {
        const active = c === chip;
        c.classList.toggle('selected', active);
        c.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (key === 'other' && makeEl) {
        makeEl.focus();
      }
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorBox = document.getElementById('booking-error-region');
    if (errorBox) errorBox.textContent = '';

    const firstName = (document.getElementById('first-name')?.value || '').trim();
    const lastName = (document.getElementById('last-name')?.value || '').trim();
    const phone = (document.getElementById('phone-number')?.value || '').trim();
    const email = (document.getElementById('email-address')?.value || '').trim();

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

    const vehicleMake = (document.getElementById('vehicle-make')?.value || '').trim() || null;
    const vehicleModel = (document.getElementById('vehicle-model')?.value || '').trim() || null;
    const vehicleYearRaw = (document.getElementById('vehicle-year')?.value || '').trim();
    const vehicleYear = vehicleYearRaw ? parseInt(vehicleYearRaw, 10) : null;
    const serviceType = (document.getElementById('service-type')?.value || '').trim() || 'Other';
    const preferredDate = (document.getElementById('preferred-date')?.value || '').trim() || null;
    const preferredTime = (document.getElementById('preferred-time')?.value || '').trim() || null;
    const additionalNotes = (document.getElementById('additional-notes')?.value || '').trim() || null;

    const payload = {
      firstName,
      lastName,
      email,
      phone,
      vehicleMake,
      vehicleModel,
      vehicleYear,
      serviceType,
      preferredDate,
      preferredTime,
      additionalNotes,
      attachedFileName: null
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Booking request failed');

      const data = await res.json();
      const ref = `#DD-${1000 + (Number(data.id) || 1)}`;
      const vehicleText = [vehicleMake, vehicleModel, vehicleYear ? `(${vehicleYear})` : '']
        .filter(Boolean)
        .join(' ') || 'Not specified';
      const scheduleText = [preferredDate || 'Flexible', preferredTime ? `· ${preferredTime}` : '']
        .filter(Boolean)
        .join(' ');

      const waMessage =
        `*DIESEL DRIVE SERVICE BOOKING (${ref})*\n\n` +
        `*Name*: ${firstName} ${lastName}\n` +
        `*Phone*: ${phone}\n` +
        `*Email*: ${email}\n` +
        `*Vehicle*: ${vehicleText}\n` +
        `*Service*: ${serviceType}\n` +
        `*Preferred Schedule*: ${scheduleText}\n` +
        `*Notes*: ${additionalNotes || 'None'}`;
      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;

      const mount = document.getElementById('booking-card-mount');
      if (mount) {
        mount.innerHTML = `
          <div class="confirmation-view">
            <div class="status-circle status-circle-success" aria-hidden="true">
              <i data-lucide="check"></i>
            </div>
            <h3>Booking Request Received</h3>
            <p>
              Reference <strong>${escapeHtml(ref)}</strong>. We have received your request and will contact you to confirm a time, usually on WhatsApp or by phone.
            </p>
            <div class="summary-box">
              <div class="summary-row">
                <span class="summary-key">Customer</span>
                <span class="summary-val">${escapeHtml(firstName)} ${escapeHtml(lastName)} · ${escapeHtml(phone)}</span>
              </div>
              <div class="summary-row">
                <span class="summary-key">Vehicle</span>
                <span class="summary-val">${escapeHtml(vehicleText)}</span>
              </div>
              <div class="summary-row">
                <span class="summary-key">Service</span>
                <span class="summary-val">${escapeHtml(serviceType)}</span>
              </div>
              <div class="summary-row">
                <span class="summary-key">Preferred Schedule</span>
                <span class="summary-val">${escapeHtml(scheduleText)}</span>
              </div>
            </div>
            <div class="btn-group btn-group-center">
              <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">
                <i data-lucide="message-square" aria-hidden="true"></i>
                <span>Send Details on WhatsApp</span>
              </a>
              <a href="/booking/" class="btn btn-secondary">Book Another Vehicle</a>
              <a href="/" class="inline-action-link">Return Home</a>
            </div>
          </div>
        `;
        refreshIcons();
        mount.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err) {
      console.error('Booking submission error:', err);
      if (errorBox) {
        errorBox.textContent = "We couldn't save your online booking right now. Please try again in a moment, or call the workshop directly on 021 0258 3793.";
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Booking Request';
      }
    }
  });
}

// 4. Contact Page Interactivity (/contact/)
function initContactPage() {
  const form = document.getElementById('direct-contact-form');
  if (!form) return;

  form.addEventListener('submit', (event) => {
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
    form.reset();
    showToast('WhatsApp Ready', 'Your message has been opened in WhatsApp.', 'success');
  });
}

// 5. Private Utility Portals (/admin-login/, /admin/, /submit-review/)
async function fetchAdminData() {
  try {
    const headers = getAdminAuthHeaders();
    const [resB, resR, resU] = await Promise.all([
      fetch(`${API_BASE_URL}/api/bookings`, { headers }),
      fetch(`${API_BASE_URL}/api/reviews`, { headers }),
      fetch(`${API_BASE_URL}/api/admin/current-user`, { headers })
    ]);

    if (resB.status === 401 || resU.status === 401) {
      handleAdminUnauthorized();
      return false;
    }

    if (resB.ok) state.bookingsList = await resB.json();
    if (resR.ok) state.adminReviewsList = await resR.json();
    if (resU.ok) {
      const userData = await resU.json();
      state.currentAdminUsername = userData.username || 'admin';
      state.persistenceInfo = userData.persistence || null;
    }
    return true;
  } catch (err) {
    console.error('Error fetching admin data:', err);
    showToast('Connection Error', 'Could not load workshop data from the server.', 'error');
    return false;
  }
}

async function validateReviewToken() {
  state.reviewToken = '';
  state.reviewInviteStatus = 'invalid';
  state.reviewInviteName = '';
  state.reviewInviteVehicle = '';

  const searchParams = new URLSearchParams(window.location.search);
  const token = searchParams.get('token');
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

function renderAdminLogin(container) {
  const params = new URLSearchParams(window.location.search);
  const expiredMsg = params.get('expired') === '1'
    ? 'Your session has expired. Please sign in again.'
    : '';

  container.innerHTML = `
    <div class="auth-viewport">
      <a href="/" class="logo" aria-label="Diesel Drive Home">
        DIESEL<span class="logo-accent">DRIVE</span>
      </a>

      <div class="auth-card">
        <div class="auth-header">
          <span class="eyebrow">OWNER PORTAL</span>
          <h1>Sign In</h1>
          <p class="form-helper">Manage workshop bookings, reviews, invite links, and security.</p>
        </div>

        <div id="admin-login-error" class="form-error-banner" role="alert" aria-live="polite">${escapeHtml(expiredMsg)}</div>

        <form onsubmit="handleAdminLoginSubmit(event)" class="form-stack">
          <div class="form-field">
            <label for="admin-user" class="form-label">Username</label>
            <input type="text" id="admin-user" class="form-input" autocomplete="username" autocapitalize="none" required>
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
  refreshIcons();
}

window.togglePasswordVisibility = function(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input || !btn) return;
  const showing = input.type === 'password';
  input.type = showing ? 'text' : 'password';
  btn.setAttribute('aria-pressed', showing ? 'true' : 'false');
  btn.setAttribute('aria-label', showing ? 'Hide password' : 'Show password');
  btn.innerHTML = `<i data-lucide="${showing ? 'eye-off' : 'eye'}" aria-hidden="true"></i>`;
  refreshIcons();
};

window.handleAdminLoginSubmit = async function(event) {
  event.preventDefault();
  const errorBox = document.getElementById('admin-login-error');
  if (errorBox) errorBox.textContent = '';

  const btn = document.getElementById('admin-login-btn');
  const username = (document.getElementById('admin-user')?.value || '').trim();
  const password = document.getElementById('admin-pass')?.value || '';

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Signing In...';
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && data.token) {
      sessionStorage.setItem('adminToken', data.token);
      window.location.href = '/admin/';
      return;
    }

    if (errorBox) {
      errorBox.textContent = data.error || 'Incorrect username or password. Please check your credentials and try again.';
    }
  } catch (err) {
    console.error('Login error:', err);
    if (errorBox) {
      errorBox.textContent = 'Unable to connect to the workshop server right now. Please try again.';
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  }
};

function getAdminSectionMeta(tab) {
  switch (tab) {
    case 'bookings':
      return { title: 'Booking Requests', subtitle: 'Review, confirm, and manage incoming workshop bookings.' };
    case 'reviews':
      return { title: 'Customer Reviews', subtitle: 'Manage collected verified customer feedback.' };
    case 'invite':
      return { title: 'Review Invites', subtitle: 'Generate single-use review links for completed jobs.' };
    case 'security':
      return { title: 'Account Security', subtitle: 'Update Owner Portal credentials and deploy persistence.' };
    default:
      return { title: 'Owner Portal', subtitle: 'Diesel Drive workshop management.' };
  }
}

function renderAdminDashboard(container) {
  const totalBookings = state.bookingsList.length;
  const pendingCount = state.bookingsList.filter((b) => b.status === 'Pending').length;
  const confirmedCount = state.bookingsList.filter((b) => b.status === 'Confirmed').length;
  const completedCount = state.bookingsList.filter((b) => b.status === 'Completed').length;
  const totalReviews = state.adminReviewsList.length;
  const avgRating = totalReviews > 0
    ? (state.adminReviewsList.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / totalReviews).toFixed(1)
    : '—';

  const sectionMeta = getAdminSectionMeta(state.adminTab);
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

    const desktopRowsHtml = filtered.length === 0
      ? `<tr><td colspan="7"><div class="empty-state-box">No bookings match your current filter.</div></td></tr>`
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
                <span class="table-primary-text">${escapeHtml(b.serviceType || 'Other')}</span>
                ${b.additionalNotes ? `<span class="table-sub-text">${escapeHtml(b.additionalNotes)}</span>` : ''}
              </td>
              <td>
                <span class="table-primary-text">${escapeHtml(b.preferredDate || 'Flexible')}</span>
                <span class="table-sub-text">${escapeHtml(b.preferredTime || 'Any time')}</span>
              </td>
              <td><span class="status-pill ${statusClass}">${escapeHtml(b.status || 'Pending')}</span></td>
              <td>
                <div class="admin-actions-row">
                  ${b.status === 'Pending' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="updateBookingStatus(${b.id}, 'Confirmed')">Confirm</button>` : ''}
                  ${b.status === 'Confirmed' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="updateBookingStatus(${b.id}, 'Completed')">Complete</button>` : ''}
                  <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">WhatsApp</a>
                  <button type="button" class="btn btn-danger btn-sm" onclick="deleteBooking(${b.id}, '${escapeHtml(fullName).replace(/'/g, "\\'")}')">
                    <i data-lucide="trash-2" aria-hidden="true"></i>
                    <span>Delete</span>
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');

    const mobileCardsHtml = filtered.length === 0
      ? `<div class="empty-state-box">No bookings match your current filter.</div>`
      : filtered.map((b) => {
          const statusClass =
            b.status === 'Confirmed' ? 'status-confirmed' :
            b.status === 'Completed' ? 'status-completed' : 'status-pending';

          const cleanPhone = String(b.phone || '').replace(/[^0-9]/g, '');
          const intlPhone = cleanPhone.startsWith('0') ? '64' + cleanPhone.slice(1) : cleanPhone;
          const waMsg = `Hello ${b.firstName}, Diesel Drive here regarding your booking for your ${b.vehicleMake || ''} ${b.vehicleModel || ''} (${b.preferredDate || 'requested date'}).`;
          const waUrl = `https://wa.me/${intlPhone}?text=${encodeURIComponent(waMsg)}`;
          const fullName = `${b.firstName || ''} ${b.lastName || ''}`.trim();
          const vehicleLabel = [b.vehicleMake, b.vehicleModel, b.vehicleYear ? `(${b.vehicleYear})` : '']
            .filter(Boolean)
            .join(' ') || 'Not specified';

          return `
            <article class="admin-booking-card">
              <div class="admin-booking-card-head">
                <div>
                  <span class="booking-card-id">Booking #${escapeHtml(b.id)}</span>
                  <h3 class="booking-card-customer">${escapeHtml(fullName)}</h3>
                </div>
                <span class="status-pill ${statusClass}">${escapeHtml(b.status || 'Pending')}</span>
              </div>

              <div class="booking-card-meta">
                <div class="booking-meta-row">
                  <i data-lucide="car" aria-hidden="true"></i>
                  <span><strong>${escapeHtml(vehicleLabel)}</strong></span>
                </div>
                <div class="booking-meta-row">
                  <i data-lucide="wrench" aria-hidden="true"></i>
                  <span>${escapeHtml(b.serviceType || 'Other')}</span>
                </div>
                <div class="booking-meta-row">
                  <i data-lucide="calendar" aria-hidden="true"></i>
                  <span>${escapeHtml(b.preferredDate || 'Flexible')}${b.preferredTime ? ` · ${escapeHtml(b.preferredTime)}` : ''}</span>
                </div>
                <div class="booking-meta-row">
                  <i data-lucide="phone" aria-hidden="true"></i>
                  <a href="tel:${escapeHtml(cleanPhone)}">${escapeHtml(b.phone)}</a>
                </div>
                <div class="booking-meta-row">
                  <i data-lucide="mail" aria-hidden="true"></i>
                  <a href="mailto:${escapeHtml(b.email)}">${escapeHtml(b.email)}</a>
                </div>
              </div>

              ${b.additionalNotes ? `<p class="booking-card-notes">${escapeHtml(b.additionalNotes)}</p>` : ''}

              <div class="booking-card-actions">
                ${b.status === 'Pending' ? `<button type="button" class="btn btn-primary btn-sm" onclick="updateBookingStatus(${b.id}, 'Confirmed')">Confirm</button>` : ''}
                ${b.status === 'Confirmed' ? `<button type="button" class="btn btn-primary btn-sm" onclick="updateBookingStatus(${b.id}, 'Completed')">Complete</button>` : ''}
                <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
                  <i data-lucide="message-square" aria-hidden="true"></i>
                  <span>WhatsApp</span>
                </a>
                <button type="button" class="btn btn-danger btn-sm" onclick="deleteBooking(${b.id}, '${escapeHtml(fullName).replace(/'/g, "\\'")}')">
                  <i data-lucide="trash-2" aria-hidden="true"></i>
                  <span>Delete</span>
                </button>
              </div>
            </article>
          `;
        }).join('');

    tabHtml = `
      <div class="admin-control-bar">
        <div class="admin-search-wrap">
          <i data-lucide="search" aria-hidden="true"></i>
          <input
            type="search"
            class="form-input admin-search-input"
            aria-label="Search bookings"
            placeholder="Search customer, phone, or vehicle..."
            value="${escapeHtml(state.adminSearchQuery)}"
            oninput="handleAdminSearch(this.value)"
          >
        </div>
        <div class="filter-chip-group" role="group" aria-label="Filter bookings by status">
          <button type="button" class="preset-chip ${state.adminStatusFilter === 'all' ? 'selected' : ''}" onclick="handleAdminFilter('all')">All (${totalBookings})</button>
          <button type="button" class="preset-chip ${state.adminStatusFilter === 'Pending' ? 'selected' : ''}" onclick="handleAdminFilter('Pending')">Pending (${pendingCount})</button>
          <button type="button" class="preset-chip ${state.adminStatusFilter === 'Confirmed' ? 'selected' : ''}" onclick="handleAdminFilter('Confirmed')">Confirmed (${confirmedCount})</button>
          <button type="button" class="preset-chip ${state.adminStatusFilter === 'Completed' ? 'selected' : ''}" onclick="handleAdminFilter('Completed')">Completed (${completedCount})</button>
        </div>
      </div>

      <div class="table-wrap admin-table-desktop">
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
          <tbody>${desktopRowsHtml}</tbody>
        </table>
      </div>

      <div class="admin-booking-cards">
        ${mobileCardsHtml}
      </div>
    `;
  } else if (state.adminTab === 'reviews') {
    tabHtml = state.adminReviewsList.length === 0
      ? `<div class="empty-state-box">No customer reviews collected yet. Generate a one-time invite link from Review Invites.</div>`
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
              <button type="button" class="btn btn-danger btn-sm" onclick="deleteReview(${rev.id}, '${escapeHtml(rev.name).replace(/'/g, "\\'")}')">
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
              <input type="text" id="invite-name" class="form-input" placeholder="Customer name" value="${escapeHtml(state.inviteName)}" oninput="state.inviteName = this.value" required>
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
              <button type="button" class="btn btn-secondary" onclick="copyTextValue('invite-link-text', 'Invite link copied.')">Copy Invite Link</button>
              <a href="${escapeHtml(waShareUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">Send via WhatsApp</a>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  } else if (state.adminTab === 'security') {
    const p = state.persistenceInfo || {};
    const isPersistent = Boolean(p.hasPersistentDisk || p.hasEnvCredentials);
    const statusBannerHtml = isPersistent
      ? `<div class="security-status-banner security-status-ok">
          <i data-lucide="shield-check" aria-hidden="true"></i>
          <div>
            <strong>Protected across deploys</strong>
            <p>${p.hasPersistentDisk ? 'Database is stored on a persistent disk.' : 'Credentials are pinned via Render Environment Variables (ADMIN_USER / ADMIN_PASS_HASH) and hashed with salted scrypt.'}</p>
          </div>
        </div>`
      : `<div class="security-status-banner security-status-warn">
          <i data-lucide="alert-triangle" aria-hidden="true"></i>
          <div>
            <strong>Pin credentials so they never reset on GitHub pushes</strong>
            <p>Passwords are stored using salted <code>scrypt</code> hashing and signed HMAC sessions. Because Render's free filesystem resets on each deploy, update your credentials below and paste the generated <code>ADMIN_USER</code> and <code>ADMIN_PASS_HASH</code> into <strong>Render → Environment</strong> (or attach a Persistent Disk with <code>DATA_DIR=/var/data</code>).</p>
          </div>
        </div>`;

    const envSyncBoxHtml = state.lastEnvSync
      ? `<div class="invite-result-box">
          <div class="form-label">Save these in Render → Environment (so deploys never reset your login)</div>
          <div class="env-sync-grid">
            <div class="env-sync-item">
              <span class="env-sync-key">ADMIN_USER</span>
              <code id="env-sync-user" class="env-sync-val">${escapeHtml(state.lastEnvSync.ADMIN_USER)}</code>
              <button type="button" class="btn btn-secondary btn-sm" onclick="copyTextValue('env-sync-user', 'ADMIN_USER copied.')">Copy</button>
            </div>
            <div class="env-sync-item">
              <span class="env-sync-key">ADMIN_PASS_HASH</span>
              <code id="env-sync-hash" class="env-sync-val">${escapeHtml(state.lastEnvSync.ADMIN_PASS_HASH)}</code>
              <button type="button" class="btn btn-secondary btn-sm" onclick="copyTextValue('env-sync-hash', 'ADMIN_PASS_HASH copied.')">Copy</button>
            </div>
          </div>
        </div>`
      : '';

    tabHtml = `
      <div class="card admin-narrow-card">
        <h2>Account Security</h2>
        <p class="form-helper admin-card-intro">
          Signed in as <strong>${escapeHtml(state.currentAdminUsername)}</strong>. Passwords require at least 8 characters and are hashed with salted scrypt.
        </p>

        ${statusBannerHtml}

        <form id="admin-security-form" onsubmit="handleUpdateCredentialsSubmit(event)" class="form-stack">
          <div class="form-field">
            <label for="sec-curr-pass" class="form-label">Current Password <span class="required-mark">*</span></label>
            <div class="password-input-wrap">
              <input type="password" id="sec-curr-pass" class="form-input" autocomplete="current-password" required>
              <button type="button" class="password-toggle-btn" aria-label="Show password" aria-pressed="false" onclick="togglePasswordVisibility('sec-curr-pass', this)">
                <i data-lucide="eye" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-field">
              <label for="sec-new-user" class="form-label">New Username <span class="required-mark">*</span></label>
              <input type="text" id="sec-new-user" class="form-input" autocomplete="username" autocapitalize="none" required minlength="3" value="${escapeHtml(state.currentAdminUsername)}">
            </div>
            <div class="form-field">
              <label for="sec-new-pass" class="form-label">New Password (min 8 chars) <span class="required-mark">*</span></label>
              <div class="password-input-wrap">
                <input type="password" id="sec-new-pass" class="form-input" autocomplete="new-password" required minlength="8">
                <button type="button" class="password-toggle-btn" aria-label="Show password" aria-pressed="false" onclick="togglePasswordVisibility('sec-new-pass', this)">
                  <i data-lucide="eye" aria-hidden="true"></i>
                </button>
              </div>
            </div>
          </div>

          <div class="form-field">
            <label for="sec-confirm-pass" class="form-label">Confirm New Password <span class="required-mark">*</span></label>
            <div class="password-input-wrap">
              <input type="password" id="sec-confirm-pass" class="form-input" autocomplete="new-password" required minlength="8">
              <button type="button" class="password-toggle-btn" aria-label="Show password" aria-pressed="false" onclick="togglePasswordVisibility('sec-confirm-pass', this)">
                <i data-lucide="eye" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <div>
            <button type="submit" id="save-sec-btn" class="btn btn-primary">Update Credentials</button>
          </div>
        </form>

        ${envSyncBoxHtml}
      </div>
    `;
  }

  const navItems = [
    { id: 'bookings', label: 'Bookings', shortLabel: 'Bookings', icon: 'calendar', count: totalBookings, alert: pendingCount > 0 },
    { id: 'reviews', label: 'Reviews', shortLabel: 'Reviews', icon: 'message-square', count: totalReviews, alert: false },
    { id: 'invite', label: 'Review Invites', shortLabel: 'Invites', icon: 'link', count: null, alert: false },
    { id: 'security', label: 'Account Security', shortLabel: 'Security', icon: 'shield-check', count: null, alert: false }
  ];

  const sidebarNavHtml = navItems.map((item) => {
    const active = state.adminTab === item.id;
    return `
      <button
        type="button"
        role="tab"
        aria-selected="${active}"
        class="admin-nav-item ${active ? 'active' : ''}"
        onclick="switchAdminTab('${item.id}')"
      >
        <span class="admin-nav-item-left">
          <i data-lucide="${item.icon}" aria-hidden="true"></i>
          <span>${escapeHtml(item.label)}</span>
        </span>
        ${item.count !== null ? `<span class="admin-nav-badge ${item.alert ? 'admin-nav-badge-warn' : ''}">${item.count}</span>` : ''}
      </button>
    `;
  }).join('');

  const bottomNavHtml = navItems.map((item) => {
    const active = state.adminTab === item.id;
    return `
      <button
        type="button"
        class="admin-bottom-tab ${active ? 'active' : ''}"
        aria-current="${active ? 'page' : 'false'}"
        onclick="switchAdminTab('${item.id}')"
      >
        <span class="admin-bottom-icon-wrap">
          <i data-lucide="${item.icon}" aria-hidden="true"></i>
          ${item.id === 'bookings' && pendingCount > 0 ? `<span class="admin-bottom-dot" aria-label="${pendingCount} pending">${pendingCount}</span>` : ''}
        </span>
        <span>${escapeHtml(item.shortLabel)}</span>
      </button>
    `;
  }).join('');

  container.innerHTML = `
    <div class="admin-layout">
      <div class="admin-sidebar-backdrop ${state.adminSidebarOpen ? 'open' : ''}" onclick="setAdminSidebarOpen(false)" aria-hidden="true"></div>

      <aside class="admin-sidebar ${state.adminSidebarOpen ? 'open' : ''}" id="admin-sidebar-id" aria-label="Owner Portal Sidebar">
        <div class="admin-sidebar-top">
          <div class="admin-sidebar-brand-row">
            <a href="/admin/" class="logo" aria-label="Diesel Drive Owner Portal">
              DIESEL<span class="logo-accent">DRIVE</span>
            </a>
            <button type="button" class="admin-sidebar-close" aria-label="Close navigation menu" onclick="setAdminSidebarOpen(false)">
              <i data-lucide="x" aria-hidden="true"></i>
            </button>
          </div>
          <div class="admin-user-chip">
            <span class="admin-user-avatar" aria-hidden="true">${escapeHtml(getInitials(state.currentAdminUsername))}</span>
            <div class="admin-user-meta">
              <span class="admin-user-name">${escapeHtml(state.currentAdminUsername)}</span>
              <span class="admin-user-role">Owner Portal</span>
            </div>
          </div>
        </div>

        <nav class="admin-sidebar-nav" role="tablist" aria-label="Owner Portal Sections">
          ${sidebarNavHtml}
        </nav>

        <div class="admin-sidebar-footer">
          <a href="/" target="_blank" rel="noopener noreferrer" class="admin-footer-action">
            <i data-lucide="external-link" aria-hidden="true"></i>
            <span>View Website</span>
          </a>
          <button type="button" class="admin-footer-action admin-footer-signout" onclick="handleAdminLogout()">
            <i data-lucide="log-out" aria-hidden="true"></i>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div class="admin-main-col">
        <header class="admin-mobile-topbar">
          <button
            type="button"
            class="admin-menu-toggle"
            aria-label="Open navigation menu"
            aria-expanded="${state.adminSidebarOpen ? 'true' : 'false'}"
            aria-controls="admin-sidebar-id"
            onclick="setAdminSidebarOpen(true)"
          >
            <i data-lucide="menu" aria-hidden="true"></i>
          </button>
          <div class="admin-mobile-brand">
            <span class="admin-mobile-title">${escapeHtml(sectionMeta.title)}</span>
            <span class="admin-mobile-sub">Diesel Drive Owner Portal</span>
          </div>
          <button type="button" class="admin-menu-toggle" aria-label="Refresh dashboard" onclick="refreshAdminPortal()">
            <i data-lucide="refresh-cw" aria-hidden="true"></i>
          </button>
        </header>

        <div class="admin-workspace">
          <div class="admin-workspace-head">
            <div>
              <h1 class="admin-workspace-title">${escapeHtml(sectionMeta.title)}</h1>
              <p class="admin-workspace-sub">${escapeHtml(sectionMeta.subtitle)}</p>
            </div>
            <div class="admin-workspace-actions">
              <button type="button" class="btn btn-secondary btn-sm" onclick="refreshAdminPortal()">
                <i data-lucide="refresh-cw" aria-hidden="true"></i>
                <span>Refresh</span>
              </button>
            </div>
          </div>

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
              <span class="kpi-label">Reviews (${totalReviews})</span>
              <span class="kpi-value">${escapeHtml(avgRating)}</span>
            </div>
          </div>

          <div id="admin-tab-panel">${tabHtml}</div>
        </div>
      </div>

      <nav class="admin-bottom-nav" aria-label="Quick Mobile Navigation">
        ${bottomNavHtml}
      </nav>
    </div>
  `;
  refreshIcons();
}

window.setAdminSidebarOpen = function(isOpen) {
  state.adminSidebarOpen = Boolean(isOpen);
  const sidebar = document.getElementById('admin-sidebar-id');
  const backdrop = document.querySelector('.admin-sidebar-backdrop');
  if (sidebar) sidebar.classList.toggle('open', state.adminSidebarOpen);
  if (backdrop) backdrop.classList.toggle('open', state.adminSidebarOpen);
  document.body.style.overflow = state.adminSidebarOpen ? 'hidden' : '';
};

window.refreshAdminPortal = async function() {
  const ok = await fetchAdminData();
  if (ok) {
    renderAdminDashboard(document.getElementById('app-content'));
    showToast('Refreshed', 'Latest workshop bookings and reviews loaded.', 'success');
  }
};

window.handleAdminSearch = function(val) {
  state.adminSearchQuery = val;
  renderAdminDashboard(document.getElementById('app-content'));
  const input = document.querySelector('.admin-search-input');
  if (input) {
    input.focus();
    input.setSelectionRange(val.length, val.length);
  }
};

window.handleAdminFilter = function(status) {
  state.adminStatusFilter = status;
  renderAdminDashboard(document.getElementById('app-content'));
};

window.switchAdminTab = function(tab) {
  state.adminTab = tab;
  state.adminSidebarOpen = false;
  document.body.style.overflow = '';
  renderAdminDashboard(document.getElementById('app-content'));
  window.scrollTo({ top: 0, behavior: 'auto' });
};

window.handleAdminLogout = function() {
  sessionStorage.removeItem('adminToken');
  document.body.style.overflow = '';
  window.location.href = '/';
};

window.updateBookingStatus = async function(id, status) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/bookings/${id}`, {
      method: 'PATCH',
      headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status })
    });
    if (res.status === 401) return handleAdminUnauthorized();
    if (res.ok) {
      showToast('Status Updated', `Booking #${id} marked as ${status}.`, 'success');
      await fetchAdminData();
      renderAdminDashboard(document.getElementById('app-content'));
    } else {
      showToast('Update Failed', 'Could not update booking status.', 'error');
    }
  } catch (err) {
    console.error('Update status error:', err);
    showToast('Connection Error', 'Could not reach the server.', 'error');
  }
};

window.deleteBooking = async function(id, customerName) {
  if (!window.confirm(`Permanently delete Booking #${id} for ${customerName || 'this customer'}?`)) return;
  try {
    const res = await fetch(`${API_BASE_URL}/api/bookings/${id}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders()
    });
    if (res.status === 401) return handleAdminUnauthorized();
    if (res.ok) {
      showToast('Booking Deleted', `Booking #${id} has been removed.`, 'success');
      await fetchAdminData();
      renderAdminDashboard(document.getElementById('app-content'));
    } else {
      showToast('Delete Failed', 'Could not delete this booking.', 'error');
    }
  } catch (err) {
    console.error('Delete booking error:', err);
    showToast('Connection Error', 'Could not reach the server.', 'error');
  }
};

window.deleteReview = async function(id, name) {
  if (!window.confirm(`Permanently remove this review by ${name || 'this customer'}?`)) return;
  try {
    const res = await fetch(`${API_BASE_URL}/api/reviews/${id}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders()
    });
    if (res.status === 401) return handleAdminUnauthorized();
    if (res.ok) {
      showToast('Review Deleted', 'The customer review has been removed.', 'success');
      await fetchAdminData();
      renderAdminDashboard(document.getElementById('app-content'));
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
      headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ name, vehicle })
    });
    if (res.status === 401) return handleAdminUnauthorized();
    if (res.ok) {
      const data = await res.json();
      state.generatedInviteUrl = `${window.location.origin}/submit-review/?token=${data.token}`;
      showToast('Invite Link Ready', 'One-time review link generated.', 'success');
      renderAdminDashboard(document.getElementById('app-content'));
    } else {
      showToast('Error', 'Could not generate invite link.', 'error');
    }
  } catch (err) {
    console.error('Invite error:', err);
    showToast('Connection Error', 'Could not reach the server.', 'error');
  }
};

window.copyTextValue = function(elementId, successMsg) {
  const el = document.getElementById(elementId);
  if (!el) return;
  navigator.clipboard.writeText(el.textContent).then(() => {
    showToast('Copied', successMsg || 'Copied to clipboard.', 'success');
  }).catch(() => {
    showToast('Copy Failed', 'Please select and copy the text manually.', 'error');
  });
};

window.handleUpdateCredentialsSubmit = async function(event) {
  event.preventDefault();
  const currentPassword = document.getElementById('sec-curr-pass').value;
  const newUsername = document.getElementById('sec-new-user').value.trim();
  const newPassword = document.getElementById('sec-new-pass').value;
  const confirmPassword = document.getElementById('sec-confirm-pass').value;

  if (newPassword.length < 8) {
    showToast('Password Too Short', 'New password must be at least 8 characters long.', 'error');
    return;
  }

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
      headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ currentPassword, newUsername, newPassword })
    });
    if (res.status === 401) return handleAdminUnauthorized();
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      if (data.token) sessionStorage.setItem('adminToken', data.token);
      state.currentAdminUsername = data.username || newUsername;
      state.lastEnvSync = data.envSync || null;
      showToast('Credentials Updated', 'Owner Portal login details have been updated securely.', 'success');
      renderAdminDashboard(document.getElementById('app-content'));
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
        <button type="button" class="star-btn ${active ? 'active' : ''}" aria-label="Rate ${s} out of 5 stars" aria-pressed="${active ? 'true' : 'false'}" onclick="selectRatingStar(${s})">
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
          <div class="review-star-selector" role="group" aria-label="Select star rating">${starsButtons}</div>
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
          <textarea id="rev-client-quote" class="form-input" rows="4" placeholder="Share how your repair went..." required></textarea>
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
        <span class="eyebrow">CUSTOMER FEEDBACK</span>
        <h1 class="page-title">Submit Service Review</h1>
        <p class="page-header-subtitle">Thank you for choosing Diesel Drive in Ōtāhuhu.</p>
      </div>
    </section>
    <section class="section section-secondary">
      <div class="container-compact">
        <div class="card">${bodyHtml}</div>
      </div>
    </section>
  `;
  refreshIcons();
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
    renderSubmitReview(document.getElementById('app-content'));
  };
  reader.readAsDataURL(file);
};

window.removeReviewAvatar = function() {
  state.reviewAvatarBase64 = '';
  renderSubmitReview(document.getElementById('app-content'));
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
      showToast('Review Submitted', 'Thank you for sharing your feedback.', 'success');
      state.reviewInviteStatus = 'used';
      renderSubmitReview(document.getElementById('app-content'));
    } else {
      const errData = await res.json().catch(() => ({}));
      if (errorBox) errorBox.textContent = errData.error || "We couldn't submit your review right now.";
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Submit Review';
      }
    }
  } catch (err) {
    console.error('Review submission error:', err);
    if (errorBox) errorBox.textContent = "We couldn't submit your review right now. Please try again.";
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Submit Review';
    }
  }
};

function initUtilityRoute() {
  const route = document.body.getAttribute('data-utility-route');
  const container = document.getElementById('app-content');
  if (!route || !container) return;

  if (route === '/admin-login') {
    renderAdminLogin(container);
  } else if (route === '/admin') {
    if (!getAdminToken()) {
      window.location.replace('/admin-login/');
      return;
    }
    fetchAdminData().then((ok) => {
      if (ok) renderAdminDashboard(container);
    });
  } else if (route === '/submit-review') {
    validateReviewToken().then(() => renderSubmitReview(container));
  }
}

// 6. Boot
document.addEventListener('DOMContentLoaded', () => {
  initGlobalChrome();
  initBookingPage();
  initContactPage();
  initUtilityRoute();
  refreshIcons();
});
