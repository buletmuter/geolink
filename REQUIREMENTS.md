## Project: Private Geo‑IP Smart Redirect Tool

A private smart redirect system that routes users to different destinations based on Geo‑IP and optional IP‑reputation signals. Includes an admin dashboard to manage custom links and view basic analytics. Built with Next.js, React, and TypeScript.

## Goals

- Build a configurable redirect engine that uses country detection.
- Provide a UI dashboard to create/manage custom redirect links and view click stats.
- Prototype VPN/Proxy/Datacenter filtering via a lightweight IP‑reputation API.
- Ensure zero‑perceived delay for legitimate users.

## Non‑Goals

- No complex attribution models or user‑level tracking beyond basic, privacy‑friendly analytics.
- No multi‑tenant SaaS billing or public user signup (private/admin‑only).
- No advanced bot detection beyond basic IP reputation prototype.

## User Roles

- Admin: Full access to manage links and view analytics. (Single private role for now.)

## Core Functional Requirements

### Geo‑IP Based Redirection

- Detect visitor country using a Geo‑IP source (see Technical: Geo‑IP).
- Route per country with defaults and blocks:
  - Example rule set:
    - Visitors from USA, Ireland, Germany → redirect to a Safe Page.
    - Visitors from Italy → redirect to Primary Target Page.
  - Ability to explicitly block or redirect specific countries (e.g., Netherlands, Sweden).
- Define precedence when multiple rules apply:
  - Country‑specific block overrides → Safe Fallback (or 403 if configured).
  - Country‑specific target overrides default target.
  - Default target applies when no country rule matches.
- Must execute with zero visible delay for real users.

### Link Management Dashboard (UI)

- Create, read, update, delete custom redirect links with human‑readable slugs, e.g., `domain.com/link1`.
- Configure per‑link properties:
  - Default target URL (required)
  - Country rules: country → target URL
  - Blocklist countries (→ safe fallback or block)
  - Safe fallback URL (optional, used for blocked/filtered traffic)
  - VPN/Proxy filtering enabled countries (prototype)
- View basic per‑link analytics at a glance.
- Authentication‑guarded admin UI (private).

### Analytics (Basic)

- Track counts of clicks per link per day.
- Optionally record country breakdown per link per day.
- Do not store raw IPs in analytics tables; if needed for operations, keep transiently.
- Display simple charts/tables in the dashboard.

### VPN/Proxy/Datacenter Filtering (Prototype Only)

- Integrate a lightweight IP‑reputation API (e.g., IP2Proxy or IPQualityScore) for selected countries.
- For configured countries only:
  - If IP is datacenter/VPN → block or redirect to Safe Fallback.
  - If IP is residential or mobile → redirect to target immediately.
- Strict performance constraints:
  - Non‑intrusive and zero‑delay for real users.
  - Enforce aggressive timeouts and cache results to avoid latency.
  - On timeout/error, fail open to standard Geo‑IP redirect (configurable policy).

## Technical Requirements

### Stack

- Next.js (React, TypeScript). Prefer App Router and Edge Runtime for redirects.
- Database: PostgreSQL (prod) via Prisma; SQLite (dev) acceptable.
- Hosting compatible with Edge (e.g., Vercel) or Node runtimes; ensure consistent Geo headers.
- Geo‑IP: Prefer platform country header (e.g., `x-vercel-ip-country`, `cf-ipcountry`) with server fallback to a Geo‑IP DB/API if not available.
- IP Reputation API: IP2Proxy or IPQualityScore for prototype filtering only.

### Architecture Overview

- Redirect endpoint: `GET /l/:slug`
  1) Resolve link by slug.
  2) Determine country via request headers/Geo provider.
  3) If link has prototype filtering enabled for this country, optionally call IP‑reputation API (with tight timeout and cache).
  4) Apply rule precedence (block → safe, country target → default target → safe fallback if needed).
  5) Record analytics event asynchronously (no impact on TTFB).
  6) Issue 302/307 redirect.
- Admin dashboard: authenticated pages for CRUD and analytics.

### Performance and Reliability

