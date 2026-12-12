import type {
  CompetitorResponse,
  MissingItemRow,
  PriceMatchRow,
} from "@/lib/types";

// 确定性伪随机，保证每次生成结果一致（演示用）
function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function rng(seed: string): () => number {
  let state = hash(seed) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// 69 码（13 位数字条码）
function barcode(index: number): string {
  const base = 690000000000 + ((index * 7919 * 104729) % 99999999);
  return String(base).padStart(13, "0");
}

interface SeedItem {
  name: string;
  category: string;
  spec: string;
  storeCategory: string;
  meituanCategory: string;
  base: number;
}

const MATCH_ITEMS: SeedItem[] = [
  { name: "布洛芬缓释胶囊", category: "解热镇痛", spec: "0.3g*20粒", storeCategory: "西药/解热镇痛", meituanCategory: "感冒用药", base: 18.6 },
  { name: "感冒灵颗粒", category: "感冒用药", spec: "10g*9袋", storeCategory: "中成药/感冒", meituanCategory: "感冒用药", base: 12.4 },
  { name: "维生素C片", category: "营养补充", spec: "100mg*100片", storeCategory: "保健品/维矿", meituanCategory: "营养保健", base: 8.9 },
  { name: "氯雷他定片", category: "抗过敏", spec: "10mg*12片", storeCategory: "西药/抗过敏", meituanCategory: "皮肤过敏", base: 16.8 },
  { name: "阿莫西林胶囊", category: "抗菌消炎", spec: "0.25g*24粒", storeCategory: "西药/抗菌", meituanCategory: "消炎抗菌", base: 22.5 },
  { name: "板蓝根颗粒", category: "感冒用药", spec: "10g*20袋", storeCategory: "中成药/感冒", meituanCategory: "感冒用药", base: 14.2 },
  { name: "对乙酰氨基酚片", category: "解热镇痛", spec: "0.5g*20片", storeCategory: "西药/解热镇痛", meituanCategory: "退热止痛", base: 9.8 },
  { name: "硝苯地平缓释片", category: "慢病用药", spec: "10mg*30片", storeCategory: "西药/心血管", meituanCategory: "高血压用药", base: 26.4 },
  { name: "蒙脱石散", category: "肠胃用药", spec: "3g*10袋", storeCategory: "西药/肠胃", meituanCategory: "止泻止吐", base: 19.6 },
  { name: "氧氟沙星滴眼液", category: "五官用药", spec: "5ml", storeCategory: "西药/眼科", meituanCategory: "眼药水", base: 15.3 },
  { name: "创可贴", category: "医用耗材", spec: "防水型*20片", storeCategory: "医疗器械/敷料", meituanCategory: "创口护理", base: 7.5 },
  { name: "医用外科口罩", category: "医用耗材", spec: "独立装*50只", storeCategory: "医疗器械/防护", meituanCategory: "口罩防护", base: 21.9 },
];

const MISSING_ITEMS: SeedItem[] = [
  { name: "维生素C泡腾片", category: "营养补充", spec: "1g*10片", storeCategory: "保健品/维矿", meituanCategory: "营养保健", base: 12.9 },
  { name: "氯雷他定糖浆", category: "抗过敏", spec: "100ml", storeCategory: "西药/抗过敏", meituanCategory: "皮肤过敏", base: 24.6 },
  { name: "连花清瘟胶囊", category: "感冒用药", spec: "0.35g*24粒", storeCategory: "中成药/感冒", meituanCategory: "感冒用药", base: 18.9 },
  { name: "布洛芬混悬液", category: "解热镇痛", spec: "100ml", storeCategory: "西药/解热镇痛", meituanCategory: "儿童退热", base: 22.8 },
  { name: "胰岛素针", category: "慢病用药", spec: "3ml*1支", storeCategory: "西药/糖尿病", meituanCategory: "糖尿病用药", base: 68.0 },
  { name: "生理性海水鼻喷", category: "五官用药", spec: "30ml", storeCategory: "医疗器械/鼻腔", meituanCategory: "鼻炎护理", base: 32.5 },
  { name: "酒精消毒棉片", category: "医用耗材", spec: "100片", storeCategory: "医疗器械/消毒", meituanCategory: "消毒用品", base: 13.9 },
  { name: "退热贴", category: "医用耗材", spec: "4贴装", storeCategory: "医疗器械/降温", meituanCategory: "退热护理", base: 11.6 },
];

function buildPriceMatches(): PriceMatchRow[] {
  return MATCH_ITEMS.map((item, index) => {
    const rand = rng(`match-${item.name}-${index}`);
    const competitorBase = round2(item.base * (0.82 + rand() * 0.16));
    const competitorOriginal = round2(competitorBase * (1.18 + rand() * 0.22));
    const competitorDiscount = round2(competitorBase * (0.9 + rand() * 0.08));
    // 我方价格：相对竞对在 -12% ~ +30% 之间波动
    const ourPrice = round2(competitorBase * (0.88 + rand() * 0.42));
    const priceGap = round2(ourPrice - competitorBase);
    const monthlySales = Math.round(40 + rand() * 420);

    let suggestion: PriceMatchRow["suggestion"] = "keep";
    let suggestedPrice = ourPrice;
    if (priceGap > 0.5) {
      suggestion = "lower";
      suggestedPrice = round2(competitorBase - 0.3);
    } else if (priceGap < -2.5) {
      suggestion = "raise";
      suggestedPrice = round2(ourPrice + Math.abs(priceGap) * 0.4);
    }

    return {
      barcode: barcode(index + 1),
      competitorName: item.name,
      competitorCategory: item.category,
      competitorMonthlySales: monthlySales,
      competitorOriginalPrice: competitorOriginal,
      competitorDiscountPrice: competitorDiscount,
      competitorBasePrice: competitorBase,
      ourName: item.name,
      ourPrice,
      priceGap,
      suggestion,
      suggestedPrice,
    };
  }).sort((a, b) => b.priceGap - a.priceGap);
}

function buildMissingItems(): MissingItemRow[] {
  return MISSING_ITEMS.map((item, index) => {
    const rand = rng(`missing-${item.name}-${index}`);
    const original = round2(item.base * (1.2 + rand() * 0.2));
    const discount = round2(item.base * (0.95 + rand() * 0.12));
    const godPrice = round2(discount * (0.78 + rand() * 0.12));
    const promos = ["满减", "9折 限1份", "神券", "第二件半价", "直降", ""];
    return {
      barcode: barcode(index + 101),
      spuId: String(100000000 + Math.floor(rand() * 899999999)),
      competitorName: item.name,
      spec: item.spec,
      storeCategory: item.storeCategory,
      meituanCategory: item.meituanCategory,
      monthlySales: Math.round(60 + rand() * 380),
      wantCount: Math.round(10 + rand() * 120),
      originalPrice: original,
      discountPrice: discount,
      godPrice,
      promo: promos[index % promos.length],
      stock: Math.round(3 + rand() * 47),
    };
  }).sort((a, b) => b.monthlySales - a.monthlySales);
}

export function buildCompetitorData(): CompetitorResponse {
  const priceMatches = buildPriceMatches();
  const missingItems = buildMissingItems();
  const overpriced = priceMatches.filter((row) => row.priceGap > 0.5);
  const maxPriceGap = priceMatches.length
    ? Math.max(...priceMatches.map((row) => row.priceGap))
    : 0;
  const potentialSavings = overpriced.reduce((sum, row) => sum + row.priceGap, 0);

  return {
    summary: {
      storeName: "演示药店（竞对门店）",
      platform: "美团闪购",
      capturedAt: new Date().toISOString(),
      totalSkus: priceMatches.length + missingItems.length,
      matchedCount: priceMatches.length,
      missingCount: missingItems.length,
      overpricedCount: overpriced.length,
      maxPriceGap: round2(maxPriceGap),
      potentialSavings: round2(potentialSavings),
    },
    priceMatches,
    missingItems,
    generatedAt: new Date().toISOString(),
  };
}
