/* ==========================================================================
   DIESEL DRIVE — STATIC SEO SITE GENERATOR (v4.0)
   Generates all 31 canonical static HTML pages (real HTTP 200), legacy
   redirects, noindex utility shells, 404.html, sitemap.xml, and robots.txt
   from content/pages.json.
   ========================================================================== */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const PAGES_JSON = path.join(ROOT_DIR, 'content', 'pages.json');
const SITE_ORIGIN = 'https://www.dieseldrive.co.nz';
const ASSET_VER = '4.1';
const LASTMOD = '2026-11-25';

const BUSINESS = {
  name: 'Diesel Drive',
  street: '31c Atkinson Avenue',
  suburb: 'Ōtāhuhu',
  city: 'Auckland',
  postcode: '1062',
  country: 'NZ',
  fullAddress: '31c Atkinson Avenue, Ōtāhuhu, Auckland 1062',
  phoneDisplay: '021 0258 3793',
  phoneHref: '+642102583793',
  email: 'z.ali0067@gmail.com',
  hoursDisplay: 'Mon–Fri 8:00 AM – 5:00 PM · Sat: By Appointment',
  hoursLong: 'Monday to Friday, 8:00 AM to 5:00 PM. Saturdays by appointment.',
  lat: -36.9447,
  lng: 174.8444,
  mapsEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2836.7570417726487!2d174.84221131557088!3d-36.94470007967965!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6d0d4eccb87ca7bb%3A0xe54e3895e69e0618!2s31c%20Atkinson%20Avenue%2C%20%C5%8Ct%C4%81huhu%2C%20Auckland%201062!5e0!3m2!1sen!2snz!4v1655000000000!5m2!1sen!2snz',
  mapsDirUrl: 'https://www.google.com/maps/search/?api=1&query=31c+Atkinson+Avenue+Otahuhu+Auckland+1062',
  ogImage: `${SITE_ORIGIN}/images/hero-hilux-workshop.png`
};

const FAVICON_DATA_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%2318181B'/%3E%3Cpath d='M18 16h15c10 0 17 6.8 17 16s-7 16-17 16H18V16zm9 8v16h6c5 0 8-3.1 8-8s-3-8-8-8h-6z' fill='%23FF6B00'/%3E%3C/svg%3E";

const NAV_ITEMS = [
  { href: '/4x4-repairs/', label: '4x4 Repairs' },
  { href: '/engine-repairs/', label: 'Engine Repairs' },
  { href: '/guides/', label: 'Guides' },
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact' }
];

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeUrl(rawUrl, pageSlug) {
  let url = rawUrl.trim();
  if (url.startsWith(SITE_ORIGIN)) {
    url = url.slice(SITE_ORIGIN.length) || '/';
  }
  // Normalize ?service=Repair to ?service=4x4 on 4x4 pages or ?service=Engine on engine/guide pages
  if (url === '/booking/?service=Repair') {
    if (pageSlug && pageSlug.startsWith('/4x4-repairs/')) {
      url = '/booking/?service=4x4';
    } else {
      url = '/booking/?service=Engine';
    }
  }
  return url;
}

function stripMd(md) {
  return String(md || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function renderInlineMd(md, pageSlug) {
  if (!md) return '';
  let text = String(md);
  // Tokenize links first so we never double-escape or break URLs
  const tokens = [];
  const placeholder = (html) => {
    const id = `\uE000${tokens.length}\uE001`;
    tokens.push(html);
    return id;
  };

  // Match markdown links: [label](url) possibly followed immediately by **:**
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)(\*\*:\*\*)?/g, (_, rawLabel, rawUrl, trailingColon) => {
    const href = normalizeUrl(rawUrl, pageSlug);
    const isExternal = /^https?:\/\//i.test(href);
    const isBold = /^\*\*[\s\S]+\*\*$/.test(rawLabel.trim());
    const cleanLabel = rawLabel.replace(/^\*\*|\*\*$/g, '');
    const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    const inner = isBold ? `<strong>${escapeHtml(cleanLabel)}</strong>` : escapeHtml(cleanLabel);
    const colonHtml = trailingColon ? '<strong>:</strong>' : '';
    return placeholder(`<a href="${escapeHtml(href)}"${attrs}>${inner}</a>${colonHtml}`);
  });

  // Escape remaining text safely
  text = escapeHtml(text);

  // Convert **bold** and *italic*
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Restore placeholders
  text = text.replace(/\uE000(\d+)\uE001/g, (_, idx) => tokens[Number(idx)]);
  return text;
}

// ==========================================================================
// JSON-LD STRUCTURED DATA BUILDERS
// ==========================================================================

function buildAutoRepairEntity(includeOffers) {
  const entity = {
    '@type': 'AutoRepair',
    '@id': `${SITE_ORIGIN}/#autorepair`,
    name: BUSINESS.name,
    url: `${SITE_ORIGIN}/`,
    image: BUSINESS.ogImage,
    telephone: BUSINESS.phoneHref,
    email: BUSINESS.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: BUSINESS.street,
      addressLocality: BUSINESS.suburb,
      addressRegion: BUSINESS.city,
      postalCode: BUSINESS.postcode,
      addressCountry: BUSINESS.country
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: BUSINESS.lat,
      longitude: BUSINESS.lng
    },
    areaServed: [
      { '@type': 'City', name: 'Auckland' },
      { '@type': 'Place', name: 'South Auckland' },
      { '@type': 'Place', name: 'Ōtāhuhu' }
    ],
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '08:00',
        closes: '17:00'
      }
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: BUSINESS.phoneHref,
      contactType: 'customer service',
      email: BUSINESS.email,
      areaServed: 'NZ',
      availableLanguage: 'en-NZ'
    }
  };

  if (includeOffers) {
    entity.makesOffer = [
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: '4x4 Repairs',
          serviceType: '4x4 repairs',
          url: `${SITE_ORIGIN}/4x4-repairs/`,
          description: 'Differential repairs, clutch replacement, suspension repairs, hubs, bearings, driveshafts and 4WD engine faults for utes and 4WDs in Auckland.'
        }
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Engine Repairs',
          serviceType: 'Engine repair',
          url: `${SITE_ORIGIN}/engine-repairs/`,
          description: 'Engine diagnostics, diesel and petrol engine repairs, overheating and cooling repairs, and complete engine rebuilds in Auckland.'
        }
      }
    ];
  }

  return entity;
}

