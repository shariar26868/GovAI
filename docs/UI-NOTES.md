# GovAI Frontend — UI Notes

Living reference for anyone (or any session) working on `frontend/`. Update this file whenever the UI structure, dead code, or known issues change — don't let it go stale.

See also [WHITE-LABEL-TEMPLATE-PLAN.md](WHITE-LABEL-TEMPLATE-PLAN.md) for the plan to turn this codebase into a reusable base for other Bangladeshi govt/public-service sites (branding, color tokens, content, AI scope).

Last verified against the code: 2026-11-28 (branch `features/improvement-on-UI-UX`). Line numbers below are from that pass.

## Stack

- React 19 + Vite 8, React Router 7, `react-markdown`, Leaflet (map on the travel guide page). Lint is `oxlint`; there is no test runner or type-checker in `frontend/package.json`.
- Bengali-first copy, hardcoded strings throughout — no i18n layer. A few English UI words are mixed in on purpose ("Explore", "Explore Bangladesh").
- Two stylesheets, both global, plain class selectors, no CSS modules/Tailwind:
  - [frontend/src/index.css](../frontend/src/index.css) (65 lines, imported by `main.jsx`) — `:root` font stack, base colors, resets, focus ring, `.visually-hidden`. It already declares five custom properties (`--ink`, `--muted`, `--green`, `--line`, `--paper`, lines 10-14), **but nothing uses them** — `App.css` has zero `var(--…)` references.
  - [frontend/src/App.css](../frontend/src/App.css) (3,235 lines, imported by `App.jsx`) — everything else.
- Fonts: `index.css:2` sets `Inter, "Nirmala UI", "Noto Sans Bengali", "Segoe UI", sans-serif`, but no webfont is loaded anywhere (no `@font-face`, no `<link>`), so the face a user actually sees is whatever their OS has — Nirmala UI on Windows, the system Bengali fallback (e.g. Kohinoor Bangla / Noto via Android) elsewhere. The only other `font-family` in `App.css` is `inherit` (line 3123). The CSS uses fractional weights (`620`, `630`, `650`, `680`…, ~30 declarations) that only render as written with a variable font; with system fonts they snap to 600/700.

## Pages

Routes are declared in `AppRoutes` ([App.jsx:69-96](../frontend/src/App.jsx:69)); three of the four page components live in [frontend/src/App.jsx](../frontend/src/App.jsx) (601 lines):

1. **LandingPage** (`/`, App.jsx:99-216) — CSS-drawn hero art (sun, hills, a columned building and a small Bangladesh flag, App.css:170-291), "হ্যালো, বাংলাদেশ" headline, inline question box that hands off to `/chat` via router state, three feature cards, an "Explore Bangladesh" teaser strip with four hardcoded place names (App.jsx:200-205) that duplicate entries in the places data file.
2. **ExplorePage** (`/explore`, App.jsx:218-343) — search box, 5-card topic grid, popular/searched services list from `getServices`. The fifth card ("বাংলাদেশ পরিচিতি") is special-cased **by matching its Bengali title string** (App.jsx:277, 280) to navigate to the guide instead of searching — renaming that title silently breaks the link.
3. **BangladeshGuide** (`/explore/bangladesh`, lazy-loaded) — [frontend/src/BangladeshGuide.jsx](../frontend/src/BangladeshGuide.jsx) (259 lines). Leaflet map (OSM tiles, centered at `[23.685, 90.3563]` zoom 7, lines 66 and 107) + division/type filters + place list + detail panel with Google Maps directions and OSM links. Data from [frontend/src/data/bangladeshPlaces.js](../frontend/src/data/bangladeshPlaces.js) (1,046 lines / ~66KB, 80 places across all 8 divisions).
4. **ChatPage** (`/chat`, App.jsx:345-593) — ChatGPT-style workspace: collapsible sidebar with in-memory conversation history (lost on reload; nothing is persisted), markdown-rendered assistant messages, source-link chips, a per-answer disclaimer from the API, suggested-question pills, and three disabled "শিগগিরই" (coming soon) nav items.

Shared bits:
- [frontend/src/Icon.jsx](../frontend/src/Icon.jsx) — 11 inline SVG icons, hand-rolled, no icon library. `arrow` is defined but unused. An unknown `name` silently falls back to the `check` glyph (line 29), so a typo renders a checkmark instead of failing.
- [frontend/src/services/api.js](../frontend/src/services/api.js) — `getServices`, `sendQuestion`, and `createRegistration` (the last is used only by the dead `VerificationPage`). User-facing error strings are Bengali and live here, not in the components.
- The brand lockup (landmark icon + "GovAI" + "বাংলাদেশ সরকারের সেবা সহকারী") is copy-pasted four times — Landing header (App.jsx:115-118), Explore topbar (246-249), Chat sidebar (446-449), Guide topbar (BangladeshGuide.jsx:145-148) — plus a smaller variant in the landing footer (App.jsx:210) and the assistant message label (App.jsx:523-526). The breadcrumb and "অতিথি মোড" (guest mode) pill are likewise duplicated across Explore/Chat/Guide. There is no shared `<Header>` component.

