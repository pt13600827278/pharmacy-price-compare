import { getAdapters } from "@/lib/adapters";
import { searchCatalog } from "@/lib/catalog";
import { PLATFORMS, getPlatformById } from "@/lib/platforms";
import type {
  CompareResponse,
  ComparisonGroup,
  Quote,
  RawQuote,
} from "@/lib/types";

function buildQuote(raw: RawQuote, updatedAt: string): Quote {
  const platform = getPlatformById(raw.platformId);
  return {
    ...raw,
    platformName: platform?.name ?? raw.platformId,
    platformShortName: platform?.shortName ?? raw.platformId,
    platformColor: platform?.color ?? "#64748b",
    updatedAt,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export type SortKey = "price-asc" | "savings-desc" | "name-asc" | "delivery-asc";

export interface CompareOptions {
  query?: string;
  platformIds?: string[];
  sort?: SortKey;
}

export async function comparePrices(options: CompareOptions = {}): Promise<CompareResponse> {
  const query = (options.query ?? "").trim();
  const selectedAdapters = getAdapters(options.platformIds);
  const items = searchCatalog(query);
  const updatedAt = new Date().toISOString();

  const quoteLists = await Promise.all(
    selectedAdapters.map(async (adapter) => ({
      platform: adapter.platform,
      quotes: await adapter.fetchQuotes(items),
    })),
  );

  const byItem = new Map<string, Quote[]>();
  for (const { quotes } of quoteLists) {
    for (const raw of quotes) {
      const list = byItem.get(raw.itemId) ?? [];
      list.push(buildQuote(raw, updatedAt));
      byItem.set(raw.itemId, list);
    }
  }

  const groups: ComparisonGroup[] = items
    .map((item) => {
      const quotes = (byItem.get(item.id) ?? []).sort((a, b) => a.price - b.price);
      if (quotes.length === 0) return null;

      const best = quotes[0];
      const highest = quotes[quotes.length - 1];
      const savings = round2(highest.price - best.price);
      const savingsRate = highest.price > 0 ? savings / highest.price : 0;

      return {
        itemId: item.id,
        name: item.name,
        spec: item.spec,
        manufacturer: item.manufacturer,
        category: item.category,
        quotes,
        best,
        highest,
        savings,
        savingsRate,
      } satisfies ComparisonGroup;
    })
    .filter((group): group is ComparisonGroup => group !== null);

  sortGroups(groups, options.sort ?? "price-asc");

  const allQuotes = groups.flatMap((group) => group.quotes);
  return {
    query,
    platforms: selectedAdapters.map((adapter) => adapter.platform),
    groups,
    summary: {
      lowestPrice: allQuotes.length ? Math.min(...allQuotes.map((q) => q.price)) : null,
      maxSavings: groups.length ? Math.max(...groups.map((g) => g.savings)) : null,
      platformCount: selectedAdapters.length,
      groupCount: groups.length,
      generatedAt: updatedAt,
    },
  };
}

export function sortGroups(groups: ComparisonGroup[], sort: SortKey): void {
  switch (sort) {
    case "savings-desc":
      groups.sort((a, b) => b.savings - a.savings || a.best.price - b.best.price);
      break;
    case "name-asc":
      groups.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
      break;
    case "delivery-asc":
      groups.sort(
        (a, b) => a.best.deliveryMinutes - b.best.deliveryMinutes || a.best.price - b.best.price,
      );
      break;
    case "price-asc":
    default:
      groups.sort((a, b) => a.best.price - b.best.price || b.savingsRate - a.savingsRate);
      break;
  }
}

export { PLATFORMS };