function getServiceTypeForPage(page) {
  if (page.slug === '/4x4-repairs/') return '4x4 repairs';
  if (page.slug === '/engine-repairs/') return 'Engine repair';
  return page.name.replace(/ \(main service page\)$/, '');
}

function buildJsonLd(page) {
  const graph = [];
  const spec = page.schemaSpec || '';

  const needsAutoRepair =
    spec.includes('AutoRepair') ||
    spec.includes('Service') ||
    spec.includes('Article');

  if (needsAutoRepair) {
    graph.push(buildAutoRepairEntity(page.slug === '/'));
  }

  if (spec.includes('WebSite')) {
    graph.push({
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      url: `${SITE_ORIGIN}/`,
      name: BUSINESS.name,
      inLanguage: 'en-NZ',
      publisher: { '@id': `${SITE_ORIGIN}/#autorepair` }
    });
  }

  // Page node (WebPage / AboutPage / ContactPage / CollectionPage)
  let pageType = null;
  if (spec.includes('AboutPage')) pageType = 'AboutPage';
  else if (spec.includes('ContactPage')) pageType = 'ContactPage';
  else if (spec.includes('CollectionPage')) pageType = 'CollectionPage';
  else if (spec.includes('WebPage')) pageType = 'WebPage';

  if (pageType) {
    const pageNode = {
      '@type': pageType,
      '@id': `${page.canonicalUrl}#webpage`,
      url: page.canonicalUrl,
      name: page.seoTitle,
      description: page.metaDescription,
      inLanguage: 'en-NZ',
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` }
    };
    if (pageType === 'AboutPage' || pageType === 'ContactPage' || page.slug === '/' || page.slug === '/mechanic-otahuhu/') {
      pageNode.about = { '@id': `${SITE_ORIGIN}/#autorepair` };
    }
    if (pageType === 'CollectionPage') {
      pageNode.hasPart = [
        '/guides/diesel-engine-losing-power/',
        '/guides/diesel-exhaust-smoke/',
        '/guides/diesel-hard-to-start/',
        '/guides/dpf-warning-light/',
        '/guides/signs-of-turbo-failure/',
        '/guides/petrol-engine-misfire/',
        '/guides/what-car-diagnostics-tell-you/',
        '/guides/engine-overheating/',
        '/guides/engine-rebuild-vs-replacement/',
        '/guides/suspension-noises/',
        '/guides/4wd-servicing-and-maintenance/'
      ].map((u) => ({ '@type': 'Article', url: `${SITE_ORIGIN}${u}` }));
    }
    graph.push(pageNode);
  }

  if (spec.includes('Service')) {
    graph.push({
      '@type': 'Service',
      '@id': `${page.canonicalUrl}#service`,
      name: page.h1,
      serviceType: getServiceTypeForPage(page),
      description: page.metaDescription,
      url: page.canonicalUrl,
      provider: { '@id': `${SITE_ORIGIN}/#autorepair` },
      areaServed: [
        { '@type': 'City', name: 'Auckland' },
        { '@type': 'Place', name: 'South Auckland' },
        { '@type': 'Place', name: 'Ōtāhuhu' }
      ]
    });
  }

  if (spec.includes('Article')) {
    graph.push({
      '@type': 'Article',
      '@id': `${page.canonicalUrl}#article`,
      headline: page.h1,
      description: page.metaDescription,
      inLanguage: 'en-NZ',
      datePublished: '2026-11-23',
      dateModified: LASTMOD,
      author: { '@id': `${SITE_ORIGIN}/#autorepair` },
      publisher: { '@id': `${SITE_ORIGIN}/#autorepair` },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': page.canonicalUrl
      }
    });
  }

  if (page.breadcrumbs && page.breadcrumbs.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${page.canonicalUrl}#breadcrumb`,
      itemListElement: page.breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.name,
        item: `${SITE_ORIGIN}${crumb.url}`
      }))
    });
  }

  if (spec.includes('FAQPage') && page.faqs && page.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${page.canonicalUrl}#faq`,
      mainEntity: page.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: stripMd(faq.answerMd)
        }
      }))
    });
  }

  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

// ==========================================================================
// SHARED CHROME (HEAD, TOP BAR, HEADER, FOOTER)
// ==========================================================================

function renderHead({ title, description, canonicalUrl, ogType = 'website', jsonLd = '', robots = 'index, follow' }) {
  const canonicalTag = canonicalUrl
    ? `  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">\n`
    : '';
  const ogTags = canonicalUrl
    ? `  <meta property="og:site_name" content="Diesel Drive">
  <meta property="og:locale" content="en_NZ">
  <meta property="og:type" content="${escapeHtml(ogType)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(BUSINESS.ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(BUSINESS.ogImage)}">\n`
    : '';
  const schemaTag = jsonLd
    ? `  <script type="application/ld+json">\n${jsonLd}\n  </script>\n`
    : '';

  return `<!DOCTYPE html>
<html lang="en-NZ">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="${escapeHtml(robots)}">
${canonicalTag}${ogTags}  <link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Montserrat:wght@700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/style.css?v=${ASSET_VER}">
  <script src="https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js" defer></script>
${schemaTag}</head>`;
}