## Known issues / cleanup candidates

- **Dead code — verification flow**: [frontend/src/VerificationPage.jsx](../frontend/src/VerificationPage.jsx) (511 lines) + [frontend/src/VerificationPage.css](../frontend/src/VerificationPage.css) (1,043 lines) are unused — nothing imports them, and there is no `/verification` route (the catch-all at App.jsx:94 redirects it home, as the root `README.md` says). It is not frontend-only, though: it is the UI half of a feature whose backend half is live — `createRegistration` in `api.js:52`, and `POST /api/v1/registrations` in [core-backend/app/registrations.py](../core-backend/app/registrations.py), mounted unconditionally in `core-backend/app/main.py:64` and gated only by `CORE_REGISTRATION_ENABLED=false`. Decide delete-vs-park for all three pieces together, not just the JSX.
- **Dead code — scaffold assets**: [frontend/public/favicon.svg](../frontend/public/favicon.svg) is the stock Vite logo, and `index.html` has no `<link rel="icon">` at all, so deployments currently ship no real favicon. `public/icons.svg` and `src/assets/{hero.png,react.svg,vite.svg}` are referenced nowhere.
- **Legacy CSS bloat**: ~1,050 lines across ~135 rules in `App.css` match no class in current JSX — leftovers from an earlier landing-page design. They are **not** one contiguous block at the top; they are interleaved with live rules throughout lines 1-1444 (largest dead runs: 52-132, 594-671, 795-1135, 1290-1329, 1354-1390, 1408-1444), and some live inside media queries. Examples: `.site-shell`, `.site-header`, `.header-nav`, `.hero`, `.welcome-content`, `.chat-area`, `.composer-note`, `.chat-error`, `.suggestions`, `.topic-card`, `.topic-grid`, `.trust-section`, `.services-section`, `.discover-section`, `.privacy-section`, `.journey-section`, `.application-section`, `.support-section`, `.feature-heading`, `.text-link`, `.verification-label-short`. Delete rule-by-rule, not by line range: some selector lists mix dead and live classes (e.g. `.topic-icon, .support-icon` at line 784 — `.topic-icon` is live). Classes built dynamically must not be mistaken for dead: `message-${role}` (App.jsx:521) and the Leaflet marker classes injected as HTML strings (BangladeshGuide.jsx:23-24).
- **Colors**: every color in `App.css` is a literal — 197 distinct hex values (312 occurrences) plus 14 distinct `rgb()/rgba()` values. Excluding the dead rules above, live rules still use ~165 distinct colors, 86 of them for `color:` alone, mostly near-duplicate greens/grey-greens (`#34443a`, `#35473b`, `#3c4b42`, `#293d30`…). See the plan doc §4 Phase 1 for the proposed token mapping.
- **Contrast**: several secondary-text greys fail WCAG AA (4.5:1) on the white/`#f8faf8` surfaces they sit on — `#94a098` (2.7:1), `#8a938c` (3.2:1), `#829087` (3.3:1), `#7a857e` (3.8:1), and the unused `--muted` `#78837d` (3.9:1); 8 `color:` declarations use one of these. The global focus ring `#91c9ac` (index.css:51) is 1.9:1 against white, below the 3:1 needed for a visible focus indicator. For a govt site, accessibility is a compliance point, not polish.
- **Duplicate selectors**: some classes are defined more than once at top level (e.g. `.workspace-composer-note` at App.css:1596 and 2456), so later rules silently override earlier ones. Keep source order intact when converting to tokens.
- **Bengali typography**: 11 declarations use negative `letter-spacing` (down to `-.065em` on the landing `h1`, App.css:1543). Tight tracking is a Latin display habit; on Bengali it crowds conjuncts and vowel signs. Worth checking visually on real devices.
- **Numerals**: counts are rendered with ASCII digits inside Bengali text (e.g. `{filteredPlaces.length}টি দর্শনীয় স্থান`, BangladeshGuide.jsx:196). Nothing uses `toLocaleString`/`Intl`, so there is no Bengali-numeral (০-৯) formatting anywhere.
- **Stale API parameter**: `ExplorePage` calls `getServices({ limit: 12, … })` (App.jsx:227) but `getServices` only reads `q` and `category` (api.js:3) — `limit` is dropped. It's harmless only because the backend also defaults to 12.
- **Responsive coverage**: 9 media-query blocks — `max-width: 760px` ×3, `430px` ×3, `560px` ×1, `min-width: 1500px` ×1, `prefers-reduced-motion` ×1. There is nothing between 760px and 1500px, so tablets and small laptops (768-1280px) get the desktop layout unadjusted. Check them before assuming coverage is enough.
- Icons are a hand-rolled 11-entry object in `Icon.jsx`; adding a new icon means editing that file directly (no library, no codegen).

## How to use this file

- Before giving or acting on UI feedback, re-read this file and verify against current code (file paths/line numbers can drift) — don't trust it blindly.
- When you fix or change something listed above, update or remove that entry in the same change.
- When you find a new UI issue worth flagging across sessions, add it here rather than only mentioning it in chat.
