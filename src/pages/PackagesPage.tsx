import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "../router/Router";
import { offeringsNavigation } from "../data/navigation";
import { discoverThemes } from "../data/themes";
import { listPublishedPackages } from "../features/package-detail/packageService";
import { isCrmIntegrationEnabled } from "../lib/supabaseClient";
import type { PublicPackage } from "../features/package-detail/types";
import { OfferingsPremiumView, type OfferingCategoryLink } from "../components/offerings/OfferingsPremiumView";

const allFilters: OfferingCategoryLink[] = [
  { id: "all", label: "All Packages" },
  ...offeringsNavigation.flatMap((group) =>
    group.items.map((item) => ({ id: item.id, label: item.label }))
  ),
  ...discoverThemes.map((theme) => ({ id: theme.slug, label: theme.name })),
];

export function PackagesPage() {
  const params = useSearchParams();
  const navigate = useNavigate();
  const category = params.get("category") ?? "all";
  const [pilotPackages, setPilotPackages] = useState<PublicPackage[]>([]);
  const [pilotLoading, setPilotLoading] = useState(true);
  const [pilotError, setPilotError] = useState<string | null>(null);
  const [pilotRequest, setPilotRequest] = useState(0);

  useEffect(() => {
    let active = true;
    setPilotLoading(true);
    setPilotError(null);

    if (!isCrmIntegrationEnabled()) {
      setPilotPackages([]);
      setPilotError("CRM-only catalogue is not connected. Set VITE_USE_CRM_PACKAGES=true and the public Supabase project settings to display approved packages.");
      setPilotLoading(false);
      return () => { active = false; };
    }

    void listPublishedPackages({ offset: 0, limit: 100 })
      .then((result) => {
        if (active) setPilotPackages(result);
      })
      .catch((error) => {
        if (active) {
          console.error("[PackagesPage] Failed to load published packages", error);
          setPilotPackages([]);
          setPilotError("Published journeys are temporarily unavailable.");
        }
      })
      .finally(() => {
        if (active) setPilotLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pilotRequest]);


  return (
    <OfferingsPremiumView
      packages={[]}
      crmOnly={true}
      categories={allFilters}
      activeCategory={category}
      pilotPackages={pilotPackages}
      pilotIsCrmLive={true}
      pilotLoading={pilotLoading}
      pilotError={pilotError}
      onRetryPilotPackages={() => setPilotRequest((request) => request + 1)}
      onNavigate={navigate}
    />
  );
}