function renderHeader(activeNavSection) {
  const desktopLinks = NAV_ITEMS.map((item) => {
    const isActive = activeNavSection === item.href;
    return `        <a href="${item.href}" class="nav-link${isActive ? ' active' : ''}"${isActive ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`;
  }).join('\n');

  const mobileLinks = NAV_ITEMS.map((item) => {
    const isActive = activeNavSection === item.href;
    return `        <a href="${item.href}" class="mobile-nav-link${isActive ? ' active' : ''}"${isActive ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`;
  }).join('\n');

  return `  <a href="#main-content" class="skip-link">Skip to main content</a>

  <div class="top-bar" id="top-bar-id">
    <div class="container top-bar-flex">
      <div class="top-bar-info">
        <span class="info-item info-address-full">
          <i data-lucide="map-pin" aria-hidden="true"></i>
          <span>${escapeHtml(BUSINESS.street)}, ${escapeHtml(BUSINESS.suburb)}, ${escapeHtml(BUSINESS.city)} ${escapeHtml(BUSINESS.postcode)}</span>
        </span>
        <span class="info-item info-address-short">
          <i data-lucide="map-pin" aria-hidden="true"></i>
          <span>${escapeHtml(BUSINESS.suburb)}, ${escapeHtml(BUSINESS.city)}</span>
        </span>
        <span class="info-item info-hours">
          <i data-lucide="clock" aria-hidden="true"></i>
          <span>${escapeHtml(BUSINESS.hoursDisplay)}</span>
        </span>
      </div>
      <div class="top-bar-contact">
        <a href="tel:${BUSINESS.phoneHref}" class="top-phone-link">
          <i data-lucide="phone" aria-hidden="true"></i>
          <span>${escapeHtml(BUSINESS.phoneDisplay)}</span>
        </a>
      </div>
    </div>
  </div>

  <header class="main-header" id="main-header-id">
    <div class="container header-flex">
      <a href="/" class="logo" id="logo-id" aria-label="Diesel Drive Home">
        DIESEL<span class="logo-accent">DRIVE</span>
      </a>

      <nav class="desktop-nav" id="desktop-nav-id" aria-label="Main navigation">
${desktopLinks}
        <a href="/booking/" class="btn btn-primary" id="nav-booking-id">Book Now</a>
      </nav>

      <button
        type="button"
        class="mobile-menu-btn"
        id="mobile-menu-btn-id"
        aria-label="Toggle navigation menu"
        aria-expanded="false"
        aria-controls="mobile-nav-id"
      >
        <i data-lucide="menu" id="menu-icon-id" aria-hidden="true"></i>
      </button>
    </div>

    <nav class="mobile-nav" id="mobile-nav-id" aria-label="Mobile navigation">
      <div class="container mobile-nav-inner">
${mobileLinks}
        <div class="mobile-nav-actions">
          <a href="/booking/" class="btn btn-primary btn-block" id="mob-nav-booking-id">Book Now</a>
          <a href="tel:${BUSINESS.phoneHref}" class="btn btn-secondary btn-block">
            <i data-lucide="phone" aria-hidden="true"></i>
            <span>Call ${escapeHtml(BUSINESS.phoneDisplay)}</span>
          </a>
        </div>
      </div>
    </nav>
  </header>`;
}

function renderFooter() {
  return `  <footer class="main-footer" id="main-footer-id">
    <div class="container footer-grid footer-grid-4">
      <div class="footer-col">
        <a href="/" class="logo footer-logo" aria-label="Diesel Drive Home">
          DIESEL<span class="logo-accent">DRIVE</span>
        </a>
        <p class="footer-desc">
          4x4 repairs and engine repairs in Ōtāhuhu, South Auckland. Diffs, clutches, suspension, engine diagnostics, diesel and petrol repairs, and engine rebuilds.
        </p>
      </div>

      <div class="footer-col">
        <p class="footer-heading">Services</p>
        <ul class="footer-list">
          <li><a href="/4x4-repairs/">4x4 Repairs</a></li>
          <li><a href="/4x4-repairs/differential-repairs/">4x4 Diff Repairs</a></li>
          <li><a href="/4x4-repairs/clutch-replacement/">4x4 Clutch Replacement</a></li>
          <li><a href="/4x4-repairs/suspension-repairs/">4x4 Suspension Repairs</a></li>
          <li><a href="/engine-repairs/">Engine Repairs</a></li>
          <li><a href="/engine-repairs/engine-rebuilds/">Engine Rebuilds</a></li>
          <li><a href="/engine-repairs/diesel-engine-repairs/">Diesel Engine Repairs</a></li>
          <li><a href="/engine-repairs/petrol-engine-repairs/">Petrol Engine Repairs</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <p class="footer-heading">Workshop</p>
        <ul class="footer-list">
          <li><a href="/mechanic-otahuhu/">Ōtāhuhu Workshop</a></li>
          <li><a href="/guides/">4WD &amp; Engine Guides</a></li>
          <li><a href="/about/">About Us</a></li>
          <li><a href="/contact/">Contact &amp; Directions</a></li>
          <li><a href="/booking/">Book Online</a></li>
          <li><a href="/admin-login/" class="footer-portal-link" rel="nofollow">Owner Portal</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <p class="footer-heading">Contact Details</p>
        <ul class="footer-contact-list">
          <li>
            <i data-lucide="map-pin" aria-hidden="true"></i>
            <span>${escapeHtml(BUSINESS.fullAddress)}</span>
          </li>
          <li>
            <i data-lucide="phone" aria-hidden="true"></i>
            <a href="tel:${BUSINESS.phoneHref}">${escapeHtml(BUSINESS.phoneDisplay)}</a>
          </li>
          <li>
            <i data-lucide="mail" aria-hidden="true"></i>
            <a href="mailto:${BUSINESS.email}">${escapeHtml(BUSINESS.email)}</a>
          </li>
          <li>
            <i data-lucide="clock" aria-hidden="true"></i>
            <span>${escapeHtml(BUSINESS.hoursDisplay)}</span>
          </li>
        </ul>
      </div>
    </div>

    <div class="footer-bottom">
      <div class="container">
        <p class="copyright-text">&copy; <span id="copyright-year">2026</span> Diesel Drive, Ōtāhuhu, Auckland. All rights reserved.</p>
      </div>
    </div>
  </footer>

  <div class="toast-container" id="toast-container-id" aria-live="polite" aria-atomic="true"></div>
  <script src="/app.js?v=${ASSET_VER}" defer></script>
</body>
</html>`;
}

// ==========================================================================
// WIDGETS (GOOGLE MAP, CONTACT FORM, BOOKING FORM)
// ==========================================================================

function renderGoogleMapWidget() {
  return `<div class="map-frame-box">
  <iframe
    title="Map showing Diesel Drive in Ōtāhuhu, Auckland"
    src="${BUSINESS.mapsEmbedUrl}"
    loading="lazy"
    referrerpolicy="no-referrer-when-downgrade"
    allowfullscreen
  ></iframe>
</div>`;
}

