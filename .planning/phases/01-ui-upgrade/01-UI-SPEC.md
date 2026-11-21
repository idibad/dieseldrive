---
phase: 1
slug: ui-upgrade
title: Diesel Drive Crisp Light Workshop UI Upgrade
status: approved
reviewed_at: 2026-11-21
tool: none
stack: vanilla-html-css-js
created: 2026-11-21
---

# Phase 01 — UI Design Contract (`01-UI-SPEC.md`)

**Project:** Diesel Drive Auckland (`dieseldrive.co.nz`)  
**Workshop:** 31c Atkinson Avenue, Ōtāhuhu, Auckland 1062, NZ · `021 0258 3793` · `z.ali0067@gmail.com` · Est. 1991  
**Design Direction:** Crisp Light Workshop — uncluttered white surfaces, subtle cool-neutral secondary bands, deep charcoal typography, thin steel borders, and disciplined Diesel Drive orange accents.

---

## 1. Design System & Architecture

| Property | Contract Value | Source |
|---|---|---|
| **Tool** | `none` (No React, Tailwind, Vite, or shadcn — no build step) | Verified from `package.json` & `index.html` |
| **Frontend Stack** | Vanilla HTML5 (`index.html`, `404.html`), Modular CSS3 (`style.css`), Vanilla JS SPA (`app.js`) | Codebase scout |
| **Token Architecture** | Semantic CSS Custom Properties declared once in `:root` at the top of `style.css` (replacing legacy `--bg-dark` / `--text-white` inverted naming) | Upgrade requirement |
| **Icon Library** | Lucide Icons via pinned CDN (`https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js`), `stroke-width: 1.75` | Upgraded from unpinned `@latest` |
| **Backend Parity** | Express 5 + SQLite (`server.js`, `dieseldrive.db`). All existing `/api/*` endpoints and JSON schemas preserved intact | Verified from `server.js` |

### Forbidden Visual Patterns (Hard Removal Rules)
Executors **must not** introduce or carry over any of the following legacy styles:
- **No glowing shadows** (`--accent-glow`, `--accent-glow-intense`, `--silver-glow`, colored drop shadows).
- **No metallic silver gradient buttons or pill badges** (`linear-gradient` silver/chrome fills).
- **No glassmorphism** (`backdrop-filter: blur(...)`, translucent `rgba` glass cards).
- **No floating pulsing conversion pills** (`floating-quick-cta`, `floating-pulse-dot`).
- **No dark/inverted top bars or heavy black footers** — the entire site uses the Crisp Light Workshop aesthetic.
- **No inline `style=""` overrides** in `app.js` templates for colors, typography, or spacing — all layout and visual states use semantic classes in `style.css`.

---

## 2. Spacing Scale & Layout Geometry

Strict **8-point spacing scale** restricted exclusively to `(4, 8, 16, 24, 32, 48, 64)`:

| Token | Value | Usage |
|---|---|---|
| `--space-1` | `4px` | Micro gaps (icon-to-label tight spacing, eyebrow margin) |
| `--space-2` | `8px` | Compact gaps (button icon gap, badge/button vertical padding, form label bottom margin, preset chip gaps) |
| `--space-4` | `16px` | Default vertical rhythm, input horizontal padding, form grid gap, mobile container horizontal padding |
| `--space-6` | `24px` | Card internal padding (mobile & compact cards), button horizontal padding, grid column gaps, desktop container horizontal padding |
| `--space-8` | `32px` | Card internal padding (desktop), section header bottom margin, form group spacing |
| `--space-12` | `48px` | Mobile section vertical padding (`padding-block: 48px`), page header bands, major content splits |
| `--space-16` | `64px` | Desktop section vertical padding (`padding-block: 64px`), hero vertical breathing room |

### Containers, Radii & Elevation

| Token | Value | Usage |
|---|---|---|
| `--container-max` | `1120px` | Standard page sections, header, footer |
| `--container-narrow` | `760px` | Single-page Booking Form (`/booking`) |
| `--container-form-compact` | `560px` | Customer Review Submission card (`/submit-review`) |
| `--container-auth` | `440px` | Owner Login card (`/admin-login`) |
| `--radius-sm` | `6px` | Inputs, small badges, filter chips |
| `--radius-md` | `8px` | Buttons, nav pills, inline alerts |
| `--radius-lg` | `12px` | Content cards, vehicle photo frames, map container, form container |
| `--shadow-subtle` | `0 1px 3px rgba(24, 24, 27, 0.06), 0 1px 2px rgba(24, 24, 27, 0.04)` | Optional resting card lift (prefer `1px solid var(--border)` flat borders) |
| `--shadow-card-hover` | `0 8px 24px rgba(24, 24, 27, 0.08)` | Subtle neutral hover lift on clickable cards only |

### Touch-Target Exception (Separate from Spacing Tokens)
- All interactive controls (buttons, mobile nav links, icon buttons, filter chips, rating stars, password visibility toggles, form inputs) enforce **`min-height: 44px`** (and `min-width: 44px` for icon-only controls), relying on vertical flex centering rather than non-scale padding values.

---

## 3. Typography Contract

Strict discipline: **2 font families**, **4 font sizes** across all viewports, **2 font weights**.

