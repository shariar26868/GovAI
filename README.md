# GovAI

GovAI is a Bengali-first government-service directory starter with a separate React frontend, a FastAPI Core API, a private FastAPI AI API, and MongoDB.

## Project layout

- `frontend/` - React and Vite user interface.
- `core-backend/` - public catalogue API, MongoDB access, and the private AI-service client.
- `ai-backend/` - internal, token-protected Gemini/OpenAI adapter and service-source retriever. It is not published to the host network.
- `docker-compose.yml` - local MongoDB and application services.

## Run locally with Docker

1. Copy `.env.example` to `.env` and replace the local-only MongoDB password and AI service token. Keep `REGISTRATION_ENABLED=false`; no registration encryption key is needed for the current release.
2. Configure one or both AI providers in `.env`: `GEMINI_API_KEY` (generation model `GEMINI_MODEL`, embedding model `GEMINI_EMBEDDING_MODEL`) and/or `OPENAI_API_KEY` (model `OPENAI_MODEL`). `GENERATION_PROVIDER_ORDER` selects generation fallback order (default `gemini,openai`); `EMBEDDING_PROVIDER` is currently `gemini` or `none` (none uses lexical retrieval); `WEB_SEARCH_PROVIDER_ORDER` independently selects providers for current-information searches (it may be empty to disable web search). Only configured providers are used. Keep keys in this ignored file-never put them in React/Vite variables, commit them, or send them in chat. Provider API billing and quotas apply independently.
3. Do not use example/local credentials outside local development.
4. From the project root, run:

   ```powershell
   docker compose up --build
   ```

5. Open `http://localhost:5173`. The Core API documentation is at `http://localhost:8000/docs`.
6. Stop the services with `Ctrl+C`; run `docker compose down` to stop and remove the containers. MongoDB data remains in its named volume.

The UI connects to the Core API and shows a clear empty state until verified services have been added to the `services` collection. Every public record must have `is_published: true`; draft records stay hidden.

The Compose MongoDB root account and host port are for local development only. Production must use a dedicated least-privilege database account, managed secrets, and private networking.

## Deploy to a VPS with free HTTPS (Let's Encrypt)

Docker runs the app bound to `127.0.0.1` only; the VPS's own host-level Nginx and Certbot (both free, and typically already installed if the box serves other sites) terminate TLS and proxy the public domain to it. Everything used here—Docker, Nginx, Certbot/Let's Encrypt—is free.

1. On the VPS, install Docker, the Compose plugin, Nginx, and Certbot if not already present (`apt install docker.io docker-compose-plugin nginx certbot python3-certbot-nginx`), then clone this repo, e.g. into `/var/www/govai`.
2. Point a domain or subdomain's DNS A record at the VPS's public IP (or, with no domain, use a free wildcard DNS like `yourapp.<VPS-IP>.sslip.io`, which always resolves to that IP with no DNS setup).
3. Copy `.env.example` to `.env` and fill in real values directly on the server (never commit `.env` or send secrets through git/chat). Set `VITE_API_BASE_URL` and `CORE_ALLOWED_ORIGINS` to `https://<your-domain>`. If the default ports (27017, 8000, 5173) are already used by another app on the same server, change `MONGO_HOST_PORT` / `CORE_BACKEND_HOST_PORT` / `FRONTEND_HOST_PORT`.
4. Build and start the stack:

   ```bash
   docker compose up -d --build
   ```

5. Copy `deploy/nginx-vhost.conf.template` to `/etc/nginx/sites-available/govai`, replacing `DOMAIN` and the two port placeholders with your actual values, then enable it:

   ```bash
   ln -s /etc/nginx/sites-available/govai /etc/nginx/sites-enabled/govai
   nginx -t && systemctl reload nginx
   ```

6. Issue the certificate (Certbot edits the vhost in place to add the HTTPS block and auto-renews every 60 days):

   ```bash
   certbot --nginx -d <your-domain>
   ```

7. Visit `https://<your-domain>`.

### CI and auto-deploy

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on every push to `main` and `features/**` and on pull requests to `main`: frontend `oxlint` (warnings fail the run) and production build, the pytest suites of both backends (Python 3.12, as in the Dockerfiles), and `docker compose config`.

Deploying is pull-based, so GitHub needs no secrets and no SSH access to the server: a systemd timer on the VPS runs [deploy/auto-deploy.sh](deploy/auto-deploy.sh) every 2 minutes. For each checkout listed in `/etc/govai-deploy.conf` it fetches the branch, and when there is a new commit it deploys it only after the CI workflow has **passed for that exact commit** (it waits while CI runs; a failed run, or none within an hour, is skipped). It then runs `docker compose up -d --build`, checks `/health/ready` and the frontend on the ports in that checkout's `.env`, and rolls back to the previous commit if either fails. It never overwrites tracked files edited by hand on the server; `.env` is untracked and left alone.