function renderContactFormWidget() {
  return `<div class="card">
  <div id="contact-error-region" class="form-error-banner" role="alert" aria-live="polite"></div>
  <form id="direct-contact-form" class="form-stack" novalidate>
    <div class="form-grid-2">
      <div class="form-field">
        <label for="contact-name" class="form-label">Full Name <span class="required-mark">*</span></label>
        <input type="text" id="contact-name" name="name" class="form-input" autocomplete="name" required>
      </div>
      <div class="form-field">
        <label for="contact-phone" class="form-label">Phone Number <span class="required-mark">*</span></label>
        <input type="tel" id="contact-phone" name="phone" class="form-input" autocomplete="tel" placeholder="e.g. 021 123 4567" required>
      </div>
    </div>
    <div class="form-field">
      <label for="contact-email" class="form-label">Email Address <span class="required-mark">*</span></label>
      <input type="email" id="contact-email" name="email" class="form-input" autocomplete="email" placeholder="e.g. name@example.com" required>
    </div>
    <div class="form-field">
      <label for="contact-message" class="form-label">Message <span class="required-mark">*</span></label>
      <textarea id="contact-message" name="message" class="form-input" rows="4" placeholder="Tell us your vehicle make, model, year, engine, and what it's doing..." required></textarea>
    </div>
    <div>
      <button type="submit" class="btn btn-primary">Send Message on WhatsApp</button>
    </div>
    <p class="form-helper">Opens WhatsApp with your message pre-filled so the workshop can reply directly.</p>
  </form>
</div>`;
}

function renderBookingFormWidget() {
  const presets = [
    { key: 'hilux', label: 'Toyota Hilux', make: 'Toyota', model: 'Hilux' },
    { key: 'landcruiser', label: 'Toyota Land Cruiser', make: 'Toyota', model: 'Land Cruiser' },
    { key: 'prado', label: 'Toyota Prado', make: 'Toyota', model: 'Prado' },
    { key: 'ranger', label: 'Ford Ranger', make: 'Ford', model: 'Ranger' },
    { key: 'pajero', label: 'Mitsubishi Pajero', make: 'Mitsubishi', model: 'Pajero' },
    { key: 'patrol', label: 'Nissan Patrol', make: 'Nissan', model: 'Patrol' },
    { key: 'other', label: 'Other Vehicle', make: '', model: '' }
  ];

  const presetBtns = presets
    .map(
      (p) =>
        `<button type="button" class="preset-chip" data-preset-key="${p.key}" data-make="${escapeHtml(p.make)}" data-model="${escapeHtml(p.model)}" aria-pressed="false">${escapeHtml(p.label)}</button>`
    )
    .join('\n          ');

  return `<div id="booking-card-mount" class="card">
  <div id="booking-error-region" class="form-error-banner" role="alert" aria-live="polite"></div>

  <form id="booking-form" novalidate>
    <div class="form-section-group">
      <h3 class="form-section-title">1. Vehicle Details</h3>
      <div class="preset-row" role="group" aria-label="Quick select vehicle">
          ${presetBtns}
      </div>
      <div class="form-grid-3">
        <div class="form-field">
          <label for="vehicle-make" class="form-label">Make</label>
          <input type="text" id="vehicle-make" name="vehicleMake" class="form-input" placeholder="e.g. Toyota">
        </div>
        <div class="form-field">
          <label for="vehicle-model" class="form-label">Model</label>
          <input type="text" id="vehicle-model" name="vehicleModel" class="form-input" placeholder="e.g. Hilux">
        </div>
        <div class="form-field">
          <label for="vehicle-year" class="form-label">Year</label>
          <input type="number" id="vehicle-year" name="vehicleYear" class="form-input" placeholder="e.g. 2019" min="1980" max="2027">
        </div>
      </div>
    </div>

    <div class="form-section-group">
      <h3 class="form-section-title">2. Service &amp; Preferred Time</h3>
      <div class="form-field">
        <label for="service-type" class="form-label">Service Needed</label>
        <select id="service-type" name="serviceType" class="form-input">
          <option value="">Select a service</option>
          <option value="4x4 repair">4x4 repair</option>
          <option value="Engine repair">Engine repair</option>
          <option value="Engine rebuild">Engine rebuild</option>
          <option value="Other">Other</option>
        </select>
      </div>
      <div class="form-grid-2">
        <div class="form-field">
          <label for="preferred-date" class="form-label">Preferred Date</label>
          <input type="date" id="preferred-date" name="preferredDate" class="form-input">
        </div>
        <div class="form-field">
          <label for="preferred-time" class="form-label">Preferred Time</label>
          <select id="preferred-time" name="preferredTime" class="form-input">
            <option value="">Choose time window</option>
            <option value="Morning (8:00 AM - 12:00 PM)">Morning (8:00 AM - 12:00 PM)</option>
            <option value="Afternoon (12:00 PM - 5:00 PM)">Afternoon (12:00 PM - 5:00 PM)</option>
            <option value="Flexible">Flexible</option>
          </select>
        </div>
      </div>
      <div class="form-field">
        <label for="additional-notes" class="form-label">Symptoms or Notes (Optional)</label>
        <textarea id="additional-notes" name="additionalNotes" class="form-input" rows="3" placeholder="Tell us about any warning lights, noises, smoke, leaks, overheating, or when the problem started..."></textarea>
      </div>
    </div>

    <div class="form-section-group">
      <h3 class="form-section-title">3. Your Contact Details</h3>
      <div class="form-grid-2">
        <div class="form-field">
          <label for="first-name" class="form-label">First Name <span class="required-mark">*</span></label>
          <input type="text" id="first-name" name="firstName" class="form-input" autocomplete="given-name" required>
        </div>
        <div class="form-field">
          <label for="last-name" class="form-label">Last Name <span class="required-mark">*</span></label>
          <input type="text" id="last-name" name="lastName" class="form-input" autocomplete="family-name" required>
        </div>
        <div class="form-field">
          <label for="phone-number" class="form-label">Phone Number <span class="required-mark">*</span></label>
          <input type="tel" id="phone-number" name="phone" class="form-input" autocomplete="tel" placeholder="e.g. 021 123 4567" required>
        </div>
        <div class="form-field">
          <label for="email-address" class="form-label">Email Address <span class="required-mark">*</span></label>
          <input type="email" id="email-address" name="email" class="form-input" autocomplete="email" placeholder="e.g. name@example.com" required>
        </div>
      </div>
    </div>

    <div class="booking-submit-row">
      <button type="submit" id="submit-booking-btn" class="btn btn-primary">Send Booking Request</button>
      <span class="form-helper">This is a booking request. We'll contact you to confirm a time.</span>
    </div>
  </form>
</div>`;
}

// ==========================================================================
// CONTENT BLOCK RENDERERS
// ==========================================================================

