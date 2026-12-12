"use client";

import { useCallback, useEffect, useState } from "react";
import { PLATFORMS } from "@/lib/platforms";
import type { SortKey } from "@/lib/compare";
import type { ComparisonGroup, Quote } from "@/lib/types";

const HOT_WORDS = ["布洛芬", "感冒", "口罩", "降压", "维生素C"];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "price-asc", label: "最低价优先" },
  { value: "savings-desc", label: "差价最大优先" },
  { value: "delivery-asc", label: "送达最快优先" },
  { value: "name-asc", label: "商品名称" },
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

export default function Home() {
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

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loadData = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
        if (selectedPlatforms.length) params.set("platforms", selectedPlatforms.join(","));
        params.set("sort", sort);

        const response = await fetch(`/api/quotes?${params.toString()}`, { signal });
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

  function togglePlatform(id: string) {
    setSelectedPlatforms((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function toggleExpanded(id: string) {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">药</span>
          <div>
            <div className="brand-name">药价通</div>
            <div className="brand-sub">药店外卖 · 多平台比价</div>
          </div>
        </div>
        <span className="live-badge">
          <span className="live-dot" /> 演示数据实时生成
        </span>
      </header>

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

        {loading && !groups.length && (
          <div className="notice">正在汇总各平台报价…</div>
        )}

        {!loading && !error && groups.length === 0 && (
          <div className="notice">
            没有找到相关药品，换个关键词试试，例如「布洛芬」或「口罩」。
          </div>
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
                        {quote.price === group.best.price && <span className="best-tag">最低</span>}
                      </div>
                      <div className="bar-track">
                        <div
                          className={`bar-fill ${quote.price === group.best.price ? "lowest" : ""}`}
                          style={{ width: `${Math.max(12, (quote.price / group.highest.price) * 100)}%` }}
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

      <footer>
        本页面为功能演示，报价由本地适配器生成，不构成真实购买建议。接入真实平台数据需替换为对应的
        PriceAdapter 实现。
      </footer>
    </main>
  );
}