Current targets on the VPS:

| Site | Checkout | Branch | Auto-deploy |
|---|---|---|---|
| `govai.201.18.218.191.sslip.io` | `/var/www/govai` | `main` | on (since 2026-11-29) |
| `govai-ui.201.18.218.191.sslip.io` | `/var/www/govai-ui` | `features/improvement-on-UI-UX` | on |

Install or update on the server (as root, from a checkout that has these files):

```bash
install -m 755 deploy/auto-deploy.sh /usr/local/bin/govai-auto-deploy
install -m 644 deploy/govai-deploy.service deploy/govai-deploy.timer /etc/systemd/system/
test -e /etc/govai-deploy.conf || install -m 644 deploy/govai-deploy.conf.example /etc/govai-deploy.conf
systemctl daemon-reload && systemctl enable --now govai-deploy.timer
```

The script runs from that installed copy, not from the checkout it updates, so re-run the first line after changing `deploy/auto-deploy.sh`. To auto-deploy another branch, give it its own checkout and `.env` (its own domain, ports and `COMPOSE_PROJECT_NAME`) and add a line to `/etc/govai-deploy.conf`. Comment a line out there to stop auto-deploying that site.

A branch only auto-deploys commits that carry this workflow, since the deploy waits for its result: branch new work off `main` (or rebase onto it) so it includes `.github/workflows/ci.yml`. A commit without it gets no CI result and is skipped after an hour, and the site keeps its current version.

Watch or trigger it:

```bash
journalctl -u govai-deploy -f
systemctl start govai-deploy.service
```

The state (last deployed commit, a commit waiting for CI, skipped commits) is in `/var/lib/govai-deploy/`. To retry a skipped commit, delete its line from `<name>.skipped`.

## Local frontend development

```powershell
Set-Location frontend
npm install
npm run dev
```

In development the app calls `/api` on the dev server itself, and Vite proxies it to the Core API at `http://localhost:8000`, so the dev server can run on any port without that port being in `CORE_ALLOWED_ORIGINS`. If the Core API runs elsewhere, start the dev server with `API_PROXY_TARGET=http://host:port npm run dev`, or set `VITE_API_BASE_URL` in `frontend/.env.local` to call it directly (that origin must then be in `CORE_ALLOWED_ORIGINS`). Production builds always get `VITE_API_BASE_URL` from the Docker build arg.

## Local backend development

Use Python 3.11 or newer. MongoDB/Docker is optional for local chat and service search. The Core API includes a built-in starter catalogue of major official portals; additional published catalogue entries can come from MongoDB when it is available. If a search term is not in the starter catalogue, the API points users to the national service directories instead of returning an empty list. Registration storage and the readiness check still require MongoDB. In separate PowerShell terminals:

```powershell
Set-Location core-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
$env:CORE_MONGO_URI = "mongodb://localhost:27017"
$env:CORE_AI_BACKEND_URL = "http://localhost:8001"
$env:CORE_AI_SERVICE_TOKEN = "set-a-local-random-token"
uvicorn app.main:app --reload --port 8000
```

```powershell
Set-Location ai-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
$env:AI_SERVICE_TOKEN = "set-a-local-random-token"
$env:AI_GEMINI_API_KEY = "set-a-local-gemini-api-key"
$env:AI_OPENAI_API_KEY = "set-a-local-openai-api-key"
uvicorn app.main:app --reload --port 8001
```

Use the same local random token in both terminals: set it as `AI_SERVICE_TOKEN` for the AI backend and `CORE_AI_SERVICE_TOKEN` for the Core API. The Core API setting uses the `CORE_` prefix.

## API and data notes