function renderBreadcrumbs(breadcrumbs) {
  if (!breadcrumbs || breadcrumbs.length <= 1) return '';
  const items = breadcrumbs
    .map((crumb, idx) => {
      const isLast = idx === breadcrumbs.length - 1;
      const sep = idx > 0 ? '<span class="breadcrumbs-sep" aria-hidden="true">/</span>' : '';
      if (isLast) {
        return `<li>${sep}<span aria-current="page">${escapeHtml(crumb.name)}</span></li>`;
      }
      return `<li>${sep}<a href="${crumb.url}">${escapeHtml(crumb.name)}</a></li>`;
    })
    .join('\n          ');
  return `<nav class="breadcrumbs" aria-label="Breadcrumb">
        <ol class="breadcrumbs-list">
          ${items}
        </ol>
      </nav>`;
}

function renderSingleBlock(block, pageSlug) {
  switch (block.type) {
    case 'h3': {
      const idAttr = block.id ? ` id="${escapeHtml(block.id)}"` : '';
      return `<h3${idAttr}>${escapeHtml(block.text)}</h3>`;
    }
    case 'p':
      return `<p>${renderInlineMd(block.text, pageSlug)}</p>`;
    case 'ul':
      return `<ul>\n${block.items.map((it) => `  <li>${renderInlineMd(it, pageSlug)}</li>`).join('\n')}\n</ul>`;
    case 'ol':
      return `<ol class="steps-list">\n${block.items
        .map(
          (it, idx) =>
            `  <li class="step-card"><span class="step-num" aria-hidden="true">${idx + 1}</span><div>${renderInlineMd(it, pageSlug)}</div></li>`
        )
        .join('\n')}\n</ol>`;
    case 'checklist':
      return `<ul class="checklist-box">\n${block.items
        .map((it) => `  <li><i data-lucide="check-square" aria-hidden="true"></i><span>${renderInlineMd(it, pageSlug)}</span></li>`)
        .join('\n')}\n</ul>`;
    case 'table':
      return `<div class="seo-table-wrap">
  <table class="seo-table">
    <thead>
      <tr>${block.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
    </thead>
    <tbody>
${block.rows
  .map((r) => `      <tr>${r.map((c) => `<td>${renderInlineMd(c, pageSlug)}</td>`).join('')}</tr>`)
  .join('\n')}
    </tbody>
  </table>
</div>`;
    case 'widget':
      if (block.widget === 'google-map') return renderGoogleMapWidget();
      if (block.widget === 'contact-form') return renderContactFormWidget();
      if (block.widget === 'booking-form') return renderBookingFormWidget();
      return '';
    default:
      return '';
  }
}

// Check if a section is a clean sequence of (h3 + 1..2 paragraphs) suitable for a 2-column feature card grid
function canRenderAsFeatureCards(blocks) {
  if (!blocks || blocks.length < 4) return false;
  let h3Count = 0;
  for (const b of blocks) {
    if (b.type === 'h3') h3Count++;
    else if (b.type !== 'p') return false;
  }
  return h3Count >= 2 && blocks[0].type === 'h3';
}

function renderFeatureCardsFromBlocks(blocks, pageSlug) {
  const cards = [];
  let cur = null;
  for (const b of blocks) {
    if (b.type === 'h3') {
      if (cur) cards.push(cur);
      cur = { heading: b.text, id: b.id || null, paragraphs: [] };
    } else if (b.type === 'p' && cur) {
      cur.paragraphs.push(b.text);
    }
  }
  if (cur) cards.push(cur);

  return `<div class="feature-cards-grid">
${cards
  .map((c) => {
    const idAttr = c.id ? ` id="${escapeHtml(c.id)}"` : '';
    const pHtml = c.paragraphs.map((p) => `    <p>${renderInlineMd(p, pageSlug)}</p>`).join('\n');
    return `  <article class="feature-card">
    <h3${idAttr}>${escapeHtml(c.heading)}</h3>
${pHtml}
  </article>`;
  })
  .join('\n')}
</div>`;
}

// Special visual renderer for "4WDs we work on" / "4WDs we repair" vehicle lists
function isVehicleListSection(sec) {
  return (
    /^4WDs we (work on|repair)$/i.test(sec.heading) &&
    sec.blocks.length >= 1 &&
    sec.blocks[0].type === 'ul'
  );
}

function renderVehicleListSection(sec, pageSlug) {
  const ul = sec.blocks[0];
  const linkedCards = [];
  const plainNotes = [];

  for (const item of ul.items) {
    const m = item.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (m) {
      const label = m[1];
      const href = normalizeUrl(m[2], pageSlug);
      linkedCards.push({ label, href });
    } else {
      plainNotes.push(item);
    }
  }

  const cardsHtml = `<ul class="vehicle-links-grid">
${linkedCards
  .map(
    (c) =>
      `  <li><a href="${escapeHtml(c.href)}" class="vehicle-link-card"><span>${escapeHtml(c.label)}</span><i data-lucide="arrow-right" aria-hidden="true"></i></a></li>`
  )
  .join('\n')}
</ul>`;

  const otherNote = plainNotes.length
    ? `<p class="vehicle-other-note"><strong>Also serviced:</strong> ${plainNotes.map((n) => renderInlineMd(n, pageSlug)).join(' ')}</p>`
    : '';

  const trailingBlocks = sec.blocks
    .slice(1)
    .map((b) => renderSingleBlock(b, pageSlug))
    .join('\n');

  return `${cardsHtml}\n${otherNote}\n${trailingBlocks}`;
}

function renderSectionBody(sec, pageSlug) {
  if (isVehicleListSection(sec)) {
    return renderVehicleListSection(sec, pageSlug);
  }
  if (canRenderAsFeatureCards(sec.blocks)) {
    return renderFeatureCardsFromBlocks(sec.blocks, pageSlug);
  }
  return sec.blocks.map((b) => renderSingleBlock(b, pageSlug)).join('\n');
}

function isWarningSection(heading) {
  return /^(When to stop|What to do straight away|How urgent is it)/i.test(heading);
}

function renderFaqsSection(faqs, pageSlug, surfaceClass) {
  if (!faqs || faqs.length === 0) return '';
  return `<section class="section ${surfaceClass}">
      <div class="content-wrap">
        <div class="section-header">
          <span class="eyebrow">ANSWERS</span>
          <h2 class="section-title">Frequently asked questions</h2>
        </div>
        <div class="faq-list">
${faqs
  .map(
    (faq) => `          <article class="faq-item">
            <h3 class="faq-question">${escapeHtml(faq.question)}</h3>
            <p class="faq-answer">${renderInlineMd(faq.answerMd, pageSlug)}</p>
          </article>`
  )
  .join('\n')}
        </div>
      </div>
    </section>`;
}

