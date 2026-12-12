"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  CompetitorResponse,
  MissingItemRow,
  PriceMatchRow,
} from "@/lib/types";
import { apiFetch } from "@/lib/apiClient";

function money(value: number): string {
  return value.toFixed(2);
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function GapBar({ gap }: { gap: number }) {
  const width = Math.min(100, Math.abs(gap) * 12);
  const positive = gap > 0;
  return (
    <div className="gap-track" title={positive ? "我方偏贵" : "我方有优势"}>
      <div className={`bar-fill ${positive ? "gap-high" : "gap-low"}`} style={{ width: `${Math.max(6, width)}%` }} />
    </div>
  );
}

export default function CompetitorBoard() {
  const [data, setData] = useState<CompetitorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matchSort, setMatchSort] = useState<"gap" | "sales">("gap");

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/api/competitor", { signal });
      if (!response.ok) throw new Error("接口请求失败");
      setData((await response.json()) as CompetitorResponse);
    } catch (err) {
      if ((err as Error).name !== "AbortError") setError("加载竞对数据失败，请稍后重试");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  function exportCsv() {
    if (!data) return;
    const header = [
      "69条码", "竞对商品", "竞对分类", "月销", "竞对原价", "竞对折扣价", "竞对基准价",
      "我方价格", "价差(我方-竞对)", "建议动作", "建议价",
    ];
    const lines = data.priceMatches.map((row) => [
      row.barcode,
      row.competitorName,
      row.competitorCategory,
      row.competitorMonthlySales,
      money(row.competitorBasePrice === 0 ? 0 : row.competitorOriginalPrice),
      money(row.competitorDiscountPrice),
      money(row.competitorBasePrice),
      money(row.ourPrice),
      money(row.priceGap),
      row.suggestion === "lower" ? "降价对标" : row.suggestion === "raise" ? "可提价" : "保持",
      money(row.suggestedPrice),
    ]);
    const csv = `\uFEFF${[header, ...lines].map((line) => line.map(csvCell).join(",")).join("\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "竞对门店比价清单.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const sortedMatches = data
    ? [...data.priceMatches].sort((a, b) =>
        matchSort === "gap"
          ? b.priceGap - a.priceGap
          : b.competitorMonthlySales - a.competitorMonthlySales,
      )
    : [];

  return (
    <>
      <section className="hero ops-hero">
        <h1>
          竞对门店 <span>采集与比价看板</span>
        </h1>
        <p>对标美团闪购同商圈门店：同条码价格比对、调价建议、热销缺品一屏掌握。</p>
      </section>

      {error && <div className="notice error">{error}</div>}
      {loading && !data ? (
        <div className="notice">正在汇总竞对门店数据…</div>
      ) : data ? (
        <div className="ops-panel">
          {/* 门店概览条 */}
          <div className="store-overview">
            <div className="store-identity">
              <span className="store-badge">竞对门店</span>
              <div>
                <strong>{data.summary.storeName}</strong>
                <span>{data.summary.platform} · 采集于 {formatTime(data.summary.capturedAt)}</span>
              </div>
            </div>
            <button className="ghost-btn" onClick={exportCsv}>
              导出比价清单 CSV
            </button>
          </div>

          {/* 汇总指标 */}
          <div className="stats ops-stats">
            <div className="stat-card accent">
              <span className="stat-label">采集 SKU</span>
              <strong className="stat-value">{data.summary.totalSkus}</strong>
              <span className="stat-hint">同码 {data.summary.matchedCount} · 缺品 {data.summary.missingCount}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">我方偏贵</span>
              <strong className="stat-value danger">{data.summary.overpricedCount}</strong>
              <span className="stat-hint">价差 &gt; ¥0.5 需对标</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">最大价差</span>
              <strong className="stat-value">¥{money(data.summary.maxPriceGap)}</strong>
              <span className="stat-hint">我方高于竞对最多</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">可调价空间</span>
              <strong className="stat-value">¥{money(data.summary.potentialSavings)}</strong>
              <span className="stat-hint">偏贵商品价差合计</span>
            </div>
          </div>

          {/* 同条码比价清单 */}
          <div className="matrix-card">
            <div className="matrix-title">
              <h2>同条码比价清单（69 码）</h2>
              <div className="matrix-tools">
                <select
                  value={matchSort}
                  onChange={(event) => setMatchSort(event.target.value as "gap" | "sales")}
                  aria-label="排序方式"
                >
                  <option value="gap">按价差排序</option>
                  <option value="sales">按月销排序</option>
                </select>
                <span>更新于 {formatTime(data.generatedAt)}</span>
              </div>
            </div>
            <div className="matrix-wrap">
              <table className="matrix">
                <thead>
                  <tr>
                    <th>69 码 / 商品</th>
                    <th>月销</th>
                    <th>竞对原价</th>
                    <th>竞对折扣价</th>
                    <th>竞对基准价</th>
                    <th>我方价格</th>
                    <th>价差</th>
                    <th>价格对比</th>
                    <th>建议动作</th>
                    <th>建议价</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedMatches.map((row: PriceMatchRow) => (
                    <tr key={row.barcode}>
                      <td className="matrix-product">
                        <strong>{row.competitorName}</strong>
                        <span>{row.barcode} · {row.competitorCategory}</span>
                      </td>
                      <td>{row.competitorMonthlySales}</td>
                      <td><del>¥{money(row.competitorOriginalPrice)}</del></td>
                      <td>¥{money(row.competitorDiscountPrice)}</td>
                      <td className="cell-low">¥{money(row.competitorBasePrice)}</td>
                      <td>¥{money(row.ourPrice)}</td>
                      <td className={row.priceGap > 0.5 ? "gap-positive" : "gap-negative"}>
                        {row.priceGap > 0 ? "+" : ""}¥{money(row.priceGap)}
                      </td>
                      <td className="gap-cell"><GapBar gap={row.priceGap} /></td>
                      <td>
                        {row.suggestion === "lower" ? (
                          <span className="status-pill danger-pill">降价对标</span>
                        ) : row.suggestion === "raise" ? (
                          <span className="status-pill raise-pill">可提价</span>
                        ) : (
                          <span className="status-pill ok-pill">保持</span>
                        )}
                      </td>
                      <td className="cell-suggest">¥{money(row.suggestedPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 竞对热销我方缺品 TOP */}
          <div className="matrix-card">
            <div className="matrix-title">
              <h2>竞对热销 · 我方缺品 TOP</h2>
              <span>按竞对月销排序，优先考虑引进</span>
            </div>
            <div className="matrix-wrap">
              <table className="matrix">
                <thead>
                  <tr>
                    <th>竞对商品 / 规格</th>
                    <th>店内分类</th>
                    <th>美团类目</th>
                    <th>月销</th>
                    <th>想买</th>
                    <th>原价</th>
                    <th>折扣价</th>
                    <th>神价到手</th>
                    <th>促销</th>
                    <th>库存</th>
                  </tr>
                </thead>
                <tbody>
                  {data.missingItems.map((row: MissingItemRow) => (
                    <tr key={row.spuId}>
                      <td className="matrix-product">
                        <strong>{row.competitorName}</strong>
                        <span>{row.spec}</span>
                      </td>
                      <td>{row.storeCategory}</td>
                      <td>{row.meituanCategory}</td>
                      <td className="cell-low">{row.monthlySales}</td>
                      <td>{row.wantCount}</td>
                      <td><del>¥{money(row.originalPrice)}</del></td>
                      <td>¥{money(row.discountPrice)}</td>
                      <td className="cell-suggest">¥{money(row.godPrice)}</td>
                      <td>{row.promo ? <span className="promo-tag">{row.promo}</span> : "—"}</td>
                      <td>{row.stock < 10 ? <span className="stock-warn">{row.stock} 缺</span> : row.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
