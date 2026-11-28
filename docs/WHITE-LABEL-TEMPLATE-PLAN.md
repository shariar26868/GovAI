# GovAI → Reusable Bangladeshi Govt/Public-Service Site Template

R&D notes and a phased plan for turning the current GovAI codebase (today, a single
hardcoded "GovAI / Bangladesh" product) into a base template that many Bangladeshi
government-managed or public-service sites can each re-skin: their own logo, name,
color identity, cultural content, and service catalogue, without forking the code.

Read [UI-NOTES.md](UI-NOTES.md) first for frontend file/line references — this
document builds on it and does not repeat page-by-page detail. Code facts in §2 and
§4 were last re-verified against the code on 2026-11-28; line numbers drift, so
re-check before acting on one.

## 1. Why "relevance" has to come first

A government/public-service site reads as legitimate to a Bangladeshi citizen through
a specific, narrow set of cues: a known ministry/department name and emblem (or the
national emblem for a general portal), a sober official color palette (one restrained
official color — usually a deep green — on a light, quiet base, not consumer-app
gradients), Bengali-first copy with correct register (formal "আপনি", no casual slang),
and visible sourcing/citation of claims (exactly what GovAI's "সূত্র/source" chips
already do). Any template aimed at "many govt-managed sites" has to let each
deployment change the *skin and content* while keeping these legitimacy cues intact —
it should be harder to produce an unofficial-looking result, not easier. That
constrains the plan below: this is not a generic SaaS white-label (arbitrary
fonts/garish colors/any logo shape), it's a constrained theming system with a
government-appropriate design system as the default and guardrails around what a
deployment can change.

A second constraint follows from the goal itself: every target deployment is
**Bangladeshi**. So "make it configurable" applies to what differs between one
Bangladeshi site and another (name, ministry, service list, local content, accent
color), not to what is the same for all of them (country, national ID/phone formats,
administrative divisions, the national-politics boundary on the AI). §2.1 sorts the
hardcoded assumptions along exactly that line, and the phases only parameterize the
first group.

## 1.5 Visual direction — light theme, govt-cultural, america.gov-adjacent

