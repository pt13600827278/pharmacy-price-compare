# 药价通 · 药店外卖多平台比价系统

一个从零搭建的全栈 Web 应用，包含两种模式：

- **商家运营台（默认）**：批量导入商品，生成多平台价格矩阵、调价建议、毛利测算、库存预警和运营分析表，可导出 CSV。
- **消费者比价**：输入药品名称，一次对比各平台到手价、配送时效与促销信息，自动标出最低价与最大差价。

> 当前版本使用**内置模拟数据 + 可插拔适配器**，开箱即用；接入真实平台时只需实现 `PriceAdapter` 接口并注册即可，不需要改前端。

## 功能

### 商家运营台
- 批量商品清单（每行一个，最多 50 个）
- 多平台价格矩阵：美团买药、饿了么买药、京东健康、阿里健康、抖音商城
- 三种调价目标：抢占最低价、低于平台均价、保证目标毛利
- 成本与毛利测算、建议价与建议平台
- 库存预警（任一平台库存低于 10）
- 运营分析：时段订单分布、品类毛利、平台复购率
- 一键导出 CSV 运营方案

### 消费者比价
- 药品搜索：支持药品名、规格、厂家、品类、症状关键词
- 平台筛选与 4 种排序
- 汇总看板：最低价、最大可省、覆盖平台、更新时间

## 技术栈

- Next.js 14（App Router）+ TypeScript
- Next.js Route Handlers 作为后端 API
- 零外部 UI 依赖，原生 CSS

## 本地运行

```bash
npm install
npm run dev
```

打开 <http://localhost:3000>。

生产构建：

```bash
npm run build
npm start
```

类型检查：

```bash
npm run typecheck
```

## 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/operations` | 批量生成价格矩阵、调价建议、毛利与运营分析 |
| GET | `/api/quotes?q=布洛芬&platforms=meituan,jdhealth&sort=price-asc` | 查询消费者比价结果 |
| GET | `/api/platforms` | 获取平台列表 |
| GET | `/api/health` | 健康检查 |

`/api/operations` 请求体示例：

```json
{
  "items": ["布洛芬缓释胶囊", "感冒灵颗粒"],
  "target": "below-avg",
  "belowPct": 5,
  "marginTarget": 25
}
```

`target` 可选：`lowest` / `below-avg` / `margin`。

## 目录结构

```text
app/
  api/health/route.ts       健康检查
  api/platforms/route.ts    平台列表
  api/quotes/route.ts       消费者比价查询
  api/operations/route.ts   商家运营比价
  page.tsx                  主界面（运营台 + 消费者比价）
  globals.css               样式
lib/
  adapters/index.ts         适配器注册表
  adapters/types.ts         PriceAdapter 接口与模拟实现
  catalog.ts                药品目录与搜索
  compare.ts                比价、分组与排序
  platforms.ts              平台定义
  types.ts                  共享类型
```

## 接入真实平台

实现 `lib/adapters/types.ts` 中的 `PriceAdapter` 接口：

```ts
export interface PriceAdapter {
  readonly platform: Platform;
  fetchQuotes(items: CatalogItem[]): Promise<RawQuote[]>;
}
```

然后在 `lib/adapters/index.ts` 的注册表中替换 `MockPriceAdapter`。前端和 API 无需改动。

## 说明

本项目报价由确定性哈希算法基于本地商品库生成，用于演示比价流程与交互，**不是真实药品售价，也不构成购买或经营决策建议**。真实平台数据通常受开放平台授权、反爬规则与合规要求约束，请在获得授权后接入。
