// Pieces merged into the GreenCycle calculator from the ITP_Final_My_Part
// Eco Footprint Calculator: a live eco score while typing, tips, and a CSV export.
import React, { useMemo } from "react";
import "./CalculatorExtras.css";

export const EMISSIONS = { bottles: 0.1, bags: 0.05, straws: 0.01, containers: 0.2, wrappers: 0.03 };
const BASELINE_FOOTPRINT = 3.9;
const toInt = (v) => Number.parseInt(v, 10) || 0;

export function LiveEcoScore({ bottles, bags, straws, containers, wrappers }) {
  const input = { bottles: toInt(bottles), bags: toInt(bags), straws: toInt(straws), containers: toInt(containers), wrappers: toInt(wrappers) };
  const { footprint, score, tone, totalItems, tips } = useMemo(() => {
    const fp = Object.keys(EMISSIONS).reduce((s, k) => s + input[k] * EMISSIONS[k], 0);
    const sc = Math.round(Math.min(100, Math.max(0, 100 - (fp / BASELINE_FOOTPRINT) * 100)));
    const t = [];
    if (input.bottles) t.push("Carry a reusable water bottle.");
    if (input.bags) t.push("Use reusable shopping bags.");
    if (input.straws) t.push("Skip plastic straws or carry a reusable one.");
    if (input.containers) t.push("Pack food in reusable containers.");
    if (input.wrappers) t.push("Choose low-packaging or bulk products.");
    if (!t.length) t.push("Great work. Keep minimising single-use plastic.");
    return {
      footprint: fp,
      score: sc,
      tone: sc >= 80 ? "good" : sc >= 45 ? "mid" : "low",
      totalItems: Object.values(input).reduce((a, b) => a + b, 0),
      tips: t,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bottles, bags, straws, containers, wrappers]);

  return (
    <div className="live-eco-score" data-testid="live-eco-score">
      <div className={`live-score-card ${tone}`}>
        <span className="live-label">Live eco score</span>
        <strong>{score} / 100</strong>
        <div className="live-track" aria-hidden="true">
          <div className="live-fill" style={{ width: `${score}%` }} />
        </div>
      </div>
      <div className="live-stats">
        <div><span>Items</span><strong>{totalItems}</strong></div>
        <div><span>Footprint</span><strong>{footprint.toFixed(2)} kg CO2e</strong></div>
      </div>
      <ul className="live-tips">{tips.map((t) => <li key={t}>{t}</li>)}</ul>
    </div>
  );
}

export function downloadCsvReport(records) {
  const rows = [
    ["Date", "Bottles", "Bags", "Straws", "Containers", "Wrappers", "Carbon Footprint (kg CO2e)", "Eco Score"],
    ...records.map((r) => [
      new Date(r.date || r.timestamp).toLocaleString(),
      r.bottles, r.bags, r.straws, r.containers, r.wrappers,
      Number(r.carbonFootprint).toFixed(2),
      r.points ?? r.ecoScore ?? "",
    ]),
  ];
  const csv = rows.map((row) => row.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = window.URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "plastic_usage_report.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

export function localHistory() {
  try {
    return JSON.parse(localStorage.getItem("plasticUsageHistory") || "[]");
  } catch (e) {
    return [];
  }
}