function renderRelatedSection(relatedLinks, surfaceClass) {
  if (!relatedLinks || relatedLinks.length === 0) return '';
  const gridExtra = relatedLinks.length >= 3 ? ' related-grid-3' : '';
  return `<section class="section ${surfaceClass}">
      <div class="content-wrap">
        <div class="section-header">
          <span class="eyebrow">RELATED PAGES</span>
          <h2 class="section-title">Related services and reading</h2>
        </div>
        <div class="related-grid${gridExtra}">
${relatedLinks
  .map(
    (link) => `          <a href="${escapeHtml(link.href)}" class="related-card">
            <span class="related-card-title"><span>${escapeHtml(link.label)}</span><i data-lucide="arrow-right" aria-hidden="true"></i></span>
            <span class="related-card-note">${escapeHtml(link.note)}</span>
          </a>`
  )
  .join('\n')}
        </div>
      </div>
    </section>`;
}

function getBookingHrefForPage(page) {
  if (page.slug.startsWith('/4x4-repairs/')) return '/booking/?service=4x4';
  if (page.slug === '/engine-repairs/engine-rebuilds/') return '/booking/?service=Engine';
  if (page.slug.startsWith('/engine-repairs/')) return '/booking/?service=Engine';
  return '/booking/';
}

function renderCtaBanner(ctaSection, page, surfaceClass) {
  if (!ctaSection) return '';
  const bookingHref = getBookingHrefForPage(page);
  const bodyHtml = ctaSection.blocks
    .map((b) => `<p class="cta-banner-text">${renderInlineMd(b.text, page.slug)}</p>`)
    .join('\n          ');

  return `<section class="section ${surfaceClass}">
      <div class="container">
        <div class="cta-banner">
          <div class="cta-banner-copy">
            <h2>${escapeHtml(ctaSection.heading)}</h2>
            ${bodyHtml}
          </div>
          <div class="btn-group">
            <a href="${bookingHref}" class="btn btn-primary">Book Online</a>
            <a href="tel:${BUSINESS.phoneHref}" class="btn btn-secondary">
              <i data-lucide="phone" aria-hidden="true"></i>
              <span>Call ${escapeHtml(BUSINESS.phoneDisplay)}</span>
            </a>
          </div>
        </div>
      </div>
    </section>`;
}

// ==========================================================================
// PAGE LAYOUT TEMPLATES
// ==========================================================================

function renderHomepageMain(page) {
  const intro1 = page.intro[0] ? renderInlineMd(page.intro[0].text, '/') : '';
  const intro2 = page.intro[1] ? renderInlineMd(page.intro[1].text, '/') : '';

  // Section 0: "What we do" (4x4 repairs + Engine repairs core 2-card showcase)
  const whatWeDo = page.sections[0];
  const restSections = page.sections.slice(1);

  // Extract 2 service cards from whatWeDo
  const serviceCards = [];
  if (whatWeDo) {
    let cur = null;
    for (const b of whatWeDo.blocks) {
      if (b.type === 'h3') {
        if (cur) serviceCards.push(cur);
        cur = { heading: b.text, text: '' };
      } else if (b.type === 'p' && cur) {
        cur.text = b.text;
      }
    }
    if (cur) serviceCards.push(cur);
  }

  const coreCardsHtml = serviceCards
    .map((card, idx) => {
      const icon = idx === 0 ? 'compass' : 'wrench';
      const ctaUrl = idx === 0 ? '/4x4-repairs/' : '/engine-repairs/';
      const ctaText = idx === 0 ? 'See 4x4 repairs' : 'See engine repairs';
      // Strip trailing CTA link from card body so we render it as a crisp inline-action-link button
      const bodyOnly = card.text.replace(/\s*\[\*\*See [^\]]+\*\*\]\([^)]+\)\s*$/, '');
      return `          <article class="service-card">
            <div class="service-card-top">
              <div class="service-icon-badge" aria-hidden="true">
                <i data-lucide="${icon}"></i>
              </div>
              <h3>${escapeHtml(card.heading)}</h3>
              <p>${renderInlineMd(bodyOnly, '/')}</p>
            </div>
            <a href="${ctaUrl}" class="inline-action-link">
              <span>${ctaText}</span>
              <i data-lucide="arrow-right" aria-hidden="true"></i>
            </a>
          </article>`;
    })
    .join('\n');

  let surfaceIdx = 0;
  const nextSurface = () => (surfaceIdx++ % 2 === 0 ? 'section-primary' : 'section-secondary');

  const restHtml = restSections
    .map((sec) => {
      const surface = nextSurface();
      const idAttr = sec.id ? ` id="${escapeHtml(sec.id)}"` : '';
      return `    <section class="section ${surface}">
      <div class="content-wrap">
        <div class="prose">
          <h2${idAttr}>${escapeHtml(sec.heading)}</h2>
          ${renderSectionBody(sec, '/')}
        </div>
      </div>
    </section>`;
    })
    .join('\n\n');

  const faqHtml = renderFaqsSection(page.faqs, '/', nextSurface());
  const relatedHtml = renderRelatedSection(page.relatedLinks, nextSurface());
  const ctaHtml = renderCtaBanner(page.ctaSection, page, nextSurface());

  return `  <main id="main-content" tabindex="-1">
    <section class="hero-section">
      <div class="container hero-grid">
        <div class="hero-content">
          <span class="eyebrow">ŌTĀHUHU, SOUTH AUCKLAND</span>
          <h1>${escapeHtml(page.h1)}</h1>
          <p class="hero-lead">${intro1}</p>
          <p class="form-helper">${intro2}</p>
          <div class="btn-group">
            <a href="/booking/" class="btn btn-primary">Book Online</a>
            <a href="tel:${BUSINESS.phoneHref}" class="btn btn-secondary">
              <i data-lucide="phone" aria-hidden="true"></i>
              <span>Call ${escapeHtml(BUSINESS.phoneDisplay)}</span>
            </a>
          </div>
          <div class="hero-trust-row">
            <div class="trust-item">
              <i data-lucide="map-pin" aria-hidden="true"></i>
              <span>31c Atkinson Ave, Ōtāhuhu</span>
            </div>
            <div class="trust-item">
              <i data-lucide="clock" aria-hidden="true"></i>
              <span>Mon–Fri 8:00 AM – 5:00 PM</span>
            </div>
            <div class="trust-item">
              <i data-lucide="search-check" aria-hidden="true"></i>
              <span>Testing Before Parts</span>
            </div>
          </div>
        </div>

        <div class="hero-media">
          <img
            src="/images/hero-hilux-workshop.png"
            alt="Illustration of a 4WD ute in a repair workshop for 4x4 and engine repairs at Diesel Drive in Ōtāhuhu, Auckland"
            width="1200"
            height="750"
          >
        </div>
      </div>
    </section>

    <section class="section section-secondary">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">TWO SPECIALIST SERVICES</span>
          <h2 class="section-title">${escapeHtml(whatWeDo ? whatWeDo.heading : 'What we do')}</h2>
        </div>
        <div class="services-grid-2">
${coreCardsHtml}
        </div>
      </div>
    </section>

${restHtml}

${faqHtml}

${relatedHtml}

${ctaHtml}
  </main>`;
}

