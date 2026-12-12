import { NextRequest, NextResponse } from "next/server";
import { getAdapters } from "@/lib/adapters";
import { searchCatalog } from "@/lib/catalog";
import { PLATFORMS } from "@/lib/platforms";
import type {
  OperationAnalytics,
  OperationCell,
  OperationResponse,
  OperationRow,
  RepriceTarget,
} from "@/lib/types";

export const dynamic = "force-dynamic";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function hash(value: string): number {
  let result = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    result ^= value.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  return Math.abs(result);
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      items?: string[];
      target?: RepriceTarget;
      marginTarget?: number;
      belowPct?: number;
    };

    const inputs = (body.items ?? [])
      .map((item) => String(item).trim())
      .filter(Boolean)
      .slice(0, 50);
    const target: RepriceTarget = body.target ?? "lowest";
    const marginTarget = Math.min(90, Math.max(0, Number(body.marginTarget ?? 25)));
    const belowPct = Math.min(50, Math.max(0, Number(body.belowPct ?? 5)));

    const matched = inputs
      .map((input) => {
        const item = searchCatalog(input)[0];
        return item ? { input, item } : null;
      })
      .filter((entry): entry is { input: string; item: NonNullable<ReturnType<typeof searchCatalog>[number]> } => entry !== null);

    const unmatched = inputs.filter((input) => !searchCatalog(input).length);
    const adapters = getAdapters();
    const generatedAt = new Date().toISOString();

    const quoteLists = await Promise.all(
      adapters.map(async (adapter) => ({
        platform: adapter.platform,
        quotes: await adapter.fetchQuotes(matched.map((entry) => entry.item)),
      })),
    );

    const cellsByItem = new Map<string, OperationCell[]>();
    for (const { platform, quotes } of quoteLists) {
      for (const raw of quotes) {
        const cell: OperationCell = {
          platformId: platform.id,
          platformName: platform.name,
          platformColor: platform.color,
          price: raw.price,
          deliveryMinutes: raw.deliveryMinutes,
          stock: raw.stock,
          promo: raw.promo,
        };
        const list = cellsByItem.get(raw.itemId) ?? [];
        list.push(cell);
        cellsByItem.set(raw.itemId, list);
      }
    }

    const rows: OperationRow[] = matched.map(({ input, item }) => {
      const cells = (cellsByItem.get(item.id) ?? []).sort((a, b) => a.price - b.price);
      const prices = cells.map((cell) => cell.price);
      const lowestPrice = prices.length ? Math.min(...prices) : item.basePrice;
      const averagePrice = prices.length
        ? round2(prices.reduce((sum, price) => sum + price, 0) / prices.length)
        : item.basePrice;
      const cost = round2(item.basePrice * 0.62);

      let suggestedPrice: number;
      if (target === "below-avg") suggestedPrice = round2(averagePrice * (1 - belowPct / 100));
      else if (target === "margin") suggestedPrice = round2(cost / (1 - marginTarget / 100));
      else suggestedPrice = round2(lowestPrice * 0.98);

      const closest = cells.reduce(
        (best, cell) => (Math.abs(cell.price - suggestedPrice) < Math.abs(best.price - suggestedPrice) ? cell : best),
        cells[0] ?? {
          platformId: PLATFORMS[0].id,
          platformName: PLATFORMS[0].name,
          platformColor: PLATFORMS[0].color,
          price: suggestedPrice,
          deliveryMinutes: 0,
          stock: 0,
        },
      );

      return {
        input,
        itemId: item.id,
        name: item.name,
        spec: item.spec,
        category: item.category,
        cost,
        cells,
        lowestPrice,
        averagePrice,
        currentMargin: lowestPrice > 0 ? round2(((lowestPrice - cost) / lowestPrice) * 100) : 0,
        suggestedPrice,
        suggestedPlatformId: closest.platformId,
        suggestedMargin: suggestedPrice > 0 ? round2(((suggestedPrice - cost) / suggestedPrice) * 100) : 0,
        stockAlert: cells.some((cell) => cell.stock < 10),
      };
    });

    const slots = ["00:00-06:00", "06:00-12:00", "12:00-18:00", "18:00-24:00"];
    const hourly = slots.map((slot, slotIndex) => ({
      slot,
      orders: PLATFORMS.map((platform, platformIndex) => 8 + ((hash(`${slot}:${platform.id}`) + platformIndex + slotIndex) % 34)),
    }));

    const categoryMap = new Map<string, { skuCount: number; marginSum: number }>();
    for (const row of rows) {
      const current = categoryMap.get(row.category) ?? { skuCount: 0, marginSum: 0 };
      current.skuCount += 1;
      current.marginSum += row.currentMargin;
      categoryMap.set(row.category, current);
    }
    const category = Array.from(categoryMap.entries()).map(([name, value]) => ({
      category: name,
      skuCount: value.skuCount,
      avgMargin: value.skuCount ? round2(value.marginSum / value.skuCount) : 0,
    }));

    const repurchase = PLATFORMS.map((platform) => ({
      platform: platform.shortName,
      rate: 18 + (hash(platform.id) % 45),
    }));

    const analytics: OperationAnalytics = { hourly, category, repurchase };

    return NextResponse.json({
      platforms: PLATFORMS,
      rows,
      unmatched,
      analytics,
      generatedAt,
    } satisfies OperationResponse);
  } catch (error) {
    console.error("运营比价接口失败", error);
    return NextResponse.json({ error: "运营比价服务暂时不可用" }, { status: 500 });
  }
}
