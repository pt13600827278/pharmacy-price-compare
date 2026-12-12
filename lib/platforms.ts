import type { Platform } from "@/lib/types";

export const PLATFORMS: Platform[] = [
  {
    id: "meituan",
    name: "美团买药",
    shortName: "美团",
    color: "#f5c518",
    deliveryMinutes: 28,
    tagline: "同城快送",
  },
  {
    id: "eleme",
    name: "饿了么买药",
    shortName: "饿了么",
    color: "#2b8cff",
    deliveryMinutes: 32,
    tagline: "即时配送",
  },
  {
    id: "jdhealth",
    name: "京东健康",
    shortName: "京东",
    color: "#e1251b",
    deliveryMinutes: 45,
    tagline: "自营正品",
  },
  {
    id: "alihealth",
    name: "阿里健康",
    shortName: "阿里",
    color: "#ff6a00",
    deliveryMinutes: 55,
    tagline: "线上药房",
  },
  {
    id: "douyin",
    name: "抖音商城",
    shortName: "抖音",
    color: "#fe2c55",
    deliveryMinutes: 60,
    tagline: "直播优惠",
  },
];

export function getPlatformById(id: string): Platform | undefined {
  return PLATFORMS.find((platform) => platform.id === id);
}