### Font Families & Loading
- **Headings & Brand Wordmark (`--font-heading`):** `'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Body & UI Controls (`--font-body`):** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Google Fonts URL** (trim unused weights in `index.html` and `404.html`):
  `https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Montserrat:wght@700&display=swap`

### Font Weights (Exactly 2)
- `--fw-regular: 400` — Body paragraphs, descriptions, form inputs, table data, review quotes, metadata.
- `--fw-bold: 700` — All headings (`h1`–`h4`), brand wordmark, buttons, form labels, nav links, KPI figures, table headers, eyebrow labels.

### Type Scale (Exactly 4 Sizes — Consistent Across Desktop & Mobile)

| Token | Size | Family | Weight | Line-Height | Letter-Spacing | Usage |
|---|---|---|---|---|---|---|
| `--fs-xl` | `36px` (`2.25rem`) | Montserrat | `700` | `1.15` | `-0.025em` | Home Hero `h1`, Page Hero `h1`, 404 Display (`1.5x` clear separation above `h2`) |
| `--fs-lg` | `24px` (`1.5rem`) | Montserrat | `700` | `1.2` | `-0.02em` | Section Headings (`h2`), Primary Service Card Titles (`h3`), Brand Wordmark (`DIESEL DRIVE`), Admin KPI Numbers |
| `--fs-base` | `16px` (`1rem`) | Inter (or Montserrat `700` for sub-card `h3`) | `400` / `700` | `1.5` (body) / `1.3` (sub-heading) | `0` | Body copy, lead text, form inputs, buttons, review quotes, vehicle card titles, contact details |
| `--fs-sm` | `14px` (`0.875rem`) | Inter | `400` / `700` | `1.4` | `0` (`+0.06em` for uppercase eyebrows) | Top utility bar, desktop nav links, eyebrows, form labels, helper text, badges, table headers/cells, footer links |

### Readability Rules
- Maximum paragraph measure: `62ch` (`max-width: 62ch`) for body copy; `52ch` for hero lead paragraphs.
- Never use font sizes below `14px` anywhere on public or admin pages.
- Avoid all-caps on long headings (`h1`, `h2`, `h3` use clean Title Case or Sentence case; uppercase is restricted exclusively to `14px` short eyebrows and status pills).

---

## 4. Color Contract (60 / 30 / 10 Light Workshop Split)

### Surface & Neutral Palette (90% of Viewport)

| Role | Token | Hex | Proportion | Usage |
|---|---|---|---|---|
| **Dominant Surface** | `--surface-primary` | `#FFFFFF` | **60%** | Page canvas, Hero background, Header, Cards on secondary bands, Form containers, Table rows |
| **Secondary Surface** | `--surface-secondary` | `#F8FAFC` | **30%** | Top utility bar, alternating page bands (Services, Reviews, Page Hero), Footer, Booking confirmation summary box |
| **Subtle Inset Surface** | `--surface-muted` | `#F1F5F9` | (part of 30%) | Table headers, secondary button hover, read-only input fill, reviewer initials avatar |
| **Default Border** | `--border` | `#E2E8F0` | Structural | Card outlines, section dividers, header/footer hairlines, table row borders |
| **Strong Input Border** | `--border-strong` | `#71717A` | Structural (`4.83:1` on `#FFFFFF` / `4.61:1` on `#F8FAFC`, WCAG SC 1.4.11 Pass) | Form inputs (`input`, `select`, `textarea`), secondary button outline, default preset chip outline |

### Typography Colors (Verified WCAG AA / AAA)

| Role | Token | Hex | Contrast on `#FFFFFF` | Contrast on `#F8FAFC` | Usage |
|---|---|---|---|---|---|
| **Primary Ink** | `--text-primary` | `#18181B` | **17.7 : 1** (AAA) | **16.9 : 1** (AAA) | Headings, brand wordmark (`DIESEL`), primary values, active nav links |
| **Body Ink** | `--text-secondary` | `#3F3F46` | **10.3 : 1** (AAA) | **9.8 : 1** (AAA) | Paragraphs, service bullets, review quotes, form labels |
| **Muted Ink** | `--text-muted` | `#52525B` | **7.5 : 1** (AAA) | **7.1 : 1** (AAA) | Top bar hours/address, placeholders, helper captions, table metadata, footer copyright |

### Accent Palette — Diesel Drive Orange (10% Strictly Reserved)

> **Accessibility Engineering Note:** Pure `#FF6B00` on `#FFFFFF` yields `2.86:1` (fails both WCAG 2.1 AA text `4.5:1` and non-text UI contrast `3.0:1`). Therefore, pure `#FF6B00` is restricted exclusively to dark-ground brand marks (such as the `#18181B` SVG favicon where it yields `6.23:1`), while **all** light-surface orange UI indicators, buttons, focus rings, active nav underlines, star fills, and accent text use WCAG AA compliant Diesel Drive orange tokens (`#CC4900` / `#C2410C`).

| Role | Token | Hex | Contrast Verification | Usage |
|---|---|---|---|---|
| **Dark-Ground Brand Orange** | `--accent-brand` | `#FF6B00` | **6.23 : 1** on `#18181B` (AA Pass on dark ground only) | Inline SVG favicon `D` emblem on `#18181B` background only (never placed on white/light surfaces) |
| **Primary CTA & UI Accent** | `--accent-cta` | `#CC4900` | **4.65 : 1** with `#FFFFFF` text & on `#FFFFFF` surface / **4.44 : 1** on `#F8FAFC` (AA Text & Non-Text Pass) | Primary button fill (`Book Now`, `Book a Service`, `Request Booking`, `Sign In`), `2px` active nav bottom underline, `3px` horizontal top highlight bar on primary service cards, star rating fills, `2px` `:focus-visible` outline |
| **Primary CTA Hover** | `--accent-cta-hover` | `#A83B00` | **6.10 : 1** with `#FFFFFF` text (AA Pass) | Primary button `:hover` / `:active` state |
| **Accent Text** | `--accent-text` | `#C2410C` | **5.18 : 1** on `#FFFFFF` / **4.94 : 1** on `#F8FAFC` (AA Pass) | Logo `DRIVE` text, eyebrow labels, inline service CTA links (`Book Diesel Repair →`), selected preset text & border |
| **Accent Tint** | `--accent-tint` | `#FFF7ED` | **4.85 : 1** with `--accent-text` (AA Pass) | Selected vehicle preset chip background, active admin tab pill, subtle icon badge background |