function renderGuidesHubMain(page) {
  const introHtml = page.intro.map((b) => `<p>${renderInlineMd(b.text, page.slug)}</p>`).join('\n');

  const categoryCards = page.sections
    .map((sec) => {
      const items = sec.blocks[0]?.type === 'ul' ? sec.blocks[0].items : [];
      const linksHtml = items
        .map((it) => {
          const m = it.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
          if (!m) return `<li>${renderInlineMd(it, page.slug)}</li>`;
          const href = normalizeUrl(m[2], page.slug);
          return `<li><a href="${escapeHtml(href)}"><span>${escapeHtml(m[1])}</span><i data-lucide="arrow-right" aria-hidden="true"></i></a></li>`;
        })
        .join('\n              ');
      return `          <article class="guide-category-card">
            <h2>${escapeHtml(sec.heading)}</h2>
            <ul class="guide-links-list">
              ${linksHtml}
            </ul>
          </article>`;
    })
    .join('\n');

  const ctaHtml = renderCtaBanner(page.ctaSection, page, 'section-secondary');

  return `  <main id="main-content" tabindex="-1">
    <section class="page-header-band">
      <div class="container page-header-inner">
        ${renderBreadcrumbs(page.breadcrumbs)}
        <span class="eyebrow">FAULT GUIDES &amp; 4WD ADVICE</span>
        <h1 class="page-title">${escapeHtml(page.h1)}</h1>
        <div class="page-header-intro">${introHtml}</div>
      </div>
    </section>

    <section class="section section-primary">
      <div class="container">
        <div class="guides-hub-grid">
${categoryCards}
        </div>
      </div>
    </section>

${ctaHtml}
  </main>`;
}

function getEyebrowForPage(page) {
  if (page.slug === '/4x4-repairs/') return 'MAIN SERVICE · 4X4 REPAIRS';
  if (page.slug === '/engine-repairs/') return 'MAIN SERVICE · ENGINE REPAIRS';
  if (page.section === '4x4 repairs') return '4X4 REPAIRS · ŌTĀHUHU';
  if (page.section === 'Engine repairs') return 'ENGINE REPAIRS · ŌTĀHUHU';
  if (page.section === '4x4 vehicle') return '4WD VEHICLE SPECIALIST';
  if (page.slug === '/mechanic-otahuhu/') return 'LOCAL WORKSHOP · ŌTĀHUHU';
  if (page.slug === '/about/') return 'ABOUT DIESEL DRIVE';
  if (page.slug === '/contact/') return 'CONTACT & DIRECTIONS';
  if (page.slug === '/booking/') return 'ONLINE BOOKING REQUEST';
  if (page.section === 'Guide') return '4WD & ENGINE GUIDE';
  return 'DIESEL DRIVE AUCKLAND';
}

function renderStandardPageMain(page) {
  const eyebrow = getEyebrowForPage(page);
  const introHtml = page.intro.map((b) => `<p>${renderInlineMd(b.text, page.slug)}</p>`).join('\n          ');
  const bookingHref = getBookingHrefForPage(page);
  const showHeaderButtons = page.slug !== '/booking/' && page.slug !== '/contact/';

  let surfaceIdx = 0;
  const nextSurface = () => (surfaceIdx++ % 2 === 0 ? 'section-primary' : 'section-secondary');

  const sectionsHtml = page.sections
    .map((sec) => {
      const surface = nextSurface();
      const idAttr = sec.id ? ` id="${escapeHtml(sec.id)}"` : '';
      const bodyHtml = renderSectionBody(sec, page.slug);

      if (isWarningSection(sec.heading)) {
        return `    <section class="section ${surface}">
      <div class="content-wrap">
        <div class="alert-section-card prose">
          <h2${idAttr}><i data-lucide="alert-triangle" aria-hidden="true"></i><span>${escapeHtml(sec.heading)}</span></h2>
          ${bodyHtml}
        </div>
      </div>
    </section>`;
      }

      return `    <section class="section ${surface}">
      <div class="content-wrap">
        <div class="prose">
          <h2${idAttr}>${escapeHtml(sec.heading)}</h2>
          ${bodyHtml}
        </div>
      </div>
    </section>`;
    })
    .join('\n\n');

  const faqHtml = renderFaqsSection(page.faqs, page.slug, nextSurface());
  const relatedHtml = renderRelatedSection(page.relatedLinks, nextSurface());
  const ctaHtml = renderCtaBanner(page.ctaSection, page, nextSurface());

  return `  <main id="main-content" tabindex="-1">
    <section class="page-header-band">
      <div class="content-wrap page-header-inner">
        ${renderBreadcrumbs(page.breadcrumbs)}
        <span class="eyebrow">${escapeHtml(eyebrow)}</span>
        <h1 class="page-title">${escapeHtml(page.h1)}</h1>
        <div class="page-header-intro">
          ${introHtml}
        </div>
        ${
          showHeaderButtons
            ? `<div class="btn-group">
          <a href="${bookingHref}" class="btn btn-primary">Book Online</a>
          <a href="tel:${BUSINESS.phoneHref}" class="btn btn-secondary">
            <i data-lucide="phone" aria-hidden="true"></i>
            <span>Call ${escapeHtml(BUSINESS.phoneDisplay)}</span>
          </a>
        </div>`
            : ''
        }
      </div>
    </section>

${sectionsHtml}

${faqHtml}

${relatedHtml}

${ctaHtml}
  </main>`;
}

