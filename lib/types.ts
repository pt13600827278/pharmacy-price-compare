export interface Platform {
  id: string;
  name: string;
  shortName: string;
  color: string;
  deliveryMinutes: number;
  tagline: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  spec: string;
  manufacturer: string;
  category: string;
  basePrice: number;
  keywords: string[];
}

export interface RawQuote {
  itemId: string;
  platformId: string;
  price: number;
  originalPrice: number;
  deliveryMinutes: number;
  stock: number;
  promo?: string;
}

export interface Quote extends RawQuote {
  platformName: string;
  platformShortName: string;
  platformColor: string;
  updatedAt: string;
}

export interface ComparisonGroup {
  itemId: string;
  name: string;
  spec: string;
  manufacturer: string;
  category: string;
  quotes: Quote[];
  best: Quote;
  highest: Quote;
  savings: number;
  savingsRate: number;
}

export interface CompareSummary {
  lowestPrice: number | null;
  maxSavings: number | null;
  platformCount: number;
  groupCount: number;
  generatedAt: string;
}

export interface CompareResponse {
  query: string;
  platforms: Platform[];
  groups: ComparisonGroup[];
  summary: CompareSummary;
}

export type RepriceTarget = "lowest" | "below-avg" | "margin";

export interface OperationCell {
  platformId: string;
  platformName: string;
  platformColor: string;
  price: number;
  deliveryMinutes: number;
  stock: number;
  promo?: string;
}

export interface OperationRow {
  input: string;
  itemId: string;
  name: string;
  spec: string;
  category: string;
  cost: number;
  cells: OperationCell[];
  lowestPrice: number;
  averagePrice: number;
  currentMargin: number;
  suggestedPrice: number;
  suggestedPlatformId: string;
  suggestedMargin: number;
  stockAlert: boolean;
}

export interface OperationAnalytics {
  hourly: { slot: string; orders: number[] }[];
  category: { category: string; skuCount: number; avgMargin: number }[];
  repurchase: { platform: string; rate: number }[];
}

export interface OperationResponse {
  platforms: Platform[];
  rows: OperationRow[];
  unmatched: string[];
  analytics: OperationAnalytics;
  generatedAt: string;
}

// ——— 竞对门店看板（视频同款） ———

export interface PriceMatchRow {
  barcode: string;
  competitorName: string;
  competitorCategory: string;
  competitorMonthlySales: number;
  competitorOriginalPrice: number;
  competitorDiscountPrice: number;
  competitorBasePrice: number;
  ourName: string;
  ourPrice: number;
  priceGap: number; // 我方 - 竞对，正=我方偏贵
  suggestion: "lower" | "keep" | "raise";
  suggestedPrice: number;
}

export interface MissingItemRow {
  barcode: string;
  spuId: string;
  competitorName: string;
  spec: string;
  storeCategory: string;
  meituanCategory: string;
  monthlySales: number;
  wantCount: number;
  originalPrice: number;
  discountPrice: number;
  godPrice: number;
  promo: string;
  stock: number;
}

export interface CompetitorSummary {
  storeName: string;
  platform: string;
  capturedAt: string;
  totalSkus: number;
  matchedCount: number;
  missingCount: number;
  overpricedCount: number;
  maxPriceGap: number;
  potentialSavings: number;
}

export interface CompetitorResponse {
  summary: CompetitorSummary;
  priceMatches: PriceMatchRow[];
  missingItems: MissingItemRow[];
  generatedAt: string;
}