**Strict Accent Reservation List (Allowed Uses ONLY):**
1. Primary CTA buttons (`Book Now` in header, `Book a Service` in hero, `Request Booking` in booking form, `Submit Review`, `Sign In`).
2. Brand wordmark second half (`DRIVE` in `DIESEL DRIVE`) and dark-ground SVG favicon emblem.
3. Active navigation indicator (`2px solid #CC4900` bottom underline), `3px solid #CC4900` top bar on the 2 primary service cards, review rating stars, and section eyebrow text (`14px` bold `#C2410C`).
4. Selected vehicle quick-preset chip border/tint on `/booking`.
5. Inline primary action links (`Book Diesel Repair →`, `Book an Engine Rebuild →`).
6. Interactive keyboard `:focus-visible` outlines (`2px solid #CC4900`).

*Never use orange for large section backgrounds, body paragraphs, secondary buttons, or decorative blobs.*

### Semantic Status Colors (Bookings, Reviews, Validation & Admin)

| State | Text Token / Hex | Background Token / Hex | Border Hex | Contrast | Usage |
|---|---|---|---|---|---|
| **Success / Completed** | `--status-success: #15803D` | `--status-success-bg: #F0FDF4` | `#BBF7D0` | **4.79 : 1** (AA Pass) | Booking confirmation icon/banner, Completed badge, WhatsApp outline button, success toasts |
| **Warning / Pending** | `--status-warning: #B45309` | `--status-warning-bg: #FFFBEB` | `#FDE68A` | **4.84 : 1** (AA Pass) | Pending booking status badge, Admin pending KPI indicator |
| **Info / Confirmed** | `--status-info: #1D4ED8` | `--status-info-bg: #EFF6FF` | `#BFDBFE` | **6.40 : 1** (AA Pass) | Confirmed booking status badge |
| **Destructive / Error** | `--status-error: #B91C1C` | `--status-error-bg: #FEF2F2` | `#FECACA` | **6.18 : 1** (AA Pass) | Form validation errors, invalid review link, Admin Delete Booking / Delete Review buttons |

---

## 5. Vehicle Imagery & Asset Contract (STRICT MANDATE)

### Hard Vehicle Imagery Rule
**ONLY** photographs depicting **Toyota Hilux**, **Toyota HiAce (van)**, and **Ford Ranger** are permitted anywhere on the site.
- **Zero other vehicle makes or models** (no Nissan Patrol, Mitsubishi Pajero, Toyota Land Cruiser, Isuzu D-Max, Ford Transit, generic SUVs, or race/dyno cars).
- **Zero off-road mud/rock-crawling scenes, zero ECU laptop/dyno graphs, zero dark neon workshop lighting.**
- All photography must match the **Crisp Light Workshop** aesthetic: natural daylight or bright clean white-walled workshop bay, tidy concrete floor, crisp realistic automotive detail, clean framing with **no overlaid badges, pills, or watermarks**.

### Required Image Asset Manifest (`images/`)

| Filename | Vehicle / Subject | Aspect Ratio | Target Resolution | Placement | Required `alt` Text Pattern |
|---|---|---|---|---|---|
| `images/hero-hilux-workshop.png` | Clean modern **Toyota Hilux** diesel double-cab ute parked inside a bright, spotless automotive workshop bay | `16:10` | `1600×1000` | Home Hero right column; `og:image`; JSON-LD `image[0]` | `"Toyota Hilux diesel ute parked inside the Diesel Drive workshop in Otahuhu, Auckland"` |
| `images/vehicle-toyota-hilux.png` | Clean three-quarter front view of a modern **Toyota Hilux** diesel ute on a bright neutral concrete forecourt | `4:3` | `1200×900` | Home "Vehicles We Specialise In" Card 1 | `"Toyota Hilux diesel ute serviced at Diesel Drive Auckland"` |
| `images/vehicle-toyota-hiace.png` | Clean three-quarter front view of a white **Toyota HiAce** commercial diesel van outside a bright clean workshop | `4:3` | `1200×900` | Home "Vehicles We Specialise In" Card 2 | `"Toyota HiAce commercial diesel van maintained by Diesel Drive Auckland"` |
| `images/vehicle-ford-ranger.png` | Clean three-quarter front view of a modern **Ford Ranger** diesel ute on a bright clean workshop apron | `4:3` | `1200×900` | Home "Vehicles We Specialise In" Card 3 | `"Ford Ranger diesel ute repaired and rebuilt at Diesel Drive Auckland"` |
| `images/service-diesel-repair.png` | Bright, tidy workshop bay showing open diesel engine bay inspection on a **Toyota Hilux** or **Ford Ranger** | `16:10` | `1200×750` | `/services` Diesel Repair feature block | `"Diesel engine bay inspection and repair on a Toyota Hilux at Diesel Drive"` |
| `images/service-engine-rebuild.png` | Clean, precision-assembled 4-cylinder turbo-diesel engine (Hilux/HiAce/Ranger class) on a clean workshop engine stand in bright neutral lighting | `16:10` | `1200×750` | `/services` Complete Engine Rebuild feature block; JSON-LD `image[1]` | `"Complete diesel engine rebuild assembled on a workshop stand at Diesel Drive Auckland"` |

### Legacy Asset Deletion Manifest
Delete all 7 legacy image files from `images/` during implementation so no off-brand vehicle imagery remains in the repository:
- `images/hero_4x4.png` (DELETE)
- `images/service_4x4_repairs.png` (DELETE)
- `images/service_diagnostics.png` (DELETE)
- `images/service_engine_rebuild.png` (DELETE — replaced by `images/service-engine-rebuild.png`)
- `images/service_fleet.png` (DELETE)
- `images/service_maintenance.png` (DELETE)
- `images/service_tuning.png` (DELETE)

