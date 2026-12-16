// Read-only local regression for CRM-exclusive Our Programmes.
const fs=require("node:fs"),assert=require("node:assert/strict");
const page=fs.readFileSync("src/pages/PackagesPage.tsx","utf8");
const view=fs.readFileSync("src/components/offerings/OfferingsPremiumView.tsx","utf8");
const service=fs.readFileSync("src/features/package-detail/packageService.ts","utf8");
const detail=fs.readFileSync("src/features/package-detail/PackageDetailPage.tsx","utf8");
const api=fs.readFileSync("src/features/package-detail/publicCrmPackageRepository.ts","utf8");
assert(!page.includes('from "../data/packages"'),"Our Programmes must not import 15 demo cards");
assert(page.includes('crmOnly={true}'),"The page must hide local sample collections");
assert(page.includes('packages={[]}'),"No local demo packages may be passed as offerings");
assert(page.includes('if (!isCrmIntegrationEnabled())'),"A disabled CRM endpoint must be explicit");
assert(view.includes('{!crmOnly && <section className="op-main-collection"'));
assert(view.includes('{!crmOnly && remainingCollection.length > 0'));
assert(!service.includes("return localMockPackageRepository"),"Async details may never fall back to demo records");
assert(!detail.includes("getPublicPackageBySlug(slug)"),"Direct links may not load demo details");
assert(api.includes("/functions/v1/portal-public-packages"),"Use published-only public edge endpoint");
assert(api.includes('payload.status !== "published"'),"Do not render drafts as public journeys");
console.log("PASS: Our Programmes and package details use approved CRM catalog only; all demo package cards are excluded.");
