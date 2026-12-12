import type { CatalogItem } from "@/lib/types";

export const CATALOG: CatalogItem[] = [
  {
    id: "ibuprofen",
    name: "布洛芬缓释胶囊",
    spec: "0.3g × 24粒",
    manufacturer: "中美史克",
    category: "解热镇痛",
    basePrice: 18.8,
    keywords: ["止痛", "发热", "布洛芬"],
  },
  {
    id: "ganmaoling",
    name: "感冒灵颗粒",
    spec: "10g × 9袋",
    manufacturer: "三九医药",
    category: "感冒用药",
    basePrice: 16.5,
    keywords: ["感冒", "头痛", "颗粒"],
  },
  {
    id: "amoxicillin",
    name: "阿莫西林胶囊",
    spec: "0.25g × 24粒",
    manufacturer: "联邦制药",
    category: "抗菌消炎",
    basePrice: 12.9,
    keywords: ["消炎", "抗生素", "阿莫西林"],
  },
  {
    id: "vitaminc",
    name: "维生素C片",
    spec: "100mg × 100片",
    manufacturer: "华北制药",
    category: "营养补充",
    basePrice: 9.9,
    keywords: ["维C", "补充", "维生素"],
  },
  {
    id: "banlangen",
    name: "板蓝根颗粒",
    spec: "10g × 20袋",
    manufacturer: "白云山",
    category: "感冒用药",
    basePrice: 15.8,
    keywords: ["清热", "感冒", "颗粒"],
  },
  {
    id: "loratadine",
    name: "氯雷他定片",
    spec: "10mg × 12片",
    manufacturer: "开瑞坦",
    category: "抗过敏",
    basePrice: 24.6,
    keywords: ["过敏", "鼻炎", "氯雷他定"],
  },
  {
    id: "metformin",
    name: "盐酸二甲双胍片",
    spec: "0.5g × 30片",
    manufacturer: "格华止",
    category: "慢病用药",
    basePrice: 28.5,
    keywords: ["降糖", "糖尿病", "二甲双胍"],
  },
  {
    id: "nifedipine",
    name: "硝苯地平缓释片",
    spec: "10mg × 30片",
    manufacturer: "伲福达",
    category: "慢病用药",
    basePrice: 22.4,
    keywords: ["降压", "高血压", "硝苯地平"],
  },
  {
    id: "mask",
    name: "医用外科口罩",
    spec: "独立包装 × 50只",
    manufacturer: "振德医疗",
    category: "医疗器械",
    basePrice: 19.9,
    keywords: ["口罩", "防护", "医用"],
  },
  {
    id: "thermometer",
    name: "电子体温计",
    spec: "1支装",
    manufacturer: "鱼跃医疗",
    category: "医疗器械",
    basePrice: 29.9,
    keywords: ["体温计", "测温", "电子"],
  },
  {
    id: "bandage",
    name: "防水创可贴",
    spec: "100片装",
    manufacturer: "邦迪",
    category: "医疗器械",
    basePrice: 13.5,
    keywords: ["止血", "伤口", "创可贴"],
  },
  {
    id: "paracetamol",
    name: "对乙酰氨基酚片",
    spec: "0.5g × 20片",
    manufacturer: "扑热息痛",
    category: "解热镇痛",
    basePrice: 8.9,
    keywords: ["退烧", "止痛", "扑热息痛"],
  },
];

export function searchCatalog(query: string): CatalogItem[] {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return CATALOG;

  return CATALOG.filter((item) => {
    const searchable = [
      item.name,
      item.spec,
      item.manufacturer,
      item.category,
      ...item.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return searchable.includes(keyword);
  });
}