### Favicon & Reviewer Avatar Policy
- **Favicon:** Replace `<link rel="icon" href="images/service_diagnostics.png">` in `index.html` and `404.html` with a crisp inline SVG data-URI favicon (`#18181B` rounded square with `#FF6B00` geometric `D` mark).
- **Reviewer Avatars:** Remove all references to external `https://randomuser.me/api/portraits/...` URLs in frontend rendering. Render a crisp `40px × 40px` circular initials badge (`background: #F1F5F9`, `color: #18181B`, `font-weight: 700`) unless a customer explicitly uploaded a custom raster Base64 photo matching `/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i` via `/submit-review` (this ignores the legacy `data:image/svg+xml` silhouette placeholder stored by `server.js:299`).

### Metadata & Database Seed Alignment
- **`index.html` & `404.html`:** Update `<title>`, `<meta name="description">`, `<meta name="keywords">`, Open Graph tags, and JSON-LD `AutoRepair` schema to focus on **Diesel Repair & Complete Engine Rebuilds** for **Toyota Hilux, Toyota HiAce, and Ford Ranger**, remove tuning/4x4/Patrol/Pajero mentions, and align JSON-LD Saturday hours with `By Appointment` (remove the stale `08:00–13:00` Saturday block).
- **`server.js` Default Seeds (Fresh DBs):** Update the empty-table pre-population seeds in `server.js` for both `reviews` and `bookings` so fresh databases showcase Toyota Hilux, Toyota HiAce, and Ford Ranger vehicles and Diesel Repair / Complete Engine Rebuild services (replacing legacy Nissan Patrol / Land Cruiser / ECU tuning seeds).

---

## 6. Information Architecture & Route Contract

### Navigation Structure (4 Links Only)
Desktop and Mobile navigation expose **exactly 4 items**:
1. `Home` → `/`
2. `Services` → `/services`
3. `Contact` → `/contact`
4. `Book Now` → `/booking` (rendered as `.btn-primary`)

### Complete Route Table

| Route | Visibility | Purpose | Backend API Dependency |
|---|---|---|---|
| `/` | Public Nav | Focused Workshop Home (Hero, 2 Core Services, 3 Specialist Vehicles, Verified Reviews, CTA) | `GET /api/reviews` |
| `/services` | Public Nav | Detailed breakdown of Diesel Repair & Complete Engine Rebuild + brief Servicing & Diagnostics note | None |
| `/contact` | Public Nav | Workshop address, hours, phone, Google Map embed, simple direct WhatsApp enquiry form | None (`wa.me` handoff) |
| `/booking` | Public CTA | Clean 1-page Booking Form (supports optional `?service=` pre-selection query param) | `POST /api/bookings` |
| `/tuning` | Legacy Redirect | Immediately replaces URL state and renders `/services` (preserves old bookmarks cleanly) | None |
| `/4x4` | Legacy Redirect | Immediately replaces URL state and renders `/services` (preserves old bookmarks cleanly) | None |
| `/admin-login` | Footer Link (`Owner Portal`) | Standalone centered light login card (hides public header/footer) | `POST /api/login` |
| `/admin` | Auth-Gated (`sessionStorage.adminToken`) | Light-themed Owner Dashboard (Bookings ledger, Reviews moderation, Invite generator, Account security) | `GET/PATCH/DELETE /api/bookings`, `GET/DELETE /api/reviews`, `POST /api/invites`, `GET /api/admin/current-user`, `POST /api/admin/credentials` |
| `/submit-review` | Invite-Link Only (`?token=...`) | One-time customer review submission form | `GET /api/invites/:token`, `POST /api/reviews` |
| `/404` (fallback) | Any unknown path | Clean light Not Found screen + updated static `404.html` | None |

### Itemized Clutter Removal Checklist
The following legacy sections/features **must be completely removed** from `index.html`, `404.html`, `style.css`, and `app.js`:
1. Remove `renderTuning()` view, Tuning nav links, and all ECU remapping / dyno / torque gain copy (silently redirect legacy `/tuning` URLs to `/services`).
2. Remove `render4x4()` view, 4x4 Specialist nav links, and all lift kits / diff lockers / mud / off-road copy (silently redirect legacy `/4x4` URLs to `/services`).
3. Fake "OBD2 Diagnostic Cost Calculator" (`estimatorMatrix`, scan animation, cost slider/buttons).
4. Overlapping 3-photo hero collage with floating glass badges.
5. "Brain & Brawn" asymmetric numbered timelines and multi-row FAQ walls.
6. Complex interactive testimonial swapping drawer (`activeReviewIdx` carousel/switcher).
7. Pulsing floating bottom-right CTA pill (`floating-quick-cta`).
8. 4-step booking wizard progress tracker, live summary sidebar card, and fake drag-and-drop file uploader (`mock-file-input`).
9. Placeholder dead footer links (`Privacy Policy`, `Terms of Service`, `Sitemap`) and unverified generic social links (`facebook.com`, `youtube.com`, `instagram.com`).

---

## 7. Section-by-Section Layout & Component Specifications

### 7.1 Top Utility Bar (Slim Light Strip)
- **Surface:** `--surface-secondary` (`#F8FAFC`), bottom border `1px solid #E2E8F0`, height `36px` desktop (`padding-block: 8px`).
- **Content (Desktop):** Left: `31c Atkinson Avenue, Ōtāhuhu, Auckland` + `Mon–Fri 8:00 AM – 5:00 PM · Sat: By Appointment` (`14px`, `--text-muted`). Right: clickable `tel:+642102583793` link `021 0258 3793` (`14px`, `700`, `--text-primary` with `phone` icon).
- **Mobile (`<768px`):** Compact single-row bar showing `Ōtāhuhu, Auckland` on left and clickable `021 0258 3793` on right (hours hidden from top bar on mobile to prevent wrapping clutter).

