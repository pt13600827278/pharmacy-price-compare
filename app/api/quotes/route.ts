import { NextRequest, NextResponse } from "next/server";
import { comparePrices, type SortKey } from "@/lib/compare";
import { PLATFORMS } from "@/lib/platforms";

export const dynamic = "force-dynamic";

const SORT_KEYS: SortKey[] = ["price-asc", "savings-desc", "name-asc", "delivery-asc"];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = params.get("q") ?? "";
  const rawSort = params.get("sort") ?? "price-asc";
  const sort: SortKey = SORT_KEYS.includes(rawSort as SortKey)
    ? (rawSort as SortKey)
    : "price-asc";

  const validIds = new Set(PLATFORMS.map((platform) => platform.id));
  const platformIds = (params.get("platforms") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => validIds.has(id));

  try {
    const result = await comparePrices({ query, platformIds, sort });
    return NextResponse.json(result);
  } catch (error) {
    console.error("比价接口失败", error);
    return NextResponse.json({ error: "比价服务暂时不可用" }, { status: 500 });
  }
}
