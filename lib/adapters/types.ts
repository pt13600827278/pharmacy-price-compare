import type { CatalogItem, Platform, RawQuote } from "@/lib/types";

export interface PriceAdapter {
  readonly platform: Platform;
  fetchQuotes(items: CatalogItem[]): Promise<RawQuote[]>;
}

export interface MockAdapterConfig {
  /** 基准折扣，例如 0.92 表示相对基准价打 92 折 */
  discount: number;
  /** 随机波动幅度，例如 0.08 表示 ±8% */
  jitter: number;
  /** 原价加价比例，用于展示划线价 */
  markup: number;
  promoText?: string;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * 模拟平台适配器：报价按「平台 + 商品 + 日期」做确定性哈希生成，
 * 同一天多次请求结果稳定，不同平台/商品之间存在合理价差。
 * 真实接入时只需实现相同的 PriceAdapter 接口替换本类。
 */
export class MockPriceAdapter implements PriceAdapter {
  readonly platform: Platform;

  private readonly config: MockAdapterConfig;

  constructor(platform: Platform, config: MockAdapterConfig) {
    this.platform = platform;
    this.config = config;
  }

  async fetchQuotes(items: CatalogItem[]): Promise<RawQuote[]> {
    const day = new Date().toISOString().slice(0, 10);

    return items.map((item) => {
      const seed = hashString(`${this.platform.id}:${item.id}:${day}`);
      const wave = ((seed % 1000) / 1000 - 0.5) * 2 * this.config.jitter;
      const factor = this.config.discount + wave;
      const price = round2(item.basePrice * factor);
      const originalPrice = round2(item.basePrice * (1 + this.config.markup));

      return {
        itemId: item.id,
        platformId: this.platform.id,
        price,
        originalPrice,
        deliveryMinutes: this.platform.deliveryMinutes + (seed % 12),
        stock: 4 + (seed % 76),
        promo:
          this.config.promoText && seed % 3 === 0
            ? this.config.promoText
            : undefined,
      };
    });
  }
}
