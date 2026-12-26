import type { MarketingAsset, MarketingCategory } from "../types";

export const marketingAssets: MarketingAsset[] = [];

export function getMarketingByCategory(
  category: MarketingCategory | "all",
  source: readonly MarketingAsset[] = marketingAssets,
): MarketingAsset[] {
  if (category === "all") return [...source];
  return source.filter((asset) => asset.category === category);
}
