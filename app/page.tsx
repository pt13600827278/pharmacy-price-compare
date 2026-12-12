"use client";

import { useCallback, useEffect, useState } from "react";
import { PLATFORMS } from "@/lib/platforms";
import CompetitorDashboard from "@/components/CompetitorDashboard";
import { apiFetch } from "@/lib/apiClient";
import type { SortKey } from "@/lib/compare";
import type {
  ComparisonGroup,
  OperationResponse,
  Quote,
  RepriceTarget,
} from "@/lib/types";

const HOT_WORDS = ["布洛芬", "感冒", "口罩", "降压", "维生素C"];

const DEFAULT_OPS_ITEMS = [
  "布洛芬缓释胶囊",
  "感冒灵颗粒",
  "维生素C片",
  "阿莫西林胶囊",
  "板蓝根颗粒",
  "硝苯地平缓释片",
  "医用外科口罩",
  "对乙酰氨基酚片",
].join("\n");

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "price-asc", label: "最低价优先" },
  { value: "savings-desc", label: "差价最大优先" },
  { value: "delivery-asc", label: "送达最快优先" },
  { value: "name-asc", label: "商品名称" },
];

const TARGET_OPTIONS: { value: RepriceTarget; label: string }[] = [
  { value: "lowest", label: "抢占最低价" },
  { value: "below-avg", label: "低于平台均价" },
  { value: "margin", label: "保证目标毛利" },
];

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function money(value: number): string {
  return value.toFixed(2);
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export default function Home() {
  const [mode, setMode] = useState<"competitor" | "ops" | "consumer">("competitor");

  // 消费者比价状态
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [sort, setSort] = useState<SortKey>("price-asc");
  const [groups, setGroups] = useState<ComparisonGroup[]>([]);
  const [summary, setSummary] = useState<{
    lowestPrice: number | null;
    maxSavings: number | null;
    platformCount: number;
    groupCount: number;
    generatedAt: string;
  } | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 商家运营台状态
  const [opsItems, setOpsItems] = useState(DEFAULT_OPS_ITEMS);
  const [debouncedOpsItems, setDebouncedOpsItems] = useState(DEFAULT_OPS_ITEMS);
  const [opsTarget, setOpsTarget] = useState<RepriceTarget>("below-avg");
  const [opsMargin, setOpsMargin] = useState(25);
  const [opsBelow, setOpsBelow] = useState(5);
  const [opsData, setOpsData] = useState<OperationResponse | null>(null);
  const [opsLoading, setOpsLoading] = useState(false);
  const [opsError, setOpsError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedOpsItems(opsItems), 400);
    return () => window.clearTimeout(timer);
  }, [opsItems]);

  const loadData = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
        if (selectedPlatforms.length) params.set("platforms", selectedPlatforms.join(","));
        params.set("sort", sort);

        const response = await apiFetch(`/api/quotes?${params.toString()}`, { signal });
        if (!response.ok) throw new Error("接口请求失败");
        const payload = (await response.json()) as {
          groups: ComparisonGroup[];
          summary: typeof summary;
        };
        setGroups(payload.groups);
        setSummary(payload.summary);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("加载比价结果失败，请稍后重试");
          setGroups([]);
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [debouncedQuery, selectedPlatforms, sort],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const loadOps = useCallback(
    async (signal?: AbortSignal) => {
      setOpsLoading(true);
      setOpsError("");
      try {
        const response = await apiFetch("/api/operations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: debouncedOpsItems.split("\n"),
            target: opsTarget,
            marginTarget: opsMargin,
            belowPct: opsBelow,
          }),
          signal,
        });
        if (!response.ok) throw new Error("接口请求失败");
        setOpsData((await response.json()) as OperationResponse);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setOpsError("生成运营方案失败，请稍后重试");
        }
      } finally {
        setOpsLoading(false);
      }
    },
    [debouncedOpsItems, opsTarget, opsMargin, opsBelow],
  );

  useEffect(() => {
    if (mode !== "ops") return;
    const controller = new AbortController();
    void loadOps(controller.signal);
    return () => controller.abort();
  }, [mode, loadOps]);

  function togglePlatform(id: string) {
    setSelectedPlatforms((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function toggleExpanded(id: string) {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  }

  function exportCsv() {
    if (!opsData?.rows.length) return;
    const header = [
      "商品",
      "规格",
      "成本价",
      "最低价",
      "平台均价",
      "建议价",
      "建议平台",
      "当前毛利%",
      "建议毛利%",
      "库存预警",
    ];
    const lines = opsData.rows.map((row) => [
      row.name,
      row.spec,
      money(row.cost),
      money(row.lowestPrice),
      money(row.averagePrice),
      money(row.suggestedPrice),
      PLATFORMS.find((platform) => platform.id === row.suggestedPlatformId)?.name ?? "",
      money(row.currentMargin),
      money(row.suggestedMargin),
      row.stockAlert ? "是" : "否",
    ]);
    const csv = `\uFEFF${[header, ...lines].map((line) => line.map(csvCell).join(",")).join("\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "药店比价运营方案.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">药</span>
          <div>
            <div className="brand-name">药价通</div>
            <div className="brand-sub">药店外卖 · 多平台比价运营</div>
          </div>
        </div>
        <span className="live-badge">
          <span className="live-dot" /> 演示数据实时生成
        </span>
      </header>

      <nav className="mode-tabs" aria-label="工作模式">
        <button
          className={mode === "competitor" ? "active" : ""}
          onClick={() => setMode("competitor")}
          aria-pressed={mode === "competitor"}
        >
          竞对门店
        </button>
        <button
          className={mode === "ops" ? "active" : ""}
          onClick={() => setMode("ops")}
          aria-pressed={mode === "ops"}
        >
          商家运营台
        </button>
        <button
          className={mode === "consumer" ? "active" : ""}
          onClick={() => setMode("consumer")}
          aria-pressed={mode === "consumer"}
        >
          消费者比价
        </button>
      </nav>

      {mode === "competitor" ? (
        <CompetitorDashboard />
      ) : mode === "ops" ? (
        <>
          <section className="hero ops-hero">
            <h1>
              药店外卖 <span>比价运营台</span>
            </h1>
            <p>批量导入商品，一次生成多平台价格矩阵、调价建议、毛利测算与库存预警。</p>
          </section>

          <section className="ops-panel">
            <div className="ops-input-card">
              <label className="field-label" htmlFor="ops-items">
                商品清单（每行一个，最多 50 个）
              </label>
              <textarea
                id="ops-items"
                value={opsItems}
                onChange={(event) => setOpsItems(event.target.value)}
                rows={5}
                spellCheck={false}
              />
              <div className="ops-controls">
                <label className="field-label">
                  调价目标
                  <select
                    value={opsTarget}
                    onChange={(event) => setOpsTarget(event.target.value as RepriceTarget)}
                  >
                    {TARGET_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                {opsTarget === "below-avg" && (
                  <label className="field-label">
                    低于均价
                    <span className="inline-field">
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={opsBelow}
                        onChange={(event) => setOpsBelow(Number(event.target.value))}
                      />
                      %
                    </span>
                  </label>
                )}
                {opsTarget === "margin" && (
                  <label className="field-label">
                    目标毛利
                    <span className="inline-field">
                      <input
                        type="number"
                        min={0}
                        max={90}
                        value={opsMargin}
                        onChange={(event) => setOpsMargin(Number(event.target.value))}
                      />
                      %
                    </span>
                  </label>
                )}
                <button className="primary-btn" onClick={() => void loadOps()}>
                  {opsLoading ? "生成中…" : "生成运营方案"}
                </button>
                <button className="ghost-btn" onClick={exportCsv} disabled={!opsData?.rows.length}>
                  导出 CSV
                </button>
              </div>
              {opsError && <div className="notice error">{opsError}</div>}
              {opsData && opsData.unmatched.length > 0 && (
                <div className="notice warn">
                  未识别商品：{opsData.unmatched.join("、")}（已跳过）
                </div>
              )}
            </div>

            <div className="stats ops-stats">
              <div className="stat-card accent">
                <span className="stat-label">分析 SKU</span>
                <strong className="stat-value">{opsData?.rows.length ?? 0}</strong>
                <span className="stat-hint">成功匹配的药品数</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">建议调价</span>
                <strong className="stat-value">
                  {opsData?.rows.filter((row) => row.suggestedPrice < row.lowestPrice).length ?? 0}
                </strong>
                <span className="stat-hint">建议价低于当前最低价</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">平均毛利</span>
                <strong className="stat-value">
                  {opsData?.rows.length
                    ? `${money(
                        opsData.rows.reduce((sum, row) => sum + row.currentMargin, 0) /
                          opsData.rows.length,
                      )}%`
                    : "—"}
                </strong>
                <span className="stat-hint">按当前最低价测算</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">库存预警</span>
                <strong className="stat-value">
                  {opsData?.rows.filter((row) => row.stockAlert).length ?? 0}
                </strong>
                <span className="stat-hint">存在平台库存低于 10</span>
              </div>
            </div>

            <div className="matrix-card">
              <div className="matrix-title">
                <h2>多平台价格矩阵与调价建议</h2>
                <span>{opsData ? `更新于 ${formatTime(opsData.generatedAt)}` : ""}</span>
              </div>
              {opsLoading && !opsData ? (
                <div className="notice">正在汇总平台报价…</div>
              ) : opsData?.rows.length ? (
                <div className="matrix-wrap">
                  <table className="matrix">
                    <thead>
                      <tr>
                        <th>商品</th>
                        <th>成本</th>
                        {opsData.platforms.map((platform) => (
                          <th key={platform.id}>
                            <span className="dot" style={{ background: platform.color }} />
                            {platform.shortName}
                          </th>
                        ))}
                        <th>最低价</th>
                        <th>建议价</th>
                        <th>建议平台</th>
                        <th>毛利</th>
                        <th>建议毛利</th>
                        <th>状态</th>
                      </tr>
                    </thead>
                    <tbody>
                      {opsData.rows.map((row) => (
                        <tr key={row.itemId}>
                          <td className="matrix-product">
                            <strong>{row.name}</strong>
                            <span>{row.spec}</span>
                          </td>
                          <td>¥{money(row.cost)}</td>
                          {opsData.platforms.map((platform) => {
                            const cell = row.cells.find((item) => item.platformId === platform.id);
                            return (
                              <td
                                key={platform.id}
                                className={cell?.price === row.lowestPrice ? "cell-low" : ""}
                                title={cell?.promo ?? ""}
                              >
                                {cell ? `¥${money(cell.price)}` : "—"}
                                {cell && cell.stock < 10 && <span className="stock-warn">缺</span>}
                              </td>
                            );
                          })}
                          <td className="cell-low">¥{money(row.lowestPrice)}</td>
                          <td className="cell-suggest">¥{money(row.suggestedPrice)}</td>
                          <td>
                            {PLATFORMS.find((platform) => platform.id === row.suggestedPlatformId)
                              ?.shortName ?? "—"}
                          </td>
                          <td>{money(row.currentMargin)}%</td>
                          <td>{money(row.suggestedMargin)}%</td>
                          <td>
                            {row.stockAlert ? (
                              <span className="status-pill warn-pill">库存预警</span>
                            ) : (
                              <span className="status-pill ok-pill">正常</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="notice">没有匹配的药品，请检查商品清单。</div>
              )}
            </div>

            {opsData && (
              <div className="analytics-grid">
                <div className="panel">
                  <h3>时段订单分布</h3>
                  <table className="mini-table">
                    <thead>
                      <tr>
                        <th>时段</th>
                        {opsData.platforms.map((platform) => (
                          <th key={platform.id}>{platform.shortName}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {opsData.analytics.hourly.map((row) => (
                        <tr key={row.slot}>
                          <td>{row.slot}</td>
                          {row.orders.map((orders, index) => (
                            <td key={index}>{orders}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="panel">
                  <h3>品类毛利</h3>
                  <table className="mini-table">
                    <thead>
                      <tr>
                        <th>品类</th>
                        <th>SKU</th>
                        <th>平均毛利</th>
                      </tr>
                    </thead>
                    <tbody>
                      {opsData.analytics.category.map((row) => (
                        <tr key={row.category}>
                          <td>{row.category}</td>
                          <td>{row.skuCount}</td>
                          <td>{money(row.avgMargin)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="panel">
                  <h3>平台复购率</h3>
                  <table className="mini-table">
                    <thead>
                      <tr>
                        <th>平台</th>
                        <th>90 天复购</th>
                      </tr>
                    </thead>
                    <tbody>
                      {opsData.analytics.repurchase.map((row) => (
                        <tr key={row.platform}>
                          <td>{row.platform}</td>
                          <td>{row.rate}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <section className="hero">
            <h1>
              一次搜索，<span>看清每个平台的药价</span>
            </h1>
            <p>覆盖美团买药、饿了么买药、京东健康、阿里健康、抖音商城，自动找出最低价与最大差价。</p>

            <div className="search-box">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m16.5 16.5 4 4" />
              </svg>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索药品名称、品牌或症状，例如：布洛芬、感冒、降压"
                aria-label="搜索药品"
              />
              {query && (
                <button className="clear-btn" onClick={() => setQuery("")} aria-label="清空搜索">
                  ×
                </button>
              )}
            </div>

            <div className="hot-words">
              <span>热门搜索</span>
              {HOT_WORDS.map((word) => (
                <button key={word} onClick={() => setQuery(word)} className="hot-word">
                  {word}
                </button>
              ))}
            </div>
          </section>

          <section className="stats" aria-label="比价概览">
            <div className="stat-card accent">
              <span className="stat-label">当前最低价</span>
              <strong className="stat-value">
                {summary?.lowestPrice != null ? `¥${money(summary.lowestPrice)}` : "—"}
              </strong>
              <span className="stat-hint">所有平台中的最优报价</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">最大可省</span>
              <strong className="stat-value">
                {summary?.maxSavings != null ? `¥${money(summary.maxSavings)}` : "—"}
              </strong>
              <span className="stat-hint">同商品平台间最高差价</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">覆盖平台</span>
              <strong className="stat-value">{summary?.platformCount ?? PLATFORMS.length}</strong>
              <span className="stat-hint">可自由筛选对比范围</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">更新时刻</span>
              <strong className="stat-value small">
                {summary ? formatTime(summary.generatedAt) : "—"}
              </strong>
              <span className="stat-hint">每次查询重新生成报价</span>
            </div>
          </section>

          <section className="results">
            <div className="toolbar">
              <div className="platform-filters">
                <span className="toolbar-label">平台</span>
                {PLATFORMS.map((platform) => {
                  const active =
                    selectedPlatforms.length === 0 || selectedPlatforms.includes(platform.id);
                  return (
                    <button
                      key={platform.id}
                      onClick={() => togglePlatform(platform.id)}
                      className={`platform-chip ${active ? "active" : ""}`}
                      aria-pressed={active}
                    >
                      <span className="dot" style={{ background: platform.color }} />
                      {platform.shortName}
                    </button>
                  );
                })}
              </div>
              <div className="toolbar-right">
                <span className="result-count">
                  {loading ? "查询中…" : `共 ${summary?.groupCount ?? 0} 个商品`}
                </span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortKey)}
                  aria-label="排序方式"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && <div className="notice error">{error}</div>}

            {loading && !groups.length && <div className="notice">正在汇总各平台报价…</div>}

            {!loading && !error && groups.length === 0 && (
              <div className="notice">没有找到相关药品，换个关键词试试，例如「布洛芬」或「口罩」。</div>
            )}

            <div className="group-list">
              {groups.map((group) => (
                <article className="group-card" key={group.itemId}>
                  <div className="group-head">
                    <div className="product-info">
                      <div className="product-title">
                        {group.name}
                        <span className="category-tag">{group.category}</span>
                      </div>
                      <div className="product-meta">
                        {group.spec} · {group.manufacturer}
                      </div>
                      <div className="saving-line">
                        最高比最低贵 <strong>¥{money(group.savings)}</strong>
                        <span className="saving-pill">省 {Math.round(group.savingsRate * 100)}%</span>
                      </div>
                    </div>

                    <div className="best-price">
                      <span>最低到手价</span>
                      <strong>¥{money(group.best.price)}</strong>
                      <del>¥{money(group.best.originalPrice)}</del>
                      <div className="best-platform">
                        <span className="dot" style={{ background: group.best.platformColor }} />
                        {group.best.platformName} · 约 {group.best.deliveryMinutes} 分钟送达
                      </div>
                    </div>

                    <button
                      className="expand-btn"
                      onClick={() => toggleExpanded(group.itemId)}
                      aria-expanded={Boolean(expanded[group.itemId])}
                    >
                      {expanded[group.itemId] ? "收起比价" : "查看比价"}
                      <span className={expanded[group.itemId] ? "caret up" : "caret"}>⌄</span>
                    </button>
                  </div>

                  {expanded[group.itemId] && (
                    <div className="quote-list">
                      <div className="quote-row quote-header">
                        <span>平台</span>
                        <span>价格对比</span>
                        <span>到手价</span>
                        <span>配送</span>
                      </div>
                      {group.quotes.map((quote: Quote) => (
                        <div className="quote-row" key={quote.platformId}>
                          <div className="quote-platform">
                            <span className="dot" style={{ background: quote.platformColor }} />
                            <div>
                              <strong>{quote.platformName}</strong>
                              {quote.promo && <em>{quote.promo}</em>}
                            </div>
                            {quote.price === group.best.price && (
                              <span className="best-tag">最低</span>
                            )}
                          </div>
                          <div className="bar-track">
                            <div
                              className={`bar-fill ${quote.price === group.best.price ? "lowest" : ""}`}
                              style={{
                                width: `${Math.max(12, (quote.price / group.highest.price) * 100)}%`,
                              }}
                            />
                          </div>
                          <div className="quote-price">
                            <strong>¥{money(quote.price)}</strong>
                            <del>¥{money(quote.originalPrice)}</del>
                          </div>
                          <div className="quote-delivery">
                            {quote.deliveryMinutes} 分钟
                            <span>库存 {quote.stock}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      <footer>
        本页面为功能演示，报价由本地适配器生成，不构成真实购买建议或经营决策依据。接入真实平台数据需替换为对应的
        PriceAdapter 实现。
      </footer>
    </main>
  );
}
