# CRM → Enchanting MP Portal: approved package catalog

The public Portal already has the **Our Programmes** page and a read-only public package contract.

## Why a CRM package was not appearing

- The direct Supabase `portal_packages` table is intentionally inaccessible to anonymous users under RLS.
- CRM provides `GET /functions/v1/portal-public-packages` for published, public-safe payloads. This branch selects that endpoint when `VITE_USE_CRM_PACKAGES=true`.
- An ordinary Portal build (flag absent/false) shows illustrative local records, **not** a live CRM publication. No live publication is claimed in mock mode.

## Verify the integration locally (staging only)

1. Check that the CRM's `portal-public-packages` Edge Function and `portal_packages` schema are deployed to the **same approved Supabase project**. The endpoint should return only published packages.
2. Set these values in a local untracked `.env.staging.local` (or the deployment's environment settings):

   ```dotenv
   VITE_USE_CRM_PACKAGES=true
   VITE_SUPABASE_URL=https://YOUR-APPROVED-PROJECT.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_ANON_KEY
   ```

   **Never use a service-role key, database password, or another project's credentials in a `VITE_` variable. Do not commit real keys.**

3. `npm ci && npm run dev -- --mode staging`. On `/packages`, the section **Published Immersive Journeys** should show only CRM-published packages; an API/configuration error should be visible, never silently replaced with samples.
4. Test `GET /functions/v1/portal-public-packages?offset=0&limit=50` using the project's public anon API key. Inspect only the `packages` public payload; selling-price matrices, supplier costs, commissions and approval metadata must be absent.
5. Open `/packages/<published-slug>` and verify title, duration, route, itinerary, inclusions, and the exact approved banner. Banner should come from `public_payload.media.banner.url`, **not** a guessed destination photo.
6. Publishing a second revision should update the same stable package slug. Disabling the flag should restore local demo behaviour.

## CRM authoring prerequisites (do not bypass)

A PDF-imported itinerary is an **editable Draft**, not an approved Brochure pricing version. After reviewing the routing, a unique Programme Code, nonempty route, completed manual content and an appropriate package banner are needed. A genuine authoritative Brochure pricing version must be persisted, its exact server-side snapshot independently approved, and only then the `publish-portal-package` Edge Function may write `portal_packages`.

Missing hotel-category rates remain **Price Not Available** rather than making up an amount. PDF reference values are not automatically approved, and current PDF Drafts without a saved source quotation are not sufficient to enter the authoritative Brochure snapshot workflow.

## Production promotion

Promote the Portal environment flag and Edge endpoint only after staging readback and independent pricing/publication checks. No client-side switch grants publishing rights. The Portal frontend remains public/read-only.
