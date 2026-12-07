# CRM → B2B portal: Hostinger VPS integration contract

Status: **frontend adapter implemented on this branch; Hostinger API and deployment NOT yet verified**.

## Intended architecture

- CRM owns Programme, finalized Brochure Costing, approval and publication.
- Hostinger VPS PostgreSQL is the source of truth for published package records and the immutable approved **Brochure selling-price** matrix.
- Portal reads only public-safe itinerary data via an HTTPS backend API. No database credentials or CRM internal net costs are shipped to the browser.
- Agent-specific prices require a separately authenticated backend API. Never infer or recalculate them from public content.

## Portal environment (local only)

```dotenv
VITE_USE_CRM_PACKAGES=true
VITE_CRM_API_BASE_URL=https://crm-api.enchantingmp.com
VITE_CRM_API_PUBLISHABLE_KEY=YOUR_VPS_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Do not set the URL to the bare VPS IP unless it has a verified HTTPS certificate. A `VITE_` variable is public and must NEVER contain passwords, DB URLs, tokens, service keys or SSH credentials.

If `VITE_CRM_API_BASE_URL` is configured, the portal uses the VPS package adapter; otherwise the prior Supabase code path is preserved. CRM mode does not silently use sample packages when the API is unavailable.

## Read-only package endpoint (VPS Edge Function source prepared; not yet deployed)

`GET /functions/v1/portal-public-packages?offset=0&limit=100&search=...`

Response: `{"packages":[PublicPackage, ...]}` or a bare array. Return ONLY `status: "published"` records and paginate safely.

`GET /functions/v1/portal-public-packages?slug=your-package-slug`

Response: `{"package":PublicPackage}` or bare `PublicPackage`; 404 if missing/unpublished. Slug lowercase alphanumeric and hyphens. All responses should send `Content-Type: application/json`, apply an explicit allowlist of public fields, and use restrictive CORS for the portal domain.

`PublicPackage` is the existing type in `src/features/package-detail/types.ts`. Mandatory fields: `schemaVersion, code, slug, title, durationDays, durationNights, nightsDerived, routeRaw, highlights, itineraries, inclusions, exclusions, facts, publicNotes, media, status, source, reviewFlags`.

The client sends the VPS public `apikey` header; it must correspond to the VPS gateway, not an unrelated hosted Supabase project. The server must **not** include supplier net amounts, cost breakdowns, agent secrets, margin, commission, private notes, or unpublished revisions. Never expose the raw CRM record as-is. Only approved brochures should be eligible.

## Secure trade pricing — backend still required

Authenticated agents need endpoints to load their allowed scenario options and exact approved rates (departure date, pax, accommodation option, transport variation and occupancy). These must validate the agent's server-side session and active entitlement. The price returned must be an **exact hit** against the approved brochure snapshot and its validity period. No matching row => `PRICE_ON_REQUEST`; do not calculate or guess a price in the portal. Do not permit anonymous or simulated agent login to retrieve private pricing.

Publishing must be an authenticated and authorized CRM action that checks the independent approval, persists content + price matrix transactionally, and performs a server-side readback. It must be idempotent and record a revision/audit trail.

## Deployment checklist

1. Confirm the Hostinger VPS API repository/SSH or deployment connector, current live routes, PostgreSQL schema and backup.
2. Deploy and test `supabase/functions/portal-public-packages/index.ts` in the existing VPS Edge Functions runtime and add its path to **both** Traefik layers; no DB migration should be assumed necessary.
3. Add protected agent price-options and exact price-lookup API and real agent authentication; do not ship production before these checks pass.
4. Verify CORS, TLS, rate limits, logs, publication permissions, backup/restore and rollback.
5. Configure the HTTPS API base URL, build Portal, and test CRM publish → package URL → public content → agent login → exact price.
6. Deploy only after the owner approves production rollout. The current branch is NOT deployed.

**Do not run the existing Supabase Edge-Function migrations against the Hostinger database without adapting and reviewing their contracts and dependencies.**
