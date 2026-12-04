import React, { useMemo, useState } from "react";
import {
  CommodityFamily,
  SupplyQualityResult,
  buildVerificationDossierJson
} from "../engines/cbamEngine";
import { TranslationBundle } from "../i18n/translations";

export interface PcafMixState {
  tier1: number;
  tier2: number;
  tier3: number;
  tier4: number;
  tier5: number;
}

interface SupplyQualityPanelProps {
  quality: SupplyQualityResult;
  commodityFamily: CommodityFamily;
  secondaryScrapPct: number;
  pcafMix: PcafMixState;
  reportingYear: number;
  importerEori: string;
  installationId: string;
  verifierAccreditationId: string;
  onChangeCommodityFamily: (family: CommodityFamily) => void;
  onChangeSecondaryScrapPct: (pct: number) => void;
  onChangePcafMix: (mix: PcafMixState) => void;
  onChangeReportingYear: (year: number) => void;
  onVerifyTier1AndBoost65Scrap: () => void;
  onLoadUnverifiedStressBaseline: () => void;
  t: TranslationBundle;
}

function fmtEurCompact(value: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${sign}EUR ${(abs / 1_000_000).toFixed(2)}M`;
  }
  return `${sign}EUR ${abs.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * Rebalances the other PCAF tiers deterministically so total BOM share always equals 100%.
 */
function rebalancePcafMix(
  current: PcafMixState,
  changedKey: keyof PcafMixState,
  newValue: number
): PcafMixState {
  const clamped = Math.max(0, Math.min(100, Math.round(newValue)));
  const keys: (keyof PcafMixState)[] = ["tier1", "tier2", "tier3", "tier4", "tier5"];
  const otherKeys = keys.filter((k) => k !== changedKey);
  const remainingTarget = 100 - clamped;
  const otherSum = otherKeys.reduce((acc, k) => acc + current[k], 0);

  const next: PcafMixState = { ...current, [changedKey]: clamped };
  if (remainingTarget === 0) {
    for (const k of otherKeys) next[k] = 0;
    return next;
  }

  if (otherSum === 0) {
    // Distribute remainder to tier4 (default fallback) or tier1
    const sinkKey: keyof PcafMixState = changedKey === "tier4" ? "tier1" : "tier4";
    for (const k of otherKeys) next[k] = k === sinkKey ? remainingTarget : 0;
    return next;
  }

  let assigned = 0;
  otherKeys.forEach((k, idx) => {
    if (idx === otherKeys.length - 1) {
      next[k] = Math.max(0, remainingTarget - assigned);
    } else {
      const scaled = Math.round((current[k] / otherSum) * remainingTarget);
      const bounded = Math.min(remainingTarget - assigned, Math.max(0, scaled));
      next[k] = bounded;
      assigned += bounded;
    }
  });
  return next;
}

export const SupplyQualityPanel: React.FC<SupplyQualityPanelProps> = ({
  quality,
  commodityFamily,
  secondaryScrapPct,
  pcafMix,
  reportingYear,
  importerEori,
  installationId,
  verifierAccreditationId,
  onChangeCommodityFamily,
  onChangeSecondaryScrapPct,
  onChangePcafMix,
  onChangeReportingYear,
  onVerifyTier1AndBoost65Scrap,
  onLoadUnverifiedStressBaseline,
  t
}) => {
  const [selectedStepId, setSelectedStepId] = useState<string>("current_bom");

  const activeStep = useMemo(
    () => quality.waterfall.find((w) => w.stepId === selectedStepId) ?? quality.waterfall[1],
    [quality.waterfall, selectedStepId]
  );

  const handleExportDossier = (): void => {
    const json = buildVerificationDossierJson(
      quality,
      importerEori,
      installationId,
      verifierAccreditationId
    );
    triggerDownload(
      `cbam-pcaf-scrap-dossier-cn${quality.cnCode}-${quality.reportingYear}-pcaf${quality.weightedPcafScore.toFixed(1)}.json`,
      json,
      "application/json;charset=utf-8"
    );
  };

  // SVG Waterfall Geometry
  const width = 880;
  const height = 356;
  const padLeft = 82;
  const padRight = 28;
  const padTop = 38;
  const padBottom = 64;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxTax = useMemo(() => {
    const raw = Math.max(50_000, ...quality.waterfall.map((w) => w.taxEur));
    const step = raw >= 1_000_000 ? 250_000 : 100_000;
    return Math.ceil((raw * 1.16) / step) * step;
  }, [quality.waterfall]);

  const yForVal = (val: number): number => padTop + plotH - (Math.max(0, val) / maxTax) * plotH;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxTax);
  const slotW = plotW / quality.waterfall.length;
  const barW = Math.min(116, slotW * 0.54);

  const stepColors: Record<string, string> = {
    baseline_default_virgin: "#9a3412",
    current_bom: "#c2410c",
    tier1_verified: "#0d9488",
    optimal_tier1_scrap65: "#065f46"
  };

  const stepShortLabels: Record<string, [string, string]> = {
    baseline_default_virgin: ["UNVERIFIED VIRGIN", "PCAF-4 | 0% SCRAP"],
    current_bom: ["CURRENT BOM MIX", `PCAF ${quality.weightedPcafScore.toFixed(2)} | ${quality.secondaryScrapPct.toFixed(0)}% SCRAP`],
    tier1_verified: ["100% PCAF-1 METERS", `ACTIVE ${quality.secondaryScrapPct.toFixed(0)}% SCRAP`],
    optimal_tier1_scrap65: ["PCAF-1 + 65% SCRAP", "TARGET DECARB"]
  };

  const maxScrapSlider = commodityFamily === "steel" ? 90 : 85;

  return (
    <div className="control-stack">
      {/* Top Controls & 1-Click Optimization Actions */}
      <section className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">{t.p5Kicker}</span>
            <h2 className="sheet-title">{t.p5Title}</h2>
          </div>
          <div className="quick-scenario-bar">
            <button
              type="button"
              className="action-btn primary"
              onClick={onVerifyTier1AndBoost65Scrap}
            >
              {t.p5BtnVerifyOptimize}
            </button>
            <button
              type="button"
              className="action-btn terracotta"
              onClick={onLoadUnverifiedStressBaseline}
            >
              {t.p5BtnLoadStress}
            </button>
            <button type="button" className="action-btn" onClick={handleExportDossier}>
              {t.p5BtnExportDossier}
            </button>
          </div>
        </div>

        <div className="sheet-body control-stack">
          <div className="grid-3-kpi" style={{ alignItems: "end" }}>
            {/* Commodity Family */}
            <div className="control-group">
              <span className="control-label">{t.p4CommodityFamily}</span>
              <div className="segmented-control">
                <button
                  type="button"
                  className={`seg-btn ${commodityFamily === "steel" ? "active-emerald" : ""}`}
                  onClick={() => onChangeCommodityFamily("steel")}
                >
                  {t.p4FamilySteel} (-74%)
                </button>
                <button
                  type="button"
                  className={`seg-btn ${commodityFamily === "aluminium" ? "active-emerald" : ""}`}
                  onClick={() => onChangeCommodityFamily("aluminium")}
                >
                  {t.p4FamilyAlu} (-92%)
                </button>
              </div>
            </div>

            {/* Secondary Recycled Scrap Quota Slider */}
            <div className="control-group">
              <div className="control-row">
                <label className="control-label" htmlFor="scrap-quota-slider">
                  {t.p5ScrapSliderLabel}
                </label>
                <span className="control-value">
                  {secondaryScrapPct.toFixed(0)}% (-{quality.scrapIntensitySavingsPct.toFixed(1)}% CO2)
                </span>
              </div>
              <input
                id="scrap-quota-slider"
                type="range"
                min={0}
                max={maxScrapSlider}
                step={5}
                value={Math.min(secondaryScrapPct, maxScrapSlider)}
                onChange={(e) => onChangeSecondaryScrapPct(Number(e.target.value))}
              />
            </div>

            {/* Reporting Year Inline Control */}
            <div className="control-group">
              <div className="control-row">
                <label className="control-label" htmlFor="pcaf-year-slider">
                  {t.reportingYearLabel}
                </label>
                <span className="control-value">
                  {reportingYear} (+{quality.defaultMarkupPenaltyPct.toFixed(0)}% Default)
                </span>
              </div>
              <input
                id="pcaf-year-slider"
                type="range"
                min={2026}
                max={2034}
                step={1}
                value={reportingYear}
                onChange={(e) => onChangeReportingYear(Number(e.target.value))}
              />
            </div>
          </div>

          {/* PCAF Tier 1-5 BOM Share Sliders + Quick Presets */}
          <div className="control-group">
            <div className="control-row" style={{ flexWrap: "wrap", gap: 8 }}>
              <span className="control-label">{t.p5PcafMixTitle}</span>
              <div className="quick-scenario-bar">
                <button
                  type="button"
                  className="action-btn small"
                  onClick={() =>
                    onChangePcafMix({ tier1: 100, tier2: 0, tier3: 0, tier4: 0, tier5: 0 })
                  }
                >
                  {t.p5PresetAuditGold}
                </button>
                <button
                  type="button"
                  className="action-btn small"
                  onClick={() =>
                    onChangePcafMix({ tier1: 15, tier2: 20, tier3: 25, tier4: 25, tier5: 15 })
                  }
                >
                  {t.p5PresetMixedBom}
                </button>
                <button
                  type="button"
                  className="action-btn small"
                  onClick={() =>
                    onChangePcafMix({ tier1: 5, tier2: 5, tier3: 15, tier4: 45, tier5: 30 })
                  }
                >
                  {t.p5PresetHighRisk}
                </button>
              </div>
            </div>

            <div className="grid-5-pcaf">
              {(
                [
                  ["tier1", "PCAF-1 METERS", pcafMix.tier1],
                  ["tier2", "PCAF-2 INVOICES", pcafMix.tier2],
                  ["tier3", "PCAF-3 HYBRID", pcafMix.tier3],
                  ["tier4", "PCAF-4 DEFAULT", pcafMix.tier4],
                  ["tier5", "PCAF-5 PROXY", pcafMix.tier5]
                ] as const
              ).map(([key, label, val]) => (
                <div key={key} className="pcaf-slider-box">
                  <div className="control-row">
                    <label className="control-label" htmlFor={`pcaf-${key}`}>
                      {label}
                    </label>
                    <span className="control-value">{val}%</span>
                  </div>
                  <input
                    id={`pcaf-${key}`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={val}
                    onChange={(e) =>
                      onChangePcafMix(rebalancePcafMix(pcafMix, key, Number(e.target.value)))
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="formula-strip">
            <span>{t.p5PolicyNote}</span>
          </div>
        </div>
      </section>

      {/* 4 Executive PCAF & Scrap KPI Cards */}
      <section className="grid-4-kpi" aria-label="PCAF Data Quality & Scrap Telemetry">
        <div
          className={`kpi-card ${
            quality.weightedPcafScore <= 1.8
              ? "highlight-emerald"
              : quality.weightedPcafScore <= 3.0
                ? "highlight-teal"
                : "highlight-terracotta"
          }`}
        >
          <span className="kpi-label">{t.p5KpiWeightedPcaf}</span>
          <span
            className={`kpi-value ${
              quality.weightedPcafScore <= 1.8
                ? "emerald"
                : quality.weightedPcafScore <= 3.0
                  ? "teal"
                  : "terracotta"
            }`}
          >
            {quality.weightedPcafScore.toFixed(2)} / 5.0 (GRADE {quality.pcafQualityGrade})
          </span>
          <span className="kpi-sub">
            {t.p5KpiUnverifiedShare} {quality.unverifiedDefaultExposurePct.toFixed(1)}%
          </span>
        </div>

        <div
          className={`kpi-card ${
            quality.totalPcafPunitiveSurchargeEur === 0
              ? "highlight-emerald"
              : "highlight-terracotta"
          }`}
        >
          <span className="kpi-label">{t.p5KpiPunitiveSurcharge}</span>
          <span
            className={`kpi-value ${
              quality.totalPcafPunitiveSurchargeEur === 0 ? "emerald" : "terracotta"
            }`}
          >
            {fmtEurCompact(quality.totalPcafPunitiveSurchargeEur)}
          </span>
          <span className="kpi-sub">
            {t.p5KpiCurrentBomTax} {fmtEurCompact(quality.currentTotalCbamTaxEur)} (EUR{" "}
            {quality.currentCbamTaxPerTonneEur.toFixed(2)}/t)
          </span>
        </div>

        <div className="kpi-card highlight-teal">
          <span className="kpi-label">{t.p5KpiScrapAbatement}</span>
          <span className="kpi-value teal">
            -{quality.scrapIntensitySavingsPct.toFixed(1)}% CO2
          </span>
          <span className="kpi-sub">
            {quality.primaryVirginDirectPerTonne.toFixed(2)} -&gt;{" "}
            {quality.activeScrapBlendedDirectPerTonne.toFixed(2)} tCO2e/t | 0-CBAM Cutoff:{" "}
            {quality.netZeroScrapThresholdPct !== null
              ? `${quality.netZeroScrapThresholdPct.toFixed(1)}%`
              : "N/A (2034)"}
          </span>
        </div>

        <div className="kpi-card highlight-emerald">
          <span className="kpi-label">{t.p5KpiOptimalSavings}</span>
          <span className="kpi-value emerald">
            {fmtEurCompact(quality.totalOptimizationSavingsEur)}
          </span>
          <span className="kpi-sub">
            PCAF Audit: {fmtEurCompact(quality.pcafAuditPenaltyEliminatedEur)} + Scrap:{" "}
            {fmtEurCompact(quality.scrapDecarbAdditionalSavingsEur)}
          </span>
        </div>
      </section>

      {/* Interactive SVG PCAF Verification & Scrap Decarbonization Waterfall Chart */}
      <section className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">{t.p5ChartKicker}</span>
            <h3 className="sheet-title">{t.p5ChartTitle}</h3>
          </div>
          <span className="status-badge emerald">
            OPTIMAL TARGET: {fmtEurCompact(quality.optimalTier1Scrap65TaxEur)}
          </span>
        </div>

        <div className="sheet-body">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            width="100%"
            role="img"
            aria-label="PCAF Verification and Recycled Scrap CBAM Decarbonization Waterfall Chart"
            style={{ display: "block", width: "100%", height: "auto" }}
          >
            {/* Horizontal gridlines */}
            {yTicks.map((tick, idx) => {
              const y = yForVal(tick);
              return (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#cbd5c8"
                    strokeDasharray={idx === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill="#64748b"
                  >
                    {fmtEurCompact(tick)}
                  </text>
                </g>
              );
            })}

            {/* 4 Waterfall Columns */}
            {quality.waterfall.map((step, idx) => {
              const cx = padLeft + slotW * idx + slotW / 2;
              const bx = cx - barW / 2;
              const baseY = padTop + plotH;
              const barH = Math.max(step.taxEur > 0 ? 4 : 0, (step.taxEur / maxTax) * plotH);
              const barY = baseY - barH;
              const color = stepColors[step.stepId] ?? "#1e293b";
              const isSelected = step.stepId === activeStep.stepId;
              const [line1, line2] = stepShortLabels[step.stepId] ?? [step.label, ""];

              return (
                <g
                  key={step.stepId}
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelectedStepId(step.stepId)}
                  onMouseEnter={() => setSelectedStepId(step.stepId)}
                >
                  {isSelected && (
                    <rect
                      x={bx - 6}
                      y={padTop - 8}
                      width={barW + 12}
                      height={plotH + 10}
                      fill="#065f46"
                      fillOpacity="0.06"
                      stroke="#065f46"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                  )}
                  <rect x={bx} y={barY} width={barW} height={barH} fill={color} />

                  <text
                    x={cx}
                    y={Math.max(padTop - 10, barY - 10)}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="11"
                    fontWeight="700"
                    fill={step.taxEur === 0 ? "#065f46" : color}
                  >
                    {fmtEurCompact(step.taxEur)}
                  </text>

                  {barH >= 24 && (
                    <text
                      x={cx}
                      y={barY + barH / 2 + 4}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      {step.effectiveIntensityPerTonne.toFixed(2)} tCO2e/t
                    </text>
                  )}

                  <text
                    x={cx}
                    y={baseY + 20}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fontWeight={isSelected ? "700" : "600"}
                    fill={isSelected ? "#065f46" : "#1e293b"}
                  >
                    {line1}
                  </text>
                  <text
                    x={cx}
                    y={baseY + 36}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="9"
                    fill="#64748b"
                  >
                    {line2}
                  </text>
                </g>
              );
            })}

            {/* Bridge connector lines & crisp pill badges rendered cleanly above highlights */}
            {quality.waterfall.slice(0, -1).map((step, idx) => {
              const nextStep = quality.waterfall[idx + 1];
              const x1 = padLeft + slotW * idx + slotW / 2 + barW / 2;
              const x2 = padLeft + slotW * (idx + 1) + slotW / 2 - barW / 2;
              const y1 = yForVal(step.taxEur);
              const y2 = yForVal(nextStep.taxEur);
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;
              const delta = nextStep.taxEur - step.taxEur;
              const deltaText = `${delta <= 0 ? "" : "+"}${fmtEurCompact(delta)}`;
              const isSaving = delta <= 0;
              return (
                <g key={`bridge-${step.stepId}`} style={{ pointerEvents: "none" }}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isSaving ? "#065f46" : "#c2410c"}
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                  />
                  <rect
                    x={midX - 42}
                    y={midY - 22}
                    width="84"
                    height="17"
                    fill="#ffffff"
                    stroke={isSaving ? "#a7f3d0" : "#fed7aa"}
                    strokeWidth="1"
                  />
                  <text
                    x={midX}
                    y={midY - 10}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="9"
                    fontWeight="700"
                    fill={isSaving ? "#065f46" : "#c2410c"}
                  >
                    {deltaText}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="formula-strip" style={{ marginTop: 10 }}>
            <span>
              <strong>{activeStep.label}</strong> | Effective Intensity:{" "}
              {activeStep.effectiveIntensityPerTonne.toFixed(4)} tCO2e/t | Border Tax:{" "}
              <strong>EUR {activeStep.taxPerTonneEur.toFixed(2)}/t</strong> (
              {fmtEurCompact(activeStep.taxEur)})
            </span>
            <span style={{ color: "#065f46", fontWeight: 700 }}>
              VS PRIOR STAGE: {activeStep.deltaFromPreviousEur <= 0 ? "" : "+"}
              {fmtEurCompact(activeStep.deltaFromPreviousEur)}
            </span>
          </div>
        </div>
      </section>

      {/* PCAF Score 1-5 Verification Breakdown Table */}
      <section className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">{t.p5TableKicker}</span>
            <h3 className="sheet-title">{t.p5TableTitle}</h3>
          </div>
          <span className="status-badge slate">
            CN {quality.cnCode} // DEFAULT MARKUP {quality.defaultMarkupFactor.toFixed(2)}x
          </span>
        </div>

        <div className="table-scroll-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>{t.p5ColTier}</th>
                <th>{t.p5ColMethod}</th>
                <th className="num">{t.p5ColShare}</th>
                <th className="num">{t.p5ColFallback}</th>
                <th className="num">{t.p5ColIntensity}</th>
                <th className="num">{t.p5ColTax}</th>
                <th className="num">{t.p5ColSurcharge}</th>
              </tr>
            </thead>
            <tbody>
              {quality.tiers.map((tier) => (
                <tr key={tier.tierCode} className={tier.tierScore === 1 ? "selected-row" : ""}>
                  <td>
                    <strong>
                      {tier.tierCode} — {tier.tierName}
                    </strong>
                  </td>
                  <td className="mono">{tier.methodology}</td>
                  <td className="num">
                    {tier.bomSharePct.toFixed(0)}% ({tier.tonnes.toLocaleString("en-US")} t)
                  </td>
                  <td className="num">{tier.defaultFallbackSharePct.toFixed(0)}%</td>
                  <td className="num">{tier.effectiveIntensityPerTonne.toFixed(4)}</td>
                  <td className="num" style={{ fontWeight: 700 }}>
                    {fmtEurCompact(tier.tierCbamTaxEur)}
                  </td>
                  <td
                    className="num"
                    style={{
                      color: tier.tierPunitiveSurchargeEur > 0 ? "#c2410c" : "#065f46",
                      fontWeight: 700
                    }}
                  >
                    {tier.tierPunitiveSurchargeEur > 0
                      ? `+${fmtEurCompact(tier.tierPunitiveSurchargeEur)}`
                      : "EUR 0"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sheet-body" style={{ paddingTop: 12, paddingBottom: 12 }}>
          <div className="formula-strip">
            <span>
              <strong>{t.p5DigestLabel}</strong>
            </span>
            <span
              className="mono"
              style={{ color: "#065f46", fontWeight: 700, wordBreak: "break-all" }}
            >
              {quality.qualityAuditDigest}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
