# GovAI Frontend — UI Notes

Living reference for anyone (or any session) working on `frontend/`. Update this file whenever the UI structure, dead code, or known issues change — don't let it go stale.

## Stack

- React 18 + Vite, React Router, `react-markdown`, Leaflet (map on the travel guide page).
- Bengali-first copy, hardcoded strings throughout — no i18n layer.
- Single global stylesheet: [frontend/src/App.css](../frontend/src/App.css) (~3,235 lines), plain class selectors, no CSS modules/Tailwind.

## Pages

All route components live in [frontend/src/App.jsx](../frontend/src/App.jsx) (~600 lines):

1. **LandingPage** (`/`) — hero with Bengali headline, inline question box, feature cards, "Explore Bangladesh" teaser strip.
2. **ExplorePage** (`/explore`) — search box, 5-card topic grid, popular/searched services list from `getServices` API.
3. **BangladeshGuide** (`/explore/bangladesh`, lazy-loaded) — [frontend/src/BangladeshGuide.jsx](../frontend/src/BangladeshGuide.jsx). Leaflet map + filterable place list + detail panel, data from [frontend/src/data/bangladeshPlaces.js](../frontend/src/data/bangladeshPlaces.js) (66KB static file).
4. **ChatPage** (`/chat`) — ChatGPT-style workspace: collapsible sidebar with conversation history, markdown-rendered assistant messages, source-link chips, suggested-question pills.

Shared bits:
- [frontend/src/Icon.jsx](../frontend/src/Icon.jsx) — 11 inline SVG icons, hand-rolled, no icon library.
- Brand/header block, topbar breadcrumb, and "guest mode" pill are duplicated near-verbatim across Landing/Explore/Chat/Guide instead of a shared `<Header>` component.

## Known issues / cleanup candidates

- **Dead code**: [frontend/src/VerificationPage.jsx](../frontend/src/VerificationPage.jsx) (511 lines) + [frontend/src/VerificationPage.css](../frontend/src/VerificationPage.css) (1,043 lines) are unused — nothing imports them, and `/verification` just redirects home (per root `README.md`). Safe to delete unless it's being kept for a future flow.
- **Legacy CSS bloat**: roughly the first ~1,000 lines of `App.css` (`.site-shell`, `.site-header`, `.header-nav`, `.hero`, `.welcome-content`, `.trust-section`, `.services-section`, `.discover-section`, `.journey-section`, `.application-section`, `.support-section`, `.topic-grid`, `.text-link`, `.verification-label-short`, etc.) have no matching class anywhere in current JSX — leftovers from an earlier landing-page design, predating the Bengali chat-first redesign.
- **Responsive coverage**: only 9 media-query blocks in the whole stylesheet (`760px`, `430px`, `560px`, one `1500px`, one `prefers-reduced-motion`). Check tablet breakpoints specifically before assuming coverage is adequate.
- Icons are a hand-rolled 11-entry object in `Icon.jsx`; adding a new icon means editing that file directly (no library, no codegen).

## How to use this file

- Before giving or acting on UI feedback, re-read this file and verify against current code (file paths/line numbers can drift) — don't trust it blindly.
- When you fix or change something listed above, update or remove that entry in the same change.
- When you find a new UI issue worth flagging across sessions, add it here rather than only mentioning it in chat.
