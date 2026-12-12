import { PLATFORMS } from "@/lib/platforms";
import { MockPriceAdapter } from "@/lib/adapters/types";
import type { PriceAdapter } from "@/lib/adapters/types";

const MOCK_CONFIG: Record<string, { discount: number; jitter: number; markup: number; promoText?: string }> = {
  meituan: { discount: 0.94, jitter: 0.06, markup: 0.12, promoText: "满30减5" },
  eleme: { discount: 0.91, jitter: 0.08, markup: 0.15, promoText: "红包立减" },
  jdhealth: { discount: 0.88, jitter: 0.05, markup: 0.1, promoText: "自营补贴" },
  alihealth: { discount: 0.9, jitter: 0.07, markup: 0.14 },
  douyin: { discount: 0.86, jitter: 0.1, markup: 0.2, promoText: "直播间价" },
};

/** 平台适配器注册表。新增真实平台时在此替换或追加适配器即可。 */
const adapters: PriceAdapter[] = PLATFORMS.map((platform) => {
  const config = MOCK_CONFIG[platform.id] ?? {
    discount: 0.95,
    jitter: 0.05,
    markup: 0.1,
  };
  return new MockPriceAdapter(platform, config);
});

export function getAllAdapters(): PriceAdapter[] {
  return adapters;
}

export function getAdapters(platformIds?: string[]): PriceAdapter[] {
  if (!platformIds || platformIds.length === 0) return adapters;
  const selected = new Set(platformIds);
  return adapters.filter((adapter) => selected.has(adapter.platform.id));
}