Decided (2026-11-28): the target look is a **light theme** with Bangladeshi
govt/cultural visual cues, broadly in the direction of
[america.gov](https://america.gov/) rather than the app's current look. This section
records what was actually observed on america.gov so every session can work from the
same reference instead of re-deriving it. Re-checked live in a browser on 2026-11-28
at 1024px and 375px, with values read from computed styles rather than estimated
from screenshots; it corrects a few details from the first pass (hero panel color,
exact accent, which serif cut is used, and sections the first pass missed).

**What america.gov does, concretely:**
- **Background**: pure white (`#FFFFFF`) page. The hero sits inside a large
  rounded panel (`border-radius: 48px`, inset ~32px from the viewport edges on
  desktop) filled with a **neutral** light grey, `rgb(247,247,247)` (`#F7F7F7`) —
  not warm, not a tint of the brand color. The panel holds the header too, so
  header + hero read as one soft card.
- **Ink/text color**: one near-black navy, `rgb(0,12,31)` (`#000C1F`), for all
  body and heading text. Secondary text (the hero subhead, the banner) is the same
  ink at **65% opacity** rather than a separate grey — one hue, two strengths.
- **Accent/CTA color**: navy `rgb(0,38,100)` (`#002664`), used only on pill-shaped
  controls (the "Menu" button, `border-radius: 40px`, 44px high; the circular
  48px "Send message" button). Links are not accent-colored — they stay ink with an
  underline.
- **Typography pairing**: serif **"Rhymes Text"** at weight 400 (fallback
  `Times New Roman`) for the hero headline ("Hello, America", 96px, line-height 1,
  letter-spacing −0.06em) and for section headings ("More coming in 2027", ~57px).
  Sans **"Helvetica Now Text/Display"** (fallback Arial) for everything else,
  including the smaller feature headings (28px / weight 500). Only weights 400 and
  500 are loaded — no bold anywhere. The serif is what reads
  "institutional/editorial" rather than "startup app"; the sans keeps body copy
  and UI chrome legible and modern.
- **Official-site banner**: a slim strip above everything, 12px text in 65% ink,
  reading "An official website of the United States government" with an (i)
  disclosure icon — the US Web Design System's standard authenticity banner. A
  Bangladeshi equivalent (e.g. "এটি বাংলাদেশ সরকারের একটি দাপ্তরিক ওয়েবসাইট" with the
  same disclosure pattern) is a direct, low-risk translation and reinforces exactly
  the "official source" legitimacy cue called out in §1.
- **Header**: small flag + serif wordmark ("America.gov") on the left, a single
  navy "Menu" pill on the right. No multi-row navigation, no crowded top bar; the
  same layout holds at 375px.
- **Hero**: serif headline, one plain-language subhead ("Whatever you need from
  government, start here.", 24px), then one large white pill input (21px text,
  attach/mic icons, navy round send button) overlapping the top edge of a
  full-width photo card. The placeholder **rotates through 10 example questions**
  ("How do I register my new business?", "How do I get a passport for my child?"…)
  and the photo behind it changes with each one, with a pause control for motion.
  The ask box *is* the primary hero element. GovAI's landing page already does
  this (App.jsx:144-163); the rotating, real-life example questions are the part
  worth adding.
- **One-line promise under the hero**: "uses AI to get simple answers only from
  official government sources. It's free to use, never includes ads, and keeps
  your privacy protected."
- **Trust/explainer sections below the fold**: four short headline + one-sentence
  blocks, each beside a large rounded-square illustration (448px, e.g. a dark navy
  gradient tile with a padlock for privacy): "29,000 websites into one.", "…keeps
  your data private." ("your conversation disappears when you leave"), "Clear
  answers. Official sources." ("exclusively sourced from federal, state, and local
  websites"), "No app to download." Each has a text link ("Learn about sources").
  Directly reusable for GovAI's source-verification and privacy messaging.
- **Roadmap section**: "More coming in 2027" — a row of mock UI cards for features
  not built yet (apply for a passport and track it, find jobs, update your name
  across agencies). It sets expectations honestly instead of hiding the gaps —
  a good fit for GovAI's disabled "শিগগিরই" items.
- **Persistent ask bar**: after the hero scrolls away, a floating "Ask anything…"
  pill stays docked at the bottom of the viewport.
- **Footer**: the wordmark again at giant serif size, the operating agency's seal
  ("Powered by U.S. General Services Administration"), a laurel-framed line
  ("Every federal agency, working together"), privacy/terms links, a live status
  dot, and a language switcher (English, Français, Español).
- **Overall density**: generous whitespace, large type scale, very few colors
  (white, `#F7F7F7`, ink, navy), one or two photographs, the rest illustration.

**What Bangladeshi government portals do (checked live, 2026-11-28):** america.gov
is the layout reference, but citizens judge "official" by what they already know from
[bangladesh.gov.bd](https://bangladesh.gov.bd/) (the national portal, whose template
the ministry, district and upazila portals share) and [mygov.bd](https://www.mygov.bd/).
What those sites have in common:
- **A green top strip** (`#00A63E` on the national portal) showing today's date in
  Bengali ("২৯ নভেম্বর ২০২৬"), above a white header with the **government seal**
  next to the site name. mygov.bd uses a darker green (`#198754`) for its buttons and
  a navy secondary (`#0C3576`) on the national portal's "আরও" button.
- **Bengali numerals everywhere**, including a statistics strip on the national
  portal: ৫৭ মন্ত্রণালয় ও বিভাগ, ৭২ অধিদপ্তর, ৮ বিভাগ, ৬৪ জেলা, ৫০২ উপজেলা,
  ৪৫৬৮ ইউনিয়ন. The administrative map of the country is part of how these sites
  present themselves.
- **Emergency hotlines** listed prominently: ৩৩৩ (সরকারি তথ্য ও সেবা), ৯৯৯ (জরুরি
  সেবা), ১০২ (ফায়ার সার্ভিস), ১০৯ (নারী ও শিশু নির্যাতন প্রতিরোধ), ১০৩, ১৬১০৭.
- **A floating accessibility button** (right edge, mid-screen) plus "skip to content"
  and "go to accessibility menu" links.
- **Illustration with local life**: mygov.bd's hero is a light line drawing of a
  skyline, a bridge, a rickshaw and a CNG auto-rickshaw over a river, on a pale sky
  gradient. The national portal uses a photo carousel (e.g. Shaheed Minar, the 333
  campaign).
- **Footer conventions**: "সাইটটি শেষ হাল-নাগাদ করা হয়েছে" with a full Bengali date
  and time, and a "পরিকল্পনা এবং বাস্তবায়ন" credit naming the bodies responsible
  (Cabinet Division, a2i, ICT Division logos).
- **Fonts**: Noto Sans Bengali on the national portal, SolaimanLipi on mygov.bd.

These portals are dense (multi-row navigation, carousels, many boxes), which is the
part the america.gov direction deliberately drops. The cues above are the part worth
keeping, because they are what makes a page read as a Bangladeshi government site.

**Translating this to a Bangladeshi govt template (not a copy):**
- Keep white/near-white backgrounds and a single dark ink color as the
  dominant palette — this replaces the current green-tinted, ~200-hex-value
  `App.css` (§2) as the *default* theme, while the token layer in Phase 1
  still allows a deployment to pick its own accent (a given ministry may be
  required to use a specific brand green/maroon — the system should allow
  that, just not require it).
- A single accent color in place of america.gov's navy, used sparingly for the
  CTA/search-send button and links only. Default: the national flag green
  `#006A4E` — it carries the national-color association, and it passes 6.6:1
  against white, so it is safe for both button fills and link text. It must be a
  *token* (§4 Phase 1), not hardcoded, so another deployment can use its own
  ministry color.
- Bengali has no direct "serif vs sans" distinction as culturally loaded as
  Latin type does, but the same *pairing idea* — one distinct, slightly more
  formal display face for H1/H2-scale headlines against a cleaner sans for
  body/UI — gives the same "institutional, not app-like" read without copying
  Latin serif forms onto Bengali text (which can look wrong). Today there is no
  pairing at all: `index.css:2` sets one sans stack (`Inter, "Nirmala UI",
  "Noto Sans Bengali", "Segoe UI", sans-serif`) for everything, and no webfont is
  loaded, so the rendered face depends on the user's OS. Phase 1 decides the
  concrete faces (Noto Serif Bengali display / Noto Sans Bengali body, both
  self-hosted — see §4).
- Don't carry over Latin display-type habits that hurt Bengali: the current
  headings use negative letter-spacing down to `-.065em` (11 declarations, e.g.
  App.css:1543), which crowds conjuncts and vowel signs. Bengali display text
  should sit at `letter-spacing: 0`.
- Add an official-site disclosure strip at the very top of the layout (see
  above) as part of Phase 1, since it is cheap, is a strong legitimacy/cultural
  cue per §1, and every deployment will want some form of it with just the
  wording/ministry name swapped. The nearest thing today is the small in-hero
  "official note" pill (`.official-note`, App.jsx:141 and 514), which is a hero
  eyebrow label, not a site-wide disclosure; keep it as an eyebrow, but drive
  its text from the same config.
- Keep GovAI's existing "সূত্র/source" citation chips and "GovAI ভুল করতে
  পারে" disclaimer — these already do the "clear answers, official sources"
  trust-building job america.gov does with dedicated sections; no need to add
  new sections, just make sure the lighter palette doesn't bury them.
- National/cultural identity markers to design in explicitly: a header slot for
  the **government seal** (configurable per deployment — see §3 "Identity" axis),
  placed the way every Bangladeshi govt portal does it: immediately left of the
  site name, roughly 48-58px, static (never animated), and repeated in the footer
  next to the "পরিকল্পনা ও বাস্তবায়ন" credit. On bangladesh.gov.bd the header logo
  is the seal itself: a white disc with a green ring (`#29A74A`) carrying
  "গণপ্রজাতন্ত্রী বাংলাদেশ" on the upper arc and "সরকার" on the lower arc, two red
  stars at the sides, and a red disc (`#ED1C24`) holding a yellow map of Bangladesh
  (`#FFCB05`). For a government deployment the seal is the default and expected,
  not optional; a ministry or department may add its own logo beside it. The flag
  belongs in the top strip and illustrations, not in place of the seal. The landing hero art already draws
  a small flag in CSS (App.css:264-291), but with off-spec colors (`#24744d`
  field, `#d44d43` disc vs. the official `#006A4E` / `#F42A41`) and only on the
  landing page; Phase 1 should either fix its colors via the fixed national
  tokens or drop it in favour of the header emblem slot.
- Patterns from the re-check worth adopting, each with a Bangladeshi twist:
  - **Rotating example questions** in the ask box, written in plain Bengali about
    everyday tasks (NID correction, birth registration, passport for a child, land
    mutation, union digital centre services). These teach people what to ask
    better than a static placeholder does. Include a pause control
    (`prefers-reduced-motion` stops it by default).
  - **Secondary text as ink at reduced opacity** instead of a separate grey family —
    it's how america.gov stays at two text colors. `--color-ink-muted` can be
    defined that way; check it stays at 4.5:1 or above.
  - **A plain promise under the hero**: free, no ads, answers only from official
    sources, conversation not stored. Only claim what the backend actually does
    (today chat history lives only in the browser tab, and web citations are not
    restricted to official domains — §2, Phase 3).
  - **A "শিগগিরই আসছে" roadmap row** in place of the disabled sidebar items: show
    the planned flows (online application, document locker, notices) as cards
    labeled as coming, not as broken buttons.
  - **Footer with the operating body**: the ministry/division that runs the site
    and its logo (from config), a language switch (বাংলা / English), privacy and
    terms links, and a "last updated" date. Bangladeshi government portals
    conventionally credit the body responsible for the site in the footer.
  - **Persistent ask bar** after the hero scrolls away, docked at the bottom on
    mobile, where most Bangladeshi users will be.
- Cues from the Bangladeshi portals to carry into the template:
  - **Green official strip** with the Bengali date *and* the Bangla calendar date
    (e.g. "১৩ অগ্রহায়ণ ১৪৩৩ বঙ্গাব্দ", computed with Bangladesh's revised 2019
    calendar: Boishakh 1 = 14 April, six 31-day months, then 30-day months with
    Falgun 29/30). It replaces the plain grey banner from the america.gov pattern.
  - **Bangladesh map** with the eight divisions, linked to the administrative-unit
    numbers (counted up in Bengali digits). Use a real outline, e.g. Natural Earth
    1:50m (public domain), never a hand-drawn one; a wrong border is a serious
    error on a government page.
  - **Emergency hotline row** (৯৯৯, ৩৩৩, ১০৯, ১০২) as `tel:` links.
  - **Floating accessibility button** with text size, high contrast and an
    "animations off" switch.
  - **Local-life illustration** in the hero instead of stock photos: paddy field,
    river with a boat and shapla (national flower), a rickshaw on a village road, a
    rising red sun echoing the flag, and the flag itself on a pole.
  - **Cultural motifs used sparingly**: nakshi-kantha running stitch as borders and
    dividers, alpona as corner ornaments, and the six seasons (ষড়ঋতু) with the
    current one highlighted from the Bangla calendar.
  - **Footer**: "পরিকল্পনা ও বাস্তবায়ন" credit for the operating body and the
    "সর্বশেষ হালনাগাদ" date, both from site config.
  - **Bengali only**: no English toggle unless a deployment asks for one (Phase 4).
- Motion: gentle, slow, and always optional. Headline rise and stitch underline on
  load; a sunrise; birds, a rickshaw and a boat crossing slowly; a waving flag;
  pulsing division dots; map lines drawing in; numbers counting up; sections fading
  in on scroll. All of it stops under `prefers-reduced-motion` and through the
  accessibility panel's switch, and content must be fully visible without
  JavaScript.
- A static demo of this direction (landing page only, Bengali, no backend) lives at
  [docs/demo/landing-demo.html](demo/landing-demo.html) for stakeholder review before
  Phase 1. It is a picture of the target, not the implementation: it uses
  placeholder ministry names, a hand-built SVG recreation of the government seal
  (colours sampled from the national portal's logo, map from Natural Earth) that
  must be swapped for the official seal file before any real deployment (§6), and
  loads Google Fonts for convenience where Phase 1 self-hosts them.

This section is the design brief Phase 1 (§4) should implement against. It
does not change the phase plan or its ordering — it specifies *what* the
token layer and brand config in Phase 1 should default to.

## 2. Current state — what's hardcoded today

Verified by reading the code (not assumed):

| Area | Where | Hardcoded today |
|---|---|---|
| Brand name/tagline | [App.jsx](../frontend/src/App.jsx) — `GovAI` appears 25 times on 24 lines (lockups, aria-labels, breadcrumbs, placeholders, body copy); the tagline `বাংলাদেশ সরকারের সেবা সহকারী` 3 times (lines 117, 248, 448). Also [BangladeshGuide.jsx](../frontend/src/BangladeshGuide.jsx):145-150 (3× `GovAI` + tagline), [api.js](../frontend/src/services/api.js):29, [index.html](../frontend/index.html):8, and the AI system prompt ("You are GovAI…", [ai-backend routes.py](../ai-backend/app/api/routes.py):414, 430, 434) | Brand string is typed inline at every usage site, not from one config/constant. The full lockup is copy-pasted 4× (see UI-NOTES "Shared bits") |
| Logo/mark | App.jsx:116, 210, 247, 447, 524 and BangladeshGuide.jsx:146 — `<Icon name="landmark" />` | A single hand-rolled SVG icon ([Icon.jsx](../frontend/src/Icon.jsx), 11 icons total, no icon library) stands in for a logo; no image-logo slot exists |
| Page metadata / favicon | [index.html](../frontend/index.html) | `<title>`, meta description, `theme-color` (`#f8faf8`) all literal, `lang="bn"` fixed. No `<link rel="icon">`; `public/favicon.svg` is the stock Vite logo |
| Color system | [App.css](../frontend/src/App.css), 3,235 lines; [index.css](../frontend/src/index.css), 65 lines | `App.css` uses **no CSS custom properties** — every color is a literal: 197 distinct hex values (312 occurrences) plus 14 `rgb()` values; ~165 distinct colors remain in live (non-dead) rules. `index.css:10-14` declares `--ink`, `--muted`, `--green`, `--line`, `--paper`, but nothing reads them. Changing the palette today means find/replace across the whole file |
| National-symbol art | App.css:170-291 (`.hero-art`, `.art-flag`), rendered at App.jsx:129-139 | CSS-drawn columned building + Bangladesh flag in the landing hero, colors hardcoded |
| Culture/places content | [bangladeshPlaces.js](../frontend/src/data/bangladeshPlaces.js) | ~66KB / 1,046 lines, 80 places, baked into the bundle and rendered by [BangladeshGuide.jsx](../frontend/src/BangladeshGuide.jsx) — this *is* the "culture" page, with no data-source abstraction. Entry points are also hardcoded: route `/explore/bangladesh` (App.jsx:79), the Explore card special-cased by its title string (App.jsx:277, 280), the landing teaser with 4 literal place names (App.jsx:200-205), and the source label chosen by `source.includes('unesco.org')` (BangladeshGuide.jsx:245) |
| Site-specific UI content | App.jsx:10-27 | Suggested questions, Explore topic cards (whose `query` values assume keywords in the backend catalogue), and landing feature cards are JSX constants |
| Service catalogue | [service_catalog.py](../core-backend/app/service_catalog.py), 209 lines, 23 entries | A Python tuple of Bangladesh govt portals (MyGov, e-Passport, NID, BDRIS, BRTA, land, tax, BPSC…) compiled into the backend. MongoDB `services` documents with `is_published: true` are merged on top ([core routes.py](../core-backend/app/api/routes.py):126-171), so the "additional entries from MongoDB" in [README.md](../README.md) is real — but the starter set is code, and the empty-search fallback hard-references the ids `mygov` / `national-portal` plus a Bengali summary string (core routes.py:173-184) |
| AI scope/system prompt | [ai-backend routes.py](../ai-backend/app/api/routes.py) | Scope filter: marker tuples at lines 36-157 (`_FOREIGN_POLITICAL_MARKERS`, `_POLITICAL_MARKERS`, `_CURRENT_UPDATE_MARKERS`, `_GLOBAL_SCOPE_MARKERS`, `_BANGLADESH_MARKERS`), applied in `_is_out_of_scope` (193-207). Refusal text 369-379, disclaimers 384-386 and 510, system prompt 413-465 — one English string that names the assistant, the country, specific Bangladeshi political figures (423-429), and GovAI's product purpose (430-434) |
| "Official source" definition | core routes.py:80-88, ai routes.py:222-236 | There is no official-domain allowlist. Any `https` URL from the catalogue or from the provider's web-search citations is shown as a source chip under the heading "ওয়েব সূত্র ও সেবা পোর্টাল" |
| Language | Whole frontend | Bengali-first, no i18n layer (noted in UI-NOTES.md) — swapping to another locale/dialect means editing every JSX literal. Backend user-facing strings are mixed Bengali/English (e.g. core routes.py:248, ai routes.py:491, 495) |
| Dead code | [VerificationPage.jsx](../frontend/src/VerificationPage.jsx) + `.css` (1,554 lines combined); ~1,050 dead lines inside `App.css` | Unused UI; see UI-NOTES "Known issues". The verification page's backend counterpart (`POST /api/v1/registrations`, [registrations.py](../core-backend/app/registrations.py)) is live code, disabled by config |

Supporting infra already in reasonable shape for multi-deployment (not a rewrite
target): `.env`-driven config (`VITE_API_BASE_URL` as a Docker build arg,
`CORE_ALLOWED_ORIGINS`, Mongo/AI provider keys), Docker Compose + host-level
Nginx/Certbot deploy path, provider fallback logic (Gemini → OpenAI, ai routes.py:467-496)
in the AI backend, and `is_published` gating for service records.

### 2.1 Other Bangladesh-specific assumptions, and which ones actually block a second deployment

The table above covers branding and content. A sweep for locale-type assumptions
(dates, time zones, numerals, phone numbers, addresses, currency, holidays) found the
items below. They fall into three groups, and only the first blocks a second
Bangladeshi deployment:

**Site-specific — blocks a second deployment, must become config:**
- Everything in the §2 table above (brand strings, logo, metadata, palette, hero art,
  places page and its entry points, suggested questions/topic cards, service list,
  AI assistant name and product purpose, disclaimers).
- Map defaults in the guide: center `[23.685, 90.3563]`, zoom 7. Since the 2026-11-29
  guide rebuild they are one pair of constants (`MAP_CENTER`, `MAP_ZOOM`) in
  `frontend/src/content/places.js`. Fine for a national portal; a city-corporation or
  district site would want its own center/zoom. Belongs with the places content in
  Phase 2, not in Phase 1.
- Official-source policy: which domains count as "official" (see the §2 row). A
  single-ministry site will likely want its own domain plus `gov.bd` at most.

**Bangladesh-national — the same for every target deployment, keep fixed:**
- Mobile-number normalization to `+8801[3-9]XXXXXXXX` (registrations.py:34-48).
- Administrative geography: `division` / `district` / `area` fields
  (registrations.py:27-29), the 8-division list and district maps in
  VerificationPage.jsx:73 and 141 (division lists) and 146-186 (district/area maps), and the `division`/`district` fields on every
  place in bangladeshPlaces.js (used by the guide's division chips; the division order
  is `placeDivisions` in `content/places.js`).
- A required `full_name_bangla` field next to `full_name_english` (registrations.py:23-24).
- The foreign-politics/foreign-news boundary on the AI, including the country list
  in `_FOREIGN_POLITICAL_MARKERS`, which is written from Bangladesh's point of view
  (India, Pakistan, …), and the Bengali/Banglish detection heuristic
  (`_is_bengali_message`, ai routes.py:171-179).
- Bangladesh-specific political-fairness guidance in the prompt (ai routes.py:423-429).

These look like "hardcoded Bangladesh" in a grep, but parameterizing them would add
config surface with no deployment that needs it. If the template ever goes outside
Bangladesh, they become Phase 3 work; until then, leave them.

**Operational naming — per deployment, low priority, one trap:**
- Mongo database `govai` (core config.py:11, docker-compose.yml:40-41), Compose user
  `govai_local` (docker-compose.yml:6), FastAPI titles "GovAI Core API" / "GovAI AI
  API" (core main.py:51, ai main.py:9), the Nginx vhost path in
  `deploy/nginx-vhost.conf.template` and README. Internal-only; renaming is cosmetic.
- **Do not rename** the HMAC label `b"govai-phone-lookup-v1"` (registrations.py:79)
  per deployment. It is a cryptographic domain-separation constant, not branding;
  changing it makes existing phone lookups unmatchable.

**Checked and not present (useful to know, not a blocker today):**
- No holiday list, office-hours, fee/currency (৳/BDT) formatting, or address
  formatting anywhere in the code.
- No date is displayed anywhere in the UI (chat messages have no timestamps). The
  backends use UTC throughout (registrations.py:52, 109). The only date logic is the
  "birth date not in the future" check, which compares against the UTC date in both
  the backend (registrations.py:52) and the dead VerificationPage (line 220); for a
  user in Dhaka (UTC+6) a birth date of "today" is rejected between 00:00 and 06:00
  local. Trivial now, but it's the kind of bug the first date-heavy feature will
  multiply.
- Numerals: all four pages now format counts and dates in Bengali (`bnDigits`,
  `formatBnDate` in `src/lib/bnDate.js`, the latter through `Intl` with `bn-BD`); the
  guide was the last one using ASCII digits inside Bengali text, until its 2026-11-29
  rebuild. A non-Bengali deployment would still need a locale decision — see §6.

## 3. What "template-ization" actually requires

Four independent axes of configurability, because a real deployment will need some
combination of them, not all-or-nothing:

1. **Identity** — name, tagline, assistant label, logo image, emblem, favicon,
   accent color, official-banner text, `lang`/locale, meta title/description.
   Cosmetic only; no behavior change.
2. **Content** — the service catalogue (which government services this instance
   surfaces), the "explore/culture" content (bangladeshPlaces-style regional or
   local-government content, including map defaults), and the small UI content
   lists (suggested questions, topic cards, landing feature cards). This is *data*,
   and today it's code.
3. **Scope/policy** — what this site's assistant is focused on (one ministry's
   services vs. all public services), what it is called, and which domains count as
   "official" sources. The national boundary (no foreign politics/news) stays fixed
   per §2.1. Today all of this is one hand-written prompt string.
4. **Deployment** — DB, domain, secrets, hosting. Already solved via `.env` +
   Docker Compose; each tenant just needs its own `.env`/compose project and a value
   for every new config key introduced below.

A single **JSON** "site config" (loaded at build time for the frontend, at startup
for both backends) is the natural seam for axes 1–3: one file per deployment,
checked into that deployment's own repo or mounted at deploy time, read by all three
services. JSON rather than YAML because both Node (Vite config, app code) and Python
read it with the standard library — no new dependency in any of the three services.
Keys are namespaced by axis (`identity`, `content`, `scope`) so Phase 1 can ship the
`identity` block alone and later phases add theirs without reshaping the file.

## 4. Phased plan

### Phase 0 — Cleanup before touching anything (low risk, do first)
- Resolve the verification feature as one unit: `VerificationPage.jsx`/`.css`,
  `createRegistration` in `api.js:52`, and the backend `registrations.py` router
  mounted at core main.py:64. Either delete all of it, or park all of it with a note
  in UI-NOTES saying why. Deleting only the JSX leaves a live (if disabled) API with
  no client; the reverse leaves dead UI. Don't theme dead code either way.
- (Done 2026-11-29: `App.css` was deleted with the guide rebuild, taking its dead layer
  with it; this bullet is kept for the record.) Delete the ~1,050 dead-CSS lines in
  `App.css` identified in UI-NOTES.md, rule by rule (they are interleaved with live rules across lines 1-1444, not one block, and
  some selector lists mix dead and live classes). Fewer lines to convert to tokens
  next. Check the four pages at 375/768/1280px before and after — this step should
  produce no visual change.
- Delete unreferenced scaffold assets (`public/icons.svg`, `src/assets/*`) and the
  unused `arrow` icon; leave `public/favicon.svg` for Phase 1 to replace.

### Phase 1 — Extract a design-token layer and brand config (frontend only)

Phase 1 is four reviewable steps, in this order. Splitting the mechanical refactor
(1a) from the visual change (1b) is the point: 1a is reviewed by "does it still look
the same", 1b by "does it match §1.5", and mixing them makes both unreviewable.

**Status (2026-11-29):** the landing page (`/`) went first, as a vertical slice rather
than in step order, and the chat (`/chat`), Explore (`/explore`) and the travel guide
(`/explore/bangladesh`) followed the same way. Done for all four pages:
- `src/theme/tokens.css` with the 1b defaults below; the old unused `index.css` variables are gone.
- The self-hosted Noto Sans/Serif Bengali fonts.
- `frontend/site.config.json` (identity block) read through `src/config/site.js`.
- The official strip, seal slot, accessibility menu and Bangla calendar as shared components.
- Every page has its own `.jsx`/`.css` with the seal lockup, official strip and
  accessibility menu. `App.css` is gone: the landing, chat and Explore rules left it with
  their rebuilds, and the guide's rebuild (2026-11-29) removed the rest, including the
  old dead layer. The global focus ring in `index.css` now uses `--color-focus`.
- A shared `SiteHeader` component (seal lockup + nav + ask pill + accessibility menu) used
  by the landing, Explore and the guide, which covers most of 1c's `SiteHeader`/`BrandLockup`
  step; the chat keeps its sidebar, and there is no shared footer yet. Explore's topic cards are now data (`serviceTopics` in
  `src/content/services.js`), each a group of the backend's real service categories, and
  "বাংলাদেশ পরিচিতি" is an explicit link to the guide instead of a title-string special case.

Not done yet:
- The `vite.config.js` contrast check and `transformIndexHtml` metadata injection.
- The favicon.
- Swapping the placeholder seal for the official file.

UI-NOTES.md has the details.

**1a. Tokens with today's look.** Create `frontend/src/theme/tokens.css`, imported
first in `main.jsx` (before `index.css`). Replace the five unused variables in
`index.css:10-14` with the tokens below (nothing reads the old names, so there is
nothing to migrate). Replace every color literal in `App.css` and `index.css` with
the nearest token, and set each token's 1a value to the most common current value in
its group, so the result is visually indistinguishable at a glance (not
pixel-identical — collapsing ~165 colors to ~18 is lossy by design). Keep the source
order of rules; some classes are defined twice (e.g. `.workspace-composer-note`,
App.css:1596 and 2456).

Color tokens:

| Token | Role | Replaces today (examples, not exhaustive) | 1b default (§1.5) | Per-deployment? |
|---|---|---|---|---|
| `--color-page` | page background | `#f8faf8` (index.css:4, App.css:817, 974) and the `#f8faf8→#f5f8f3→#f2f6ef` gradients (App.css:104, 1518) | `#ffffff` | no |
| `--color-surface` | cards, panels, inputs, composer | `#fff` backgrounds (18 live uses) | `#ffffff` | no |
| `--color-surface-muted` | hero panel, secondary bands, hover rows | `#f7f9f8`, `#f5f8f6`, `#edf1e8`, `#edf2ee`, `#eaf2e9`, `#edf5ee` | `#f6f5f2` (america.gov's hero panel is neutral `#F7F7F7`; a slightly warm off-white is a deliberate choice so the page reads less clinical next to the green accent) | no |
| `--color-ink` | headings and body text | `#203c2e`, `#202e27`, `#23332d`, `#263b2f`, `#293d30`, `#34443a`, `#35473b`, `#3c4b42` | `#101a15` (near-black, faint green cast to sit with the accent) | no |
| `--color-ink-muted` | secondary text, captions, hints | `#64746a`, `#66776c`, `#718274`, `#7a857e`, `#829087`, `#8a938c`, `#94a098` | `#56625c` (6.4:1 on white) | no |
| `--color-ink-inverse` | text/icons on accent fills | `#fff` as `color:` | `#ffffff` | no |
| `--color-accent` | primary CTA fill (send button, primary buttons), links | `#1b6545` (App.css:344 `.send-button`), `#066d4f`, `#17684d`, `#087c5a`, `#168062` | `#006a4e` | **yes** |
| `--color-accent-strong` | accent hover/pressed | `#124e34` | `#004d38` | **yes** |
| `--color-accent-soft` | tinted icon tiles, brand-mark background, selected states | `#e8f1e8` (App.css:31 `.brand-mark`), `#dfeade`, `#d4e4d4`, `#e3ebe0` | `#e6f0ec` | **yes** |
| `--color-border` | hairlines, card borders, dividers | `#e5ece7`, `#e8eeea`, `#dfe8df`, `#e9eeeb`, `#eeefec`, `#e3ebe5` | `#e3e5e2` | no |
| `--color-border-strong` | input outlines, emphasized borders | `#829a85`, `#9ab8a0`, `#859b88`, `#8da18d`, `#c9d9cc`, `#bbd5c4` | `#7b857f` (3.8:1, meets 3:1 for UI boundaries) | no |
| `--color-focus` | focus ring | `#91c9ac` (index.css:51, 1.9:1 — fails) | `var(--color-accent)` | follows accent |
| `--color-danger` | inline error text | `#a2493a` (App.css:2488 `.chat-inline-error`) | `#b3261e` | no |
| `--color-flag-green` / `--color-flag-red` | national flag/emblem art only | `#24744d`, `#d44d43` (App.css:279, 289) | `#006a4e` / `#f42a41` | no — national symbol |
| `--shadow-sm` / `--shadow-md` / `--shadow-overlay` | elevation | `rgb(34 54 38 / 4–9%)`, `rgb(82 133 94 / 9–11%)`, `rgb(22 53 34 / 42%)` | neutral equivalents of the same strengths | no |

Type and shape tokens:

| Token | Replaces today | Default |
|---|---|---|
| `--font-sans` | the `index.css:2` stack | `"Noto Sans Bengali", "Nirmala UI", system-ui, sans-serif` |
| `--font-display` | nothing (new) | `"Noto Serif Bengali", var(--font-sans)` — `h1`/`h2` only, applied in 1b |
| `--weight-body` / `--weight-ui` / `--weight-heading` | 400; the spread of 600/620/630/640; 650/670/680/700 | 400 / 600 / 650 |
| `--tracking-display` | negative letter-spacing on headings (11 declarations, `-.04em` to `-.065em`) | `0` (applied in 1b; keep the current values in 1a) |
| `--text-display`, `--text-h1`, `--text-h2`, `--text-h3`, `--text-body`, `--text-small`, `--text-caption` | ~30 distinct `font-size` values; e.g. landing h1 `clamp(42px, 6vw, 68px)` (App.css:1541), chat/explore h1 `clamp(36px, 4vw, 48px)` (App.css:2386) | map each existing value to the nearest step |
| `--radius-sm` / `--radius-md` / `--radius-lg` / `--radius-pill` | `4–7px` / `8–11px` / `12–18px` / pill shapes; leave `50%` circles as literals | `6px` / `10px` / `14px` / `999px` |

Deliberately **not** tokenized in Phase 1: spacing, widths and breakpoints. They
don't vary between deployments (only the default look changes, once, in 1b), and
tokenizing ~2,700 lines of layout values is a large diff with no re-skinning payoff.

**1b. Flip the defaults to §1.5.** Change the token values to the "1b default"
column, load the two fonts, set `--tracking-display: 0`, and apply `--font-display`
to `h1`/`h2`. Self-host the fonts (e.g. the `@fontsource-variable/noto-sans-bengali`
and `…/noto-serif-bengali` packages) rather than loading Google Fonts: no
third-party request on a govt site, and it works on networks that block or throttle
Google. Variable fonts also make the fractional weights render as written. Expect to
touch layout rules too (hero spacing, density) to reach the reference's whitespace —
that is the one place Phase 1 is a design change rather than a refactor, so review it
against §1.5 with screenshots of all four pages at 375/768/1280px.

**1c. Site config and a shared header.** Add `frontend/site.config.json` (the
`identity` block of the §3 config), read by both app code (JSON import) and
`vite.config.js` (via `fs`), with its path overridable by a `SITE_CONFIG` env var /
Docker build arg so a deployment can supply its own file without editing the repo.
Shape:

```json
{
  "identity": {
    "name": "GovAI",
    "tagline": "বাংলাদেশ সরকারের সেবা সহকারী",
    "assistantLabel": "সরকারি সেবা সহকারী",
    "footerLine": "বাংলাদেশের মানুষের জন্য সরকারি সেবার সহজ ঠিকানা",
    "heroEyebrow": "বাংলাদেশের সরকারি সেবার তথ্য",
    "logo": null,
    "emblem": null,
    "favicon": "/favicon.svg",
    "officialBanner": { "text": "এটি বাংলাদেশ সরকারের একটি দাপ্তরিক ওয়েবসাইট" },
    "locale": "bn-BD",
    "meta": {
      "title": "GovAI — সরকারি সেবার সহজ ঠিকানা",
      "description": "বাংলাদেশের সরকারি সেবা খুঁজুন, প্রয়োজনীয় তথ্য জানুন, আর পরবর্তী পদক্ষেপ বুঝে নিন।"
    },
    "theme": { "accent": "#006a4e", "accentStrong": "#004d38", "accentSoft": "#e6f0ec" }
  }
}
```

- `logo: null` keeps the current `landmark` glyph as the fallback mark, so a
  deployment without a custom mark still gets a sane header. `emblem` is the
  government seal (§1.5): government deployments set it to the official seal file,
  and only a non-government public-service deployment would set it to `null`.
- `theme` may set only the three accent tokens. That is the guardrail from §1:
  a deployment changes its accent, not the ink, surfaces or fonts. A build-time check
  in `vite.config.js` should fail the build if `accent` is below 4.5:1 against white
  (it is used for link text) or `accentSoft` below 1.1:1 (too close to be visible).
  The values are written onto `:root` by a small `<style>` block that the same
  `transformIndexHtml` hook injects, so there is no flash of the default accent.
- The same hook fills `<title>`, the meta description, `theme-color` (from
  `--color-page`), `lang` (from `locale`), and adds the missing
  `<link rel="icon">`.
- Extract one `BrandLockup` component (mark + name + tagline) and one `SiteHeader`
  that the four pages use, replacing the four copy-pasted lockups (App.jsx:115-118,
  246-249, 446-449; BangladeshGuide.jsx:145-148). Do this *before* wiring config, so
  the config is imported in one place instead of four. Then replace the remaining
  inline `GovAI`/tagline literals (aria-labels, placeholders, breadcrumbs, footer,
  assistant label, `api.js:29`) with `identity.name` and friends. Leave body copy that
  merely mentions the product name to the same treatment; leave Bangladesh-national
  copy (§2.1) alone.

**1d. Official banner, emblem slot, favicon.** Add `OfficialBanner` rendered once
above `<Routes>` in `AppRoutes`, driven by `identity.officialBanner` (null hides it),
and the emblem slot inside `BrandLockup`. Note `.chat-workspace` is sized to
`100dvh` (App.css:2089-2094); a banner above it will push the composer off-screen
unless the workspace height accounts for it. Replace the Vite `favicon.svg` with a
neutral default mark. Either recolor the hero flag art with the national tokens or
remove it in favour of the header emblem (§1.5).

Done for Phase 1 means: changing only `site.config.json` produces a differently
named, differently accented site with its own banner text, title and favicon, and
`grep -rn GovAI frontend/src` finds no user-facing literals outside the default
config.

### Phase 2 — Make content data, not code
- Move `SERVICE_CATALOG` from a Python literal to a config/data file (JSON, the
  `content.services` block, or a seed collection in Mongo, consistent with how
  "additional" entries already work) so a new deployment supplies its own service
  list without touching backend code. Replace the hardcoded `mygov` /
  `national-portal` fallback (core routes.py:173-184) with a config field naming the
  fallback directory entries, since a deployment's list may not contain those ids.
- Move the frontend content lists (suggested questions, Explore topic cards, landing
  feature cards, App.jsx:10-27) into `content` too. The topic cards' `query` values
  only work if the catalogue has matching keywords — e.g. the "সুযোগ ও বৃত্তি" card
  searches `বৃত্তি`, which no starter-catalogue entry contains, so without Mongo
  entries it falls through to the fallback rows. Ship each deployment's topics and
  services together for that reason.
- Same treatment for `bangladeshPlaces.js`: either (a) make the "explore/culture"
  page generic over a places-data file a deployment provides, or (b) make the
  whole page optional/pluggable for deployments that aren't about tourism at all
  (e.g., a single-ministry portal has no use for a 66KB places dataset). Either way,
  hide the landing teaser, Explore's guide card and the route when the page is off (the
  old title-string special case on Explore's topic card is gone since the 2026-11-28
  Explore rebuild; the guide is now an explicit link). Decide
  (a) vs (b) with the first real second-deployment use case in hand, not
  speculatively. The 2026-11-29 guide rebuild already split the page from its content:
  `frontend/src/content/places.js` holds the map center/zoom, the division order, the
  place families (which map the data's free-text `type` strings to eight filter groups)
  and the source labels (derived from the URL's host, no more `unesco.org` substring
  check). For (a), a deployment would supply that file and its places data together.

### Phase 3 — Parameterize the site-specific part of AI scope/policy
- Split the system prompt (ai routes.py:413-465) into a fixed national part (scope
  boundary, political even-handedness, source discipline, no-ID-numbers rule) and a
  per-site part filled from the `scope` config: assistant name, the site's purpose
  and focus (e.g. "land services from the Ministry of Land" vs. "all public
  services"), and whether general non-government questions are in scope at all. The
  fixed part is the same across all Bangladeshi deployments — §2.1 explains why the
  country name and `_BANGLADESH_MARKERS` do *not* need to be parameters.
- Add an official-domain allowlist to `scope` (e.g. `["gov.bd", "mygov.bd"]`) and
  apply it where sources are accepted (core routes.py:80-88, ai routes.py:222-236), or
  at least label non-allowlisted web citations differently from official ones. Today
  any `https` citation is shown as an official-looking source chip.
- Move refusal and disclaimer strings (ai routes.py:369-388, 510) into the same
  config, since they name the scope in user-facing language.

### Phase 4 — i18n (only if a non-Bengali deployment is actually needed)
- Don't build a full i18n layer speculatively. If/when a deployment needs English or
  another locale, extract JSX literals into a strings table at that point — doing it
  now, for a single real locale, is premature per the project's own conventions.

### Phase 5 — Deployment packaging
- One `.env` + one `site.config.json` per tenant; document the minimal set of values
  a new deployment must supply (identity block, logo/emblem files, service list,
  topic cards, scope block, official domains) as a checklist/template file, e.g.
  `docs/NEW-DEPLOYMENT-CHECKLIST.md`. Include the operational names from §2.1 (DB
  name, vhost path) and the warning not to change the HMAC label.
- Decide multi-tenant hosting model (one Docker Compose stack per site vs. one stack
  serving multiple configs by request host) — out of scope for this note; revisit
  once 2-3 real deployments are lined up, since the right answer depends on how many
  and how similar they are. Note that the Phase 1 design (config read at build time)
  assumes one build per site; the by-host model would need runtime config instead.

## 5. Suggested order of attack

Phase 0 first (small, no visual change, shrinks Phase 1's diff). Then Phase 1 (tokens
+ brand config) ships the most visible win for least risk — it's the one every future
"new gov site" deployment needs regardless of how later phases shake out — in the
1a → 1b → 1c → 1d order above. Phases 2-3 should wait for a second concrete
deployment brief (a real ministry/service name, a real service list) so the
abstraction is shaped by an actual second case instead of guessed in the abstract.

## 6. Open questions to resolve with stakeholders before Phase 2+

- Is the target "one codebase, many independent deployments" (separate DB, separate
  domain, separate `.env` per site — what the current Docker/Nginx setup already
  assumes) or "one deployment, multiple sites by host/tenant"? This changes the
  config-loading design significantly (build-time config vs. runtime, see Phase 5).
- Does every deployment need its own AI backend/provider keys and billing, or is
  the AI backend meant to be shared/central across sites? (Current `.env` structure
  assumes one AI backend per Core backend.)
- Who owns the "culture/explore" content per deployment — is it always tourism-style
  place data, or should it generalize to "local info relevant to this department"
  (e.g., a city corporation site might want ward/neighborhood data instead of
  national tourist sites)?
- Is there a mandated identity standard (emblem usage rules, required colors or
  fonts, required footer elements) for Bangladeshi govt websites that a deployment
  must follow? If so, it should set the §4 token defaults and guardrails instead of
  the america.gov-derived ones, and the official-banner wording should come from it.
- Which government seal artwork can the template ship by default, and under what
  usage rules (minimum size, clear space, whether a non-ministry operator may
  display it)? Phase 1d needs the official vector file from the issuing authority.
  The demo's hand-built recreation is only for the presentation and must not ship.
- Should a deployment be allowed to turn off the national scope boundary on the AI,
  or to restrict the assistant to its own ministry's services only? (Phase 3 assumes
  the boundary is fixed and focus is configurable.)
- Which domains count as "official" for source chips — `gov.bd` only, or also
  semi-government portals such as `mygov.bd` and specific `.org.bd` bodies? Needed
  for the Phase 3 allowlist.
- Numerals and dates: should Bengali UI render numbers in Bengali digits (০-৯) via
  `Intl` with `bn-BD`, and will any deployment need the Bengali calendar (বঙ্গাব্দ)
  alongside Gregorian? Not needed today (§2.1), but the first feature showing fees,
  deadlines or office hours will force it.
- Keep or delete the verification/registration feature (Phase 0)? It's the one
  piece that would collect personal data, so the answer may depend on whether any
  planned deployment needs an in-platform application flow.
