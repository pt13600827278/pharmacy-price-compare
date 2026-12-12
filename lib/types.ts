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