### 7.2 Main Header & Mobile Drawer
- **Surface:** Sticky `#FFFFFF`, height `72px`, bottom border `1px solid #E2E8F0`. On scroll (`>40px`), adds subtle `--shadow-subtle` (no thick border jump, no `backdrop-filter`).
- **Left:** Brand wordmark `DIESELDRIVE` (`Montserrat`, `24px`, `700`, `-0.03em`): `DIESEL` in `#18181B`, `DRIVE` in `#C2410C`.
- **Right (Desktop `>=768px`):** Flex row, `gap: 32px` for the 3 nav links (`Home`, `Services`, `Contact` — `14px`, `700`, `#3F3F46`, active state `#18181B` with `2px solid #CC4900` bottom indicator) + `.btn-primary` `Book Now` (`padding: 8px 24px`, `min-height: 44px`).
- **Mobile (`<768px`):** `44px × 44px` menu toggle button (`aria-label="Toggle navigation menu"`, `aria-expanded="false|true"`, `aria-controls="mobile-nav-id"`). Opens a clean white full-width vertical drawer below the header (`border-bottom: 1px solid #E2E8F0`), each link `min-height: 48px`, plus full-width `Book Now` primary button and `Call 021 0258 3793` secondary button.

### 7.3 Home Page (`/`) — 5 Clean Bands

- **Primary Visual Focal Point:** Above the fold, the visitor's eye locks immediately onto the left-column Hero H1 (`Diesel Repair & Complete Engine Rebuilds`) + `Book a Service` primary orange CTA paired side-by-side with the clean, unbadged Toyota Hilux workshop photograph (`images/hero-hilux-workshop.png`).

1. **Hero Section (`#FFFFFF`, `padding-block: 64px` desktop / `48px` mobile):**
   - 2-column CSS Grid (`1.05fr 0.95fr`, `gap: 48px`, `align-items: center`; stacks single-column on `<1024px`).
   - **Left:** Eyebrow (`ŌTĀHUHU, AUCKLAND · ESTABLISHED 1991`), H1 (`36px`), 2-sentence lead (`16px`, `max-width: 52ch`), CTA button pair (`Book a Service` primary + `Call 021 0258 3793` secondary), and a clean 3-item trust row separated by subtle icons (`35+ Years Experience`, `1-Year / 20,000 km Warranty`, `31c Atkinson Ave, Ōtāhuhu`).
   - **Right:** Single framed image `images/hero-hilux-workshop.png` (`aspect-ratio: 16/10`, `object-fit: cover`, `border-radius: 12px`, `border: 1px solid #E2E8F0`). **Zero overlays.**

2. **Core Services Section (`#F8FAFC`, `padding-block: 64px` desktop / `48px` mobile):**
   - Centered or left-aligned section header (`gap: 8px`, `margin-bottom: 32px`).
   - **2-Column Equal-Height Grid** (`repeat(2, 1fr)`, `gap: 24px`; 1 column on `<768px`):
     - Card 1: **Diesel Repair** — `#FFFFFF` card, `border: 1px solid #E2E8F0`, `border-top: 3px solid #CC4900`, `border-radius: 12px`, `padding: 32px` (`24px` mobile). Icon (`wrench`, `24px`, `#C2410C`), H3 (`24px`), 2-sentence description (`16px`), 4 concise checkmark bullets (`14px`), bottom text link `Book Diesel Repair →` (`/booking?service=Diesel%20Repair`).
     - Card 2: **Complete Engine Rebuild** — identical card geometry (`border-top: 3px solid #CC4900`), `cog` / `settings` icon, H3 (`24px`), 2-sentence description (`16px`), 4 concise checkmark bullets (`14px`), bottom text link `Book an Engine Rebuild →` (`/booking?service=Complete%20Engine%20Rebuild`).
   - **Brief Secondary Mention Strip** (below the 2 cards, `margin-top: 24px`): Single `#FFFFFF` horizontal bar (`border: 1px solid #E2E8F0`, `border-radius: 12px`, `padding: 16px 24px`, flex space-between, wraps cleanly on mobile) noting Regular Servicing & Diagnostics with link `See all services →` (`/services`).

3. **Vehicles We Specialise In (`#FFFFFF`, `padding-block: 64px` desktop / `48px` mobile):**
   - Section header + **3-Column Grid** (`repeat(3, 1fr)`, `gap: 24px`; 1 column on `<768px`).
   - Exactly 3 cards: **Toyota Hilux**, **Toyota HiAce**, **Ford Ranger**.
   - Card layout: Full-bleed top image (`aspect-ratio: 4/3`, `object-fit: cover`, `border-bottom: 1px solid #E2E8F0`), body `padding: 24px` with vehicle title (`16px`, Montserrat `700`, `#18181B`) and 1 concise line of specialty copy (`14px`, `#3F3F46`).

4. **Customer Reviews (`#F8FAFC`, `padding-block: 64px` desktop / `48px` mobile):**
   - Section header with verified rating summary (`★ 5.0 Average · Verified Auckland Customers`).
   - **Clean 3-Column Static Card Grid** (`repeat(3, 1fr)`, `gap: 24px`; 1 column on `<768px`). Displays the 3 most recent reviews from `GET /api/reviews` (no drawer, no swapping widget).
   - Each card (`#FFFFFF`, `border: 1px solid #E2E8F0`, `border-radius: 12px`, `padding: 24px`, flex-column justify-between): 5 star icons (`16px`, `#CC4900` filled, `aria-label="Rated {rating} out of 5 stars"` on container), review quote (`16px`, `#3F3F46`, `line-height: 1.5`), bottom author block with `40px × 40px` initials circle (or uploaded raster Base64 avatar), customer name (`14px`, `700`, `#18181B`), and vehicle (`14px`, `400`, `#52525B`).

