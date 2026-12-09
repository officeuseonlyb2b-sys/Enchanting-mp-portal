# CRM → Portal published packages

This portal is a **read-only consumer** of the CRM publication contract. CRM staff publish from **Itinerary Builder → Push to Portal** after a server-side Brochure pricing snapshot has been independently approved.

## Staging / deployment environment

In the **portal frontend build environment** (not a checked-in file), configure:

```ini
VITE_USE_CRM_PACKAGES=true
VITE_SUPABASE_URL=https://crm-api.enchantingmp.com
VITE_SUPABASE_PUBLISHABLE_KEY=<staging-publishable-or-anon-key>
```

Use only a browser-safe publishable/anon key; never provide a service-role key. These are build-time Vite variables: **rebuild and redeploy the portal** after changing them. Keep the flag disabled in environments that should show local demo data.

The portal must use the same **staging Supabase data environment** that the CRM `publish-portal-package` function writes to. A different Supabase URL or anon key can make a successful CRM publish invisible.

## Required read-only backend contract

- `portal_packages` with `publication_state='published'`, `id`, `slug`, `current_revision`, `public_payload` must be readable to the portal's anon role.
- Use RLS and column grants / a public-safe view to restrict exposure: the portal reads only the four above fields. **Do not grant anonymous access to private pricing, internal Brochure snapshots, or supplier data.**
- Published media `media.banner.url` must be a reachable public URL. Configure the staging proxy for **public banner object GETs only**, not broad private storage access.
- `/rest/v1` must route to the staging Supabase stack. The CRM `publish-portal-package` Edge Function must be deployed and routed, and its service role must write to the same `portal_packages` table.

## Acceptance test

1. In CRM, select a saved itinerary linked to an eligible Brochure version; complete the snapshot approval through a separate authorized reviewer. Click **Push to Portal** as an authorized Super Admin.
2. Confirm the CRM returns `packageId`, `slug`, `version`, `status: published`.
3. On Portal `/packages`, the CRM package must appear in the **primary** catalogue, with its real published banner; local samples must not be silently substituted when CRM mode is enabled.
4. Open `/packages/<slug>` and verify title, overview, route, day-by-day itinerary, highlights, inclusions, exclusions, notes and banner.
5. Publish a new approved revision; check the same slug is shown with updated content after reload.
6. Verify unauthorized/private pricing is not readable from the anonymous portal client. On API failure, show an error and retry; **do not** pretend local demo data is the CRM source.

The `VITE_USE_CRM_PACKAGES` flag is intentionally explicit. GitHub code changes alone do **not** activate the deployed portal or provision missing backend RLS/storage rules.