function renderFullPage(page) {
  const ogType = page.section === 'Guide' && page.slug !== '/guides/' ? 'article' : 'website';
  const jsonLd = buildJsonLd(page);
  const head = renderHead({
    title: page.seoTitle,
    description: page.metaDescription,
    canonicalUrl: page.canonicalUrl,
    ogType,
    jsonLd
  });
  const header = renderHeader(page.navSection);
  let main = '';
  if (page.slug === '/') {
    main = renderHomepageMain(page);
  } else if (page.slug === '/guides/') {
    main = renderGuidesHubMain(page);
  } else {
    main = renderStandardPageMain(page);
  }
  const footer = renderFooter();
  return `${head}\n<body>\n${header}\n\n${main}\n\n${footer}\n`;
}

// ==========================================================================
// LEGACY REDIRECTS, UTILITY SHELLS, 404, SITEMAP, ROBOTS
// ==========================================================================

function renderRedirectPage(targetPath, label) {
  const fullTarget = `${SITE_ORIGIN}${targetPath}`;
  return `<!DOCTYPE html>
<html lang="en-NZ">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Redirecting to ${escapeHtml(label)} | Diesel Drive</title>
  <meta name="robots" content="noindex, follow">
  <link rel="canonical" href="${escapeHtml(fullTarget)}">
  <meta http-equiv="refresh" content="0; url=${escapeHtml(targetPath)}">
  <script>window.location.replace(${JSON.stringify(targetPath)});</script>
</head>
<body>
  <p>This page has moved to <a href="${escapeHtml(targetPath)}">${escapeHtml(fullTarget)}</a>.</p>
</body>
</html>
`;
}

function renderUtilityShell(routeKey, title, description, bodyClass) {
  const head = renderHead({
    title,
    description,
    canonicalUrl: null,
    robots: 'noindex, nofollow'
  });
  return `${head}
<body class="${escapeHtml(bodyClass)}" data-utility-route="${escapeHtml(routeKey)}">
${renderHeader('')}
  <main id="app-content" tabindex="-1">
    <div class="loader-container" aria-busy="true" aria-label="Loading">
      <div class="loader"></div>
    </div>
  </main>
${renderFooter()}
`;
}

function render404Page() {
  const head = renderHead({
    title: 'Page Not Found | Diesel Drive Auckland',
    description: 'The requested page could not be found. Browse 4x4 repairs, engine repairs, or book online at Diesel Drive in Ōtāhuhu, Auckland.',
    canonicalUrl: null,
    robots: 'noindex, follow'
  });
  return `${head}
<body>
${renderHeader('')}
  <main id="main-content" class="not-found-section" tabindex="-1">
    <div class="container not-found-container">
      <span class="eyebrow">ERROR 404</span>
      <p class="not-found-code" aria-hidden="true">404</p>
      <h1 class="page-title">Page Not Found</h1>
      <p class="not-found-copy">
        The page you are looking for could not be found. Return to the homepage, view our 4x4 or engine repairs, or book a service online.
      </p>
      <div class="btn-group btn-group-center">
        <a href="/" class="btn btn-primary">Return Home</a>
        <a href="/4x4-repairs/" class="btn btn-secondary">4x4 Repairs</a>
        <a href="/engine-repairs/" class="btn btn-secondary">Engine Repairs</a>
        <a href="/booking/" class="btn btn-secondary">Book Online</a>
      </div>
    </div>
  </main>
${renderFooter()}
`;
}

function renderSitemap(pages) {
  const urls = pages
    .map((p) => {
      let priority = '0.7';
      if (p.slug === '/') priority = '1.0';
      else if (p.slug === '/4x4-repairs/' || p.slug === '/engine-repairs/') priority = '0.9';
      else if (
        p.slug === '/engine-repairs/engine-rebuilds/' ||
        p.slug === '/engine-repairs/diesel-engine-repairs/' ||
        p.slug === '/mechanic-otahuhu/'
      ) {
        priority = '0.85';
      } else if (p.section === '4x4 repairs' || p.section === 'Engine repairs' || p.section === '4x4 vehicle') {
        priority = '0.8';
      }
      return `  <url>
    <loc>${escapeHtml(p.canonicalUrl)}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <priority>${priority}</priority>
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

function renderRobotsTxt() {
  return `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /admin-login/
Disallow: /submit-review/
Disallow: /api/

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
}

function writeOut(relPath, content) {
  const fullPath = path.join(ROOT_DIR, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function main() {
  const pages = JSON.parse(fs.readFileSync(PAGES_JSON, 'utf8'));
  console.log(`Building ${pages.length} canonical SEO pages...`);

  for (const page of pages) {
    const outRel = page.slug === '/' ? 'index.html' : path.join(page.slug.replace(/^\/|\/$/g, ''), 'index.html');
    const html = renderFullPage(page);
    writeOut(outRel, html);
  }

  // Legacy redirects
  writeOut(path.join('4x4', 'index.html'), renderRedirectPage('/4x4-repairs/', '4x4 Repairs'));
  writeOut(path.join('services', 'index.html'), renderRedirectPage('/engine-repairs/', 'Engine Repairs'));
  writeOut(
    path.join('services', 'engine-rebuilds', 'index.html'),
    renderRedirectPage('/engine-repairs/engine-rebuilds/', 'Engine Rebuilds')
  );
  writeOut(path.join('tuning', 'index.html'), renderRedirectPage('/engine-repairs/', 'Engine Repairs'));

  // Private utility shells (Owner Portal & Review Invite)
  writeOut(
    path.join('admin-login', 'index.html'),
    renderUtilityShell('/admin-login', 'Owner Portal Login | Diesel Drive', 'Authorized workshop owner sign-in for Diesel Drive Auckland.', 'standalone-auth-active')
  );
  writeOut(
    path.join('admin', 'index.html'),
    renderUtilityShell('/admin', 'Owner Portal | Diesel Drive', 'Workshop booking requests, reviews, invite links, and account security.', 'admin-mode-active')
  );
  writeOut(
    path.join('submit-review', 'index.html'),
    renderUtilityShell('/submit-review', 'Submit Service Review | Diesel Drive', 'Share feedback for your recent visit to Diesel Drive Auckland.', '')
  );

  // 404, Sitemap, Robots
  writeOut('404.html', render404Page());
  writeOut('sitemap.xml', renderSitemap(pages));
  writeOut('robots.txt', renderRobotsTxt());

  console.log('Build complete: 31 SEO pages, 4 redirects, 3 utility shells, 404.html, sitemap.xml, robots.txt');
}

main();