- Redirect path budget: ≤ 50ms added latency at 95th percentile (excluding network).
- Use Edge Middleware/Functions where possible to minimize cold starts.
- Cache Geo/IP reputation lookups by IP prefix and TTL (short TTL, e.g., minutes).
- Apply strict timeouts (e.g., 100–200ms) for IP reputation calls; degrade gracefully.
- Ensure idempotent analytics recording; buffer or drop on backpressure.

### Security

- Admin authentication (e.g., password + session/cookie; or private network access).
- CSRF protection for admin mutations; HTTPS enforced.
- Input validation and output encoding to prevent injection.
- Least‑privilege DB access; rotate API keys via environment variables.

### Privacy & Compliance

- Avoid storing raw IP addresses in persistent analytics; hash or discard.
- Provide data retention policy (e.g., 90 days for aggregated analytics).
- Document use of third‑party Geo‑IP and reputation services (DPA as applicable).

### Observability

- Structured logging for redirect decisions and errors (without PII).
- Basic metrics: redirect counts, error rates, reputation API latency/timeouts.

## Data Model (Initial)

- Link
  - id (uuid)
  - slug (string, unique)
  - defaultTargetUrl (string)
  - safeFallbackUrl (string, optional)
  - countryRules (array of { countryCode: string; targetUrl: string })
  - blockedCountries (array of string)
  - vpnFilterCountries (array of string) — prototype scope
  - createdAt, updatedAt

- ClickEvent (aggregated or raw with ETL)
  - id (uuid) [omit if strictly aggregated]
  - linkId (fk → Link)
  - occurredAt (timestamp)
  - countryCode (string, optional)
  - result (enum: redirected | blocked | safe_redirect)
  - ipType (enum: residential | mobile | datacenter | unknown)
  - userAgentHash (string, optional)
  - referrerDomain (string, optional)

- DailyLinkStats (optional aggregation table)
  - linkId, date
  - totalClicks
  - byCountry (json map country → count)

## API Endpoints (Draft)

- GET `/l/:slug`
  - Performs Geo‑IP decisioning and redirects (302/307).
  - Records analytics asynchronously.

- Admin APIs (behind auth)
  - GET `/api/admin/links` — list links
  - POST `/api/admin/links` — create link
  - PATCH `/api/admin/links/:id` — update link
  - DELETE `/api/admin/links/:id` — delete link
  - GET `/api/admin/links/:id/stats?from=YYYY-MM-DD&to=YYYY-MM-DD` — analytics

## Dashboard (Draft UI)

- Links list: table with slug, default target, last 24h clicks, quick actions.
- Link editor: slug, default target, country rules, blocked countries, safe fallback, prototype filtering countries.
- Analytics view: sparkline/bar chart for clicks/day; optional country breakdown.
- Auth: simple admin login; sessions stored securely.

## Acceptance Criteria

- Geo‑IP routing works per configured country rules with zero perceivable delay.
- Example policies implemented: USA/IE/DE → Safe Page; IT → Primary Target Page.
- Ability to block or redirect NL and SE explicitly.
- Admin can create/update/delete links and configure rules via UI.
- Analytics shows per‑link clicks/day; optional country breakdown.
- Prototype filtering: for configured countries, datacenter/VPN traffic is blocked or sent to safe fallback; residential/mobile is allowed instantly.
- System degrades gracefully if reputation provider times out or fails.

## Milestones

- M1: Core link model, Geo‑IP redirect path, admin CRUD UI.
- M2: Basic analytics (clicks/day), country breakdown, dashboard views.
- M3: Prototype IP‑reputation filtering with timeouts/cache.
- M4: Hardening, observability, documentation, deployment guides.

## Configuration

- Environment variables: DB URL, IP reputation API key(s), feature flags for prototype filtering, default safe fallback URL.
- Platform headers mapping for country detection (e.g., `CF-IPCountry`, `x-vercel-ip-country`).

## Risks & Mitigations

- Third‑party latency: use timeouts, caching, and fail‑open behavior.
- Inaccurate Geo‑IP: prefer platform headers; fall back to reputable DB/API.
- Privacy concerns: aggregate analytics, avoid storing raw IPs.

## Open Questions

- Should block behavior return 403 vs. always redirect to safe fallback?
- Preferred platform for deployment and available Geo headers?
- Minimum data retention period for analytics?