5. **Workshop CTA Band (`#FFFFFF`, `padding-block: 64px` desktop / `48px` mobile):**
   - Clean bordered banner card (`#F8FAFC`, `border: 1px solid #E2E8F0`, `border-radius: 12px`, `padding: 32px`, flex space-between, stacks on `<768px`):
   - Left: H2 (`24px`) `Need a Diesel Mechanic You Can Rely On?` + 1-line address & hours (`16px`, `#3F3F46`).
   - Right: `Book Online` (`.btn-primary`) + `Call 021 0258 3793` (`.btn-secondary`).

### 7.4 Services Page (`/services`)
- **Page Header Band (`#F8FAFC`, `padding-block: 48px`, `border-bottom: 1px solid #E2E8F0`):** Eyebrow `WORKSHOP SERVICES`, H1 `Diesel Repair & Engine Rebuilds`, 1-line subtitle.
- **Feature Block 1 — Diesel Repair (`#FFFFFF`, `padding-block: 64px` desktop / `48px` mobile):** 2-column grid (`1fr 1fr`, `gap: 48px`). Left: Text, 5-item checklist, `Book Diesel Repair` button. Right: `images/service-diesel-repair.png` (`16:10`, `border-radius: 12px`, `border: 1px solid #E2E8F0`).
- **Feature Block 2 — Complete Engine Rebuild (`#F8FAFC`, `padding-block: 64px` desktop / `48px` mobile):** 2-column grid (`1fr 1fr`, `gap: 48px`, image left on desktop, image top on mobile). Image: `images/service-engine-rebuild.png` (`16:10`). Right: Text, 5-item checklist, `Book an Engine Rebuild` button.
- **Secondary Block — Regular Servicing & Diagnostics (`#FFFFFF`, `padding-block: 48px`):** Compact 1-card callout (`max-width: 1120px`, `border: 1px solid #E2E8F0`, `border-radius: 12px`, `padding: 32px` desktop / `24px` mobile) briefly covering Routine Oil & Filter Servicing and Electronic Fault Diagnostics, with a single `Book Regular Servicing` secondary button.

### 7.5 Single-Page Booking Form (`/booking`)
- **Page Header Band (`#F8FAFC`, `padding-block: 48px`):** H1 `Book a Service`, 1-line subtitle (`Tell us about your vehicle and what it needs. Takes under two minutes.`).
- **Single-Column Centered Form Card (`--container-narrow: 760px`, `#FFFFFF`, `border: 1px solid #E2E8F0`, `border-radius: 12px`, `padding: 32px` desktop / `24px` mobile):**
  - **Group 1 — Vehicle Details:**
    - Quick-select preset buttons (`gap: 8px`, flex-wrap, `min-height: 44px`, `padding: 8px 16px`): `Toyota Hilux`, `Toyota HiAce`, `Ford Ranger`, `Other Vehicle`. Clicking a preset populates `vehicleMake` & `vehicleModel`, toggles `aria-pressed="true|false"`, and highlights the chip (`background: #FFF7ED`, `border-color: #C2410C`, `color: #C2410C`).
    - 3-column input row (`1fr 1fr 0.7fr`; 1-column on `<640px`):
      - `Make` (`id="vehicle-make"`, maps to `vehicleMake`)
      - `Model` (`id="vehicle-model"`, maps to `vehicleModel`)
      - `Year` (`id="vehicle-year"`, `type="number"`, `min="1980"`, `max="2027"`, maps to `vehicleYear`)
  - **Group 2 — Service & Preferred Time:**
    - `Service Needed` (`id="service-type"`, `<select>`, maps to `serviceType`):
      - `Diesel Repair`
      - `Complete Engine Rebuild`
      - `Regular Servicing & Diagnostics`
      - `Other / Not Sure`
    - 2-column row (`1fr 1fr`; 1-column `<640px`):
      - `Preferred Date` (`id="preferred-date"`, `type="date"`, `min=today`, maps to `preferredDate`)
      - `Preferred Time` (`id="preferred-time"`, `<select>`, maps to `preferredTime`): `Morning (8:00 AM - 12:00 PM)`, `Afternoon (12:00 PM - 5:00 PM)`, `Flexible`
    - `Notes or Symptoms (Optional)` (`id="additional-notes"`, `<textarea rows="3">`, maps to `additionalNotes`)
  - **Group 3 — Your Contact Details:**
    - 2-column grid (`1fr 1fr`; 1-column `<640px`):
      - `First Name *` (`id="first-name"`, required, maps to `firstName`)
      - `Last Name *` (`id="last-name"`, required, maps to `lastName`)
      - `Phone Number *` (`id="phone-number"`, `type="tel"`, required, maps to `phone`)
      - `Email Address *` (`id="email-address"`, `type="email"`, required, maps to `email`)
  - **Hidden Compatibility Field:** Always send `attachedFileName: null` in `POST /api/bookings` JSON payload so `server.js` stays 100% compatible without a file uploader.
  - **Submit Area:** Full-width on mobile / auto-width on desktop `.btn-primary` `Request Booking` + inline reassurance line (`No payment required today. We'll call or message to confirm your bay time.`).
  - **Compact Workshop Bar (below form card):** Single horizontal muted bar with address, phone `021 0258 3793`, and hours.
  - **Confirmation State (replaces form inside the same card):**
    - Green checkmark icon (`48px` circle, `#F0FDF4` fill, `#15803D` stroke).
    - Heading: `Booking Request Received` + Reference `#DD-{1000 + id}`.
    - Clean 4-row summary table (`#F8FAFC` inset box): Customer, Vehicle, Service, Preferred Schedule.
    - Actions: `Send Details on WhatsApp` (`.btn-whatsapp`, opens `https://wa.me/642102583793?text=...`), plus `Book Another Vehicle` (`.btn-secondary`) and `Return Home` text link.

