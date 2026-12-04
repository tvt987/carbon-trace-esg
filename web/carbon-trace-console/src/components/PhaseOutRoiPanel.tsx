import React, { Suspense, useMemo } from "react";
import {
  COMMODITY_CATALOG,
  CommodityId,
  PhaseOutForecastResult,
  forecastPhaseOut
} from "../engines/cbamEngine";
import { TranslationBundle } from "../i18n/translations";

export interface PhaseOutRoiPanelProps {
  commodityId: CommodityId;
  annualTonnes: number;
  euEtsPriceEur: number;
  etsEscalationPct: number;
  renewablePpaPct: number;
  greenTargetPpaPct: number;
  foreignCarbonPriceEur: number;
  selectedForecastYear: number;
  onChangeAnnualTonnes: (val: number) => void;
  onChangeEtsEscalation: (val: number) => void;
  onChangeGreenTargetPpa: (val: number) => void;
  onSelectCommodity: (id: CommodityId) => void;
  onSelectForecastYear: (year: number) => void;
  ChartComponent: React.ComponentType<{
    forecast: PhaseOutForecastResult;
    selectedYear: number;
    onSelectYear: (year: number) => void;
  }>;
  t: TranslationBundle;
}

function fmtEurCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `EUR ${(value / 1_000_000).toFixed(2)}M`;
  }
  return `EUR ${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export const PhaseOutRoiPanel: React.FC<PhaseOutRoiPanelProps> = ({
  commodityId,
  annualTonnes,
  euEtsPriceEur,
  etsEscalationPct,
  renewablePpaPct,
  greenTargetPpaPct,
  foreignCarbonPriceEur,
  selectedForecastYear,
  onChangeAnnualTonnes,
  onChangeEtsEscalation,
  onChangeGreenTargetPpa,
  onSelectCommodity,
  onSelectForecastYear,
  ChartComponent,
  t
}) => {
  const phaseOutForecast = useMemo(
    () =>
      forecastPhaseOut({
        commodityId,
        annualTonnes,
        baseEuEtsPriceEur: euEtsPriceEur,
        etsAnnualEscalationPct: etsEscalationPct,
        renewablePpaPct,
        greenRenewablePpaPct: greenTargetPpaPct,
        foreignCarbonPriceEurPerTco2: foreignCarbonPriceEur
      }),
    [
      commodityId,
      annualTonnes,
      euEtsPriceEur,
      etsEscalationPct,
      renewablePpaPct,
      greenTargetPpaPct,
      foreignCarbonPriceEur
    ]
  );

  return (
    <div className="control-stack">
      <section className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">{t.p2Kicker}</span>
            <h2 className="sheet-title">{t.p2Title}</h2>
          </div>
          <span className="status-badge emerald">
            {t.p2BenchmarkPrefix} {phaseOutForecast.commodityName} vs{" "}
            {phaseOutForecast.greenComparisonName}
          </span>
        </div>

        <div className="sheet-body">
          <div className="grid-4-kpi">
            <div className="control-group">
              <div className="control-row">
                <label className="control-label" htmlFor="annual-tonnes-slider">
                  {t.p2AnnualVolume}
                </label>
                <span className="control-value">
                  {annualTonnes.toLocaleString("en-US")} t/yr
                </span>
              </div>
              <input
                id="annual-tonnes-slider"
                type="range"
                min={10000}
                max={250000}
                step={5000}
                value={annualTonnes}
                onChange={(e) => onChangeAnnualTonnes(Number(e.target.value))}
              />
            </div>

            <div className="control-group">
              <div className="control-row">
                <label className="control-label" htmlFor="ets-esc-slider">
                  {t.p2EtsEscalation}
                </label>
                <span className="control-value">+{etsEscalationPct.toFixed(1)}% / yr</span>
              </div>
              <input
                id="ets-esc-slider"
                type="range"
                min={0}
                max={15}
                step={0.5}
                value={etsEscalationPct}
                onChange={(e) => onChangeEtsEscalation(Number(e.target.value))}
              />
            </div>

            <div className="control-group">
              <div className="control-row">
                <label className="control-label" htmlFor="green-ppa-slider">
                  {t.p2GreenTargetPpa}
                </label>
                <span className="control-value">{greenTargetPpaPct}%</span>
              </div>
              <input
                id="green-ppa-slider"
                type="range"
                min={20}
                max={100}
                step={5}
                value={greenTargetPpaPct}
                onChange={(e) => onChangeGreenTargetPpa(Number(e.target.value))}
              />
            </div>

            <div className="control-group">
              <span className="control-label">{t.p2SwitchCommodity}</span>
              <select
                className="text-input"
                value={commodityId}
                onChange={(e) => onSelectCommodity(e.target.value as CommodityId)}
                aria-label="Select Baseline Commodity for 9-Year Forecast"
              >
                {COMMODITY_CATALOG.map((c) => (
                  <option key={c.id} value={c.id}>
                    CN {c.cnCode} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="grid-4-kpi">
        <div className="kpi-card highlight-terracotta">
          <span className="kpi-label">{t.p2KpiBauDefault}</span>
          <span className="kpi-value terracotta">
            {fmtEurCompact(phaseOutForecast.totalBauDefaultTaxEur)}
          </span>
          <span className="kpi-sub">
            {t.p2KpiVerifiedBau} {fmtEurCompact(phaseOutForecast.totalBauVerifiedTaxEur)}
          </span>
        </div>

        <div className="kpi-card highlight-emerald">
          <span className="kpi-label">{t.p2KpiGreenSavings}</span>
          <span className="kpi-value emerald">
            {fmtEurCompact(phaseOutForecast.totalNineYearSavingsVsVerifiedEur)}
          </span>
          <span className="kpi-sub">
            {t.p2KpiVsDefault} {fmtEurCompact(phaseOutForecast.totalNineYearSavingsVsDefaultEur)}
          </span>
        </div>

        <div className="kpi-card highlight-teal">
          <span className="kpi-label">{t.p2KpiCapexPayback}</span>
          <span className="kpi-value teal">
            {phaseOutForecast.paybackYearVsVerified
              ? `YEAR ${phaseOutForecast.paybackYearVsVerified}`
              : "POST-2034"}
          </span>
          <span className="kpi-sub">
            {t.p2KpiEstCapex} {fmtEurCompact(phaseOutForecast.estimatedGreenCapexEur)} (Default:{" "}
            {phaseOutForecast.paybackYearVsDefault ?? "N/A"})
          </span>
        </div>

        <div className="kpi-card highlight-slate">
          <span className="kpi-label">{t.p2KpiRoi}</span>
          <span className="kpi-value emerald">
            {phaseOutForecast.nineYearRoiPctVsVerified >= 0 ? "+" : ""}
            {phaseOutForecast.nineYearRoiPctVsVerified.toFixed(1)}%
          </span>
          <span className="kpi-sub">
            {t.p2KpiVsDefault} +{phaseOutForecast.nineYearRoiPctVsDefault.toFixed(1)}%
          </span>
        </div>
      </section>

      <section className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">{t.p2ChartKicker}</span>
            <h2 className="sheet-title">{t.p2ChartTitle}</h2>
          </div>
          <div className="globe-legend" style={{ border: "none", padding: 0 }}>
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: "#c2410c" }} />
              {t.p2LegendDefault}
            </span>
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: "#1e293b" }} />
              {t.p2LegendVerified}
            </span>
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: "#065f46" }} />
              {t.p2LegendGreen}
            </span>
          </div>
        </div>
        <div className="sheet-body">
          <Suspense
            fallback={
              <div className="skeleton-sheet" style={{ minHeight: 340 }} role="status" aria-live="polite">
                <div className="skeleton-bar wide" />
                <div className="skeleton-bar mid" />
                <span className="skeleton-caption">{t.loadingPanelLabel}</span>
              </div>
            }
          >
            <ChartComponent
              forecast={phaseOutForecast}
              selectedYear={selectedForecastYear}
              onSelectYear={onSelectForecastYear}
            />
          </Suspense>
        </div>
      </section>

      <section className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">{t.p2TableKicker}</span>
            <h2 className="sheet-title">{t.p2TableTitle}</h2>
          </div>
        </div>
        <div className="table-scroll-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Year</th>
                <th className="num">CBAM Factor</th>
                <th className="num">Free Alloc</th>
                <th className="num">Default Markup</th>
                <th className="num">EU ETS (EUR/t)</th>
                <th className="num">BAU Default Tax</th>
                <th className="num">BAU Verified Tax</th>
                <th className="num">Green Route Tax</th>
                <th className="num">Cumul. Savings (vs Verif.)</th>
              </tr>
            </thead>
            <tbody>
              {phaseOutForecast.years.map((row) => (
                <tr
                  key={row.year}
                  className={row.year === selectedForecastYear ? "selected-row" : ""}
                  onClick={() => onSelectForecastYear(row.year)}
                  style={{ cursor: "pointer" }}
                >
                  <td className="mono">
                    <strong>{row.year}</strong>
                  </td>
                  <td className="num">{(row.cbamFactor * 100).toFixed(1)}%</td>
                  <td className="num">{(row.freeAllocationRetention * 100).toFixed(1)}%</td>
                  <td className="num">+{((row.defaultMarkupFactor - 1) * 100).toFixed(0)}%</td>
                  <td className="num">{row.projectedEuEtsPriceEur.toFixed(2)}</td>
                  <td className="num" style={{ color: "#c2410c" }}>
                    {fmtEurCompact(row.bauDefaultTaxEur)}
                  </td>
                  <td className="num">{fmtEurCompact(row.bauVerifiedTaxEur)}</td>
                  <td className="num" style={{ color: "#065f46", fontWeight: 700 }}>
                    {fmtEurCompact(row.greenRouteTaxEur)}
                  </td>
                  <td className="num" style={{ color: "#0d9488", fontWeight: 700 }}>
                    {fmtEurCompact(row.cumulativeSavingsVsVerifiedEur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