- `GET /health/live` checks that an API process is running.
- `GET /health/ready` checks service readiness and reports which configured generation, embedding, and web-search capabilities are available; the Core API also pings MongoDB.
- `GET /api/v1/services?q=...&category=...&limit=...&offset=...` returns published catalogue entries.
- `POST /api/v1/chat` forwards a question to the private AI API. The AI backend uses configured providers in order (Gemini, then OpenAI), falling back when a provider fails; it returns an explicit `503` if neither provider is configured or available.
- `POST /internal/v1/chat` is an internal endpoint. It requires the shared bearer token and accepts only public-source excerpts supplied by the Core API.
- The Core API retrieves up to 40 matching published service records. The AI backend ranks excerpts with Gemini embeddings when configured and selected, and falls back to Bengali/Roman Bangla-normalized lexical retrieval otherwise. It sends up to five ranked excerpts to the selected generation provider. Gemini Google Search grounding or OpenAI web search can find current pages when included in `WEB_SEARCH_PROVIDER_ORDER`; if no configured search provider is available, current-information requests return an explicit `503`. Citations are accepted only from official `.gov.bd` domains and the maintained publisher allowlist in `ai-backend/app/source_registry.json`. When no matching verified record exists, chat can offer a clearly labeled general roadmap for Bangladeshi services and public-sector recruitment, but exact current requirements, fees, eligibility, deadlines, vacancies, and application status must be checked against official notices and cited sources. This is not a curated search index of every government website; comprehensive coverage requires verified source content and ingestion workflows. Do not include NID numbers, passwords, or private documents in prompts. Review each provider's current API data-use and retention terms before using real user data.
- Optional curated AI sources can be loaded from a reviewed JSONL manifest. Prepare it from `ai-backend` with `python -m app.knowledge_ingestion --input knowledge\reviewed-sources.jsonl --output knowledge\sources.jsonl`. Each input line is a JSON object with `title`, canonical HTTPS `url`, `excerpt`, `source_kind` (`official` or `news`), `freshness_class` (`current`, `service`, or `reference`), and timezone-aware `verified_at`. News records also require `published_at`; `expires_at` is optional. Only `.gov.bd` sources and publishers in the trusted registry are accepted. Freshness limits are 7, 90, and 365 days respectively. Review and update source excerpts yourself; this workflow validates supplied records and does not crawl websites. For Docker Compose, set `AI_KNOWLEDGE_FILE=/app/knowledge/sources.jsonl` in the root `.env` and rebuild/restart `ai-backend`. For a locally run AI backend, set `$env:AI_KNOWLEDGE_FILE = "knowledge\sources.jsonl"` before starting Uvicorn from `ai-backend`. Invalid configured manifests fail closed with HTTP 503; stale records are skipped.
- The AI assistant is an independent information service, not a government office or official portal. It answers only Bangladesh government-service questions, including service applications, eligibility, documents, fees, deadlines, responsible offices, official links, government recruitment, and government scholarships. Greetings and concise questions about GovAI itself are supported; politics, general news, private-company details, shop/product recommendations, website-building, and unrelated general questions are redirected to the service-only scope.
- Live search is used only for current or exact details of an in-scope government service, with citations limited to trusted official `.gov.bd` sources or allowlisted publishers. General current-affairs and political questions are refused before reaching an AI provider.
- Search-based answers are returned only when the provider supplies citations from a trusted .gov.bd source or an allowlisted reputable news publisher. If no trusted citation is available, the AI declines to present an unverified answer. Chat renders Markdown formatting as styled headings, emphasis, links, and lists.
- AI backend logs emit content-free `ai_chat_request` and `ai_provider_attempt` events with outcomes, provider latency, citation/source counts, timeout and quota status. They intentionally omit prompts, answers, and source URLs; collect these logs in the deployment’s normal log-monitoring system and alert on rising refusals, citation misses, `429` quotas, and timeouts.

GovAI's product goal is to help people discover Bangladeshi government services, understand application steps, and follow official links. The AI chat is limited to government-service guidance; it does not provide general news, political commentary, private-company facts, shopping recommendations, or website-building help. Visitors can explore service categories, ask service questions, read how the platform works, and follow published source links. Current service requirements and procedures must be grounded in verified service records. Registration is not a primary entry point: listed services continue through their external official sites, and direct in-portal application is not yet implemented.

`POST /api/v1/registrations` is disabled by default (`REGISTRATION_ENABLED=false`) and returns `503` until an in-platform application flow is supported. Do not enable it as a standalone sign-up. When an application is integrated, registration should be requested only after the user chooses to start that supported application. At that point the endpoint can accept explicit consent, encrypt details with Fernet, and store a pending record in MongoDB's `pending_registrations` collection. The default pending TTL is 24 hours (`REGISTRATION_PENDING_TTL_HOURS`, configurable from 1 to 24); MongoDB TTL deletion is asynchronous, so this is an expiry policy, not an exact deletion deadline. The phone lookup value is HMAC-derived. If enabled, a missing or invalid encryption key makes submission fail with `503`. Keep the key stable and private; losing or changing it prevents decrypting existing pending records.

The old `/verification` URL redirects to the homepage; NID upload, selfie/camera verification, payment, and SMS/OTP are not connected. Before enabling registration as part of a real application flow, implement rate limiting, production secrets, least-privilege MongoDB credentials, TLS, a reviewed privacy/retention policy, and backup/deletion controls.

The initial release intentionally has no NID/biometric collection or application submission. Configure Gemini only after reviewing its privacy and data-retention terms. AI answers must be grounded in verified official-source material; curate and review source records before enabling public answers.

## Checks

```powershell
Set-Location frontend
npm run lint
npm run build
```

```powershell
Set-Location core-backend
python -m pip install -r requirements-dev.txt
python -m pytest
```

```powershell
Set-Location ai-backend
python -m pip install -r requirements-dev.txt
python -m pytest
```