### 7.6 Contact Page (`/contact`)
- **Page Header Band (`#F8FAFC`, `padding-block: 48px`):** H1 `Contact & Workshop Location`, 1-line subtitle.
- **2-Column Grid (`1fr 1fr`, `gap: 32px`, stacks on `<1024px`):**
  - **Left Column:** Clean Workshop Info Card (`31c Atkinson Avenue, Ōtāhuhu, Auckland 1062, NZ`, clickable `021 0258 3793`, clickable `z.ali0067@gmail.com`, `Mon–Fri 8:00 AM – 5:00 PM · Sat: By Appointment`) + Google Maps iframe (`height: 280px`, `border-radius: 12px`, `border: 1px solid #E2E8F0`, `title="Diesel Drive Workshop Location Map"`).
  - **Right Column:** Direct Workshop Enquiry Card (`Full Name *`, `Phone Number *`, `Email Address *`, `How can we help? *`, `.btn-primary` `Send Message on WhatsApp`, plus helper text: `Opens WhatsApp with your message pre-filled for a fast reply from the workshop.`).

### 7.7 Footer
- **Surface:** `#F8FAFC`, top border `1px solid #E2E8F0`, `padding-top: 48px`.
- **3-Column Grid (`1.2fr 0.8fr 1fr`, `gap: 32px`; 1 column on `<768px`):**
  1. **Brand:** `DIESELDRIVE` wordmark + 2-sentence workshop summary (`Auckland diesel repair and complete engine rebuild specialists for Toyota Hilux, Toyota HiAce, and Ford Ranger since 1991.`).
  2. **Navigation:** `Home`, `Services`, `Contact`, `Book Now`, and subtle `Owner Portal` (`/admin-login`).
  3. **Workshop Info:** Address, clickable phone `021 0258 3793`, clickable email `z.ali0067@gmail.com`, and hours.
- **Bottom Bar:** `border-top: 1px solid #E2E8F0`, `padding-block: 16px`, `14px` `--text-muted`: `© 2026 Diesel Drive Auckland. All rights reserved.`

### 7.8 Preserved Backend Views (`/admin-login`, `/admin`, `/submit-review`, `/404`)
All restyled cleanly to the exact Crisp Light Workshop `:root` tokens (`#FFFFFF`, `#F8FAFC`, `#E2E8F0`, `#18181B`, `#CC4900`):
- **`/admin-login`:** Centered `--container-auth` (`440px`) white card on `#F8FAFC` viewport, `DIESELDRIVE` logo above, username/password fields with `44px × 44px` show/hide toggle (`aria-label="Show password"` / `"Hide password"`, `aria-pressed="false|true"` — also unify and remove the duplicate `togglePasswordVisibility` definition in legacy `app.js`), `Sign In` primary button, `Return to Website` link.
- **`/admin`:** Clean light top header (`DIESELDRIVE · Owner Portal`, `View Website`, `Sign Out`), 4 flat white KPI cards (`Total Bookings`, `Pending`, `Confirmed`, `Avg Rating`), 4 crisp horizontal tabs (`Bookings`, `Reviews`, `Review Invites`, `Account Security`), responsive light data table with `#F1F5F9` header and semantic status pills, preserving every API action with explicit labels and contextual accessibility attributes:
  - `Confirm` (`aria-label="Confirm booking #{id} for {firstName} {lastName}"`)
  - `Complete` (`aria-label="Mark booking #{id} as completed"`)
  - `WhatsApp` (`aria-label="Message {firstName} {lastName} on WhatsApp"`)
  - `Delete` (visible text `Delete` alongside trash icon + `aria-label="Delete booking #{id}"` / `aria-label="Delete review by {name}"` — no icon-only delete button)
  - `Generate Review Link`, `Copy Invite Link`, `Update Credentials` (password toggle buttons in Security tab carry `aria-label="Show password"` / `"Hide password"` and `aria-pressed="false|true"`).
- **`/submit-review`:** Centered `--container-form-compact` (`560px`) white card on `#F8FAFC` page handling `loading`, `invalid`, `used`, and `valid` invite token states, accessible 5-star selector (`44px × 44px` buttons with `aria-label="Rate {N} out of 5 stars"` and `aria-pressed="true|false"`), optional profile photo upload (`<=2MB` Base64), comment textarea, `Submit Review` primary CTA.
- **`/404` & `404.html`:** Clean white centered layout, `404` display numeral, plain heading `Page Not Found`, 1-sentence message, 2 buttons (`Return Home`, `Book a Service`).

---

## 8. Copywriting Contract

Tone: **Plain-spoken, practical, trustworthy New Zealand workshop voice.** Zero hype, zero marketing fluff, zero fake OBD hex codes.

### Core Headlines & Primary CTAs

| Slot | Exact Copy |
|---|---|
| **Header Primary CTA** | `Book Now` |
| **Hero Eyebrow** | `ŌTĀHUHU, AUCKLAND · ESTABLISHED 1991` |
| **Hero H1** | `Diesel Repair & Complete Engine Rebuilds` |
| **Hero Subheadline** | `Trusted Auckland diesel mechanics specialising in Toyota Hilux, Toyota HiAce, and Ford Ranger. Honest diagnostics, clean workmanship, and reliable turnaround.` |
| **Hero Primary CTA** | `Book a Service` |
| **Hero Secondary CTA** | `Call 021 0258 3793` |
| **Services Card 1 Title** | `Diesel Repair` |
| **Services Card 1 Copy** | `Accurate fault finding and mechanical repairs for modern and older diesel engines — from fuel injectors and turbochargers to cooling systems and head gaskets.` |
| **Services Card 2 Title** | `Complete Engine Rebuild` |
| **Services Card 2 Copy** | `Full strip-down, precision machining, and OEM-specification reassembly to restore worn, knocking, or overheated diesel engines back to dependable working life.` |
| **Services Secondary Strip** | `Also available: Regular diesel servicing & fault-code diagnostics to keep work utes and vans on the road.` |
| **Booking Primary CTA** | `Request Booking` |
| **Contact Primary CTA** | `Send Message on WhatsApp` |

### Empty, Error, Confirmation & Destructive States

| State | Exact Copy |
|---|---|
| **Empty Reviews (Home)** | `Verified customer reviews will appear here as soon as they are published.` |
| **Empty Reviews (Admin)** | `No customer reviews have been published yet. Generate a one-time invite link from the Review Invites tab to collect verified feedback.` |
| **Empty Bookings (Admin)** | `No bookings match your current filter. Clear your search or switch status tabs to view all requests.` |
| **Booking Validation Error (Inline)** | `Please complete your first name, last name, phone number, and a valid email address before submitting.` |
| **Booking API / Network Error** | `We couldn't save your online booking right now. Please try again in a moment, or call the workshop directly on 021 0258 3793.` |
| **Contact Validation Error (Inline)** | `Please enter your name, phone number, a valid email address, and your message before opening WhatsApp.` |
| **Review Submit API / Network Error** | `We couldn't submit your review right now. Please check your connection and try again.` |
| **Admin Login Failure** | `Incorrect username or password. Please check your credentials and try again.` |
| **Invalid Review Token** | `This review link is invalid or has expired. Please contact Diesel Drive on 021 0258 3793 if you need a new link.` |
| **Used Review Token** | `Thank you — feedback has already been submitted with this link.` |
| **Booking Confirmation** | `Booking Request Received — Reference #DD-{id}. We have logged your request and will contact you shortly to confirm your bay time.` |
| **Destructive Action: Delete Booking (Admin)** | Native/inline confirmation before `DELETE /api/bookings/:id`: `"Permanently delete Booking #{id} for {firstName} {lastName}? This cannot be undone."` |
| **Destructive Action: Delete Review (Admin)** | Native/inline confirmation before `DELETE /api/reviews/:id`: `"Permanently remove this review by {name} from the public website? This cannot be undone."` |

---

## 9. Interaction, Accessibility & Responsive Contract

### Responsive Breakpoints
- **Mobile Base:** `375px` – `767px` (1-column grids, stacked hero, mobile drawer nav, `16px` container side padding, zero horizontal overflow).
- **Tablet:** `768px` – `1023px` (desktop 4-link nav active, 2-column service cards and form pairs, stacked hero/contact where needed).
- **Desktop:** `>= 1024px` (full 2-column hero, 3-column vehicle & review grids, 2-column contact layout, `1120px` max container).

### Accessibility Requirements (WCAG 2.1 AA)
- **Skip Link:** Provide a visually hidden `<a href="#app-content" class="skip-link">Skip to main content</a>` that reveals cleanly on `:focus`.
- **Semantic Landmarks:** Single `<header>`, `<nav aria-label="Main navigation">`, `<main id="app-content" tabindex="-1">`, and `<footer>`. Move focus or scroll smoothly to top on SPA route transitions.
- **Keyboard Focus:** Visible focus ring on every interactive control: `outline: 2px solid #CC4900; outline-offset: 2px;` using `:focus-visible`. Never remove outlines.
- **Form Accessibility:** Every `<input>`, `<select>`, and `<textarea>` has an explicit `<label for="...">`, clear `required` indicator, `autocomplete` attributes (`given-name`, `family-name`, `email`, `tel`), and `aria-live="polite"` region for inline form errors and toast notifications.
- **Reduced Motion:** Wrap all CSS transitions and subtle reveal animations in `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; } }`.
- **No Unnecessary Animations:** Remove heavy zoom-in/slide-in scroll choreography (`zoom-in-up`, `fade-in-up` delays) that make content feel sluggish; content renders immediately crisp and readable on load.

---

## 10. Third-Party & CDN Safety Audit

Since `Tool: none` (no shadcn registries), this audit covers all external browser assets and embeds:

| Resource | Endpoint / Origin | Purpose | Safety & Hardening Gate |
|---|---|---|---|
| **Google Fonts** | `https://fonts.googleapis.com` & `https://fonts.gstatic.com` | `Inter` (400, 700) & `Montserrat` (700) | Verified official Google CDN; `preconnect` + `display=swap`; payload trimmed from 12 weights to 3 font files — audited `2026-11-21` |
| **Lucide Icons** | `https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js` | Crisp workshop UI icons | Pinned version (replaces unpinned `@latest`); read-only SVG DOM replacement; no network/telemetry calls — audited `2026-11-21` |
| **Google Maps Embed** | `https://www.google.com/maps/embed?...` | Workshop map on `/contact` | Official Maps embed iframe with `loading="lazy"`, `referrerpolicy="no-referrer-when-downgrade"`, and descriptive `title` attribute — audited `2026-11-21` |
| **WhatsApp Handoff** | `https://wa.me/642102583793?text=...` | Optional post-booking & contact handoff | Plain external `<a>` link with `target="_blank" rel="noopener noreferrer"` — audited `2026-11-21` |
| **RandomUser Avatars** | `https://randomuser.me/...` | Legacy dummy review avatars | **REMOVED** from frontend rendering; replaced with zero-dependency local initials circles — audited `2026-11-21` |
