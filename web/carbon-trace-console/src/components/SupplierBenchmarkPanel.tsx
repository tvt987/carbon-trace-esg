import React, { useMemo, useState } from "react";
import {
  CommodityFamily,
  DataReportingMode,
  MaritimeRouteId,
  SupplierBenchmarkResult,
  SupplierOriginId,
  buildCustomsBrokerCsv,
  buildCustomsBrokerJson
} from "../engines/cbamEngine";
import { TranslationBundle } from "../i18n/translations";

interface SupplierBenchmarkPanelProps {
  benchmark: SupplierBenchmarkResult;
  commodityFamily: CommodityFamily;
  vietnamEtsPriceEur: number;
  reportingYear: number;
  tonnes: number;
  dataReportingMode: DataReportingMode;
  maritimeRoute: MaritimeRouteId;
  importerEori: string;
  verifierAccreditationId: string;
  onChangeCommodityFamily: (family: CommodityFamily) => void;
  onChangeVietnamEtsPrice: (eur: number) => void;
  onChangeReportingYear: (year: number) => void;
  onChangeTonnes: (tonnes: number) => void;
  t: TranslationBundle;
}

type ChartMode = "tariff_split" | "landed_cost";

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

function shortOriginAxisLabel(originId: SupplierOriginId): string {
  switch (originId) {
    case "vietnam":
      return "VIETNAM";
    case "india-bf-bof":
      return "INDIA BF-BOF";
    case "turkey-eaf":
      return "TURKEY EAF";
    case "china-coal":
      return "CHINA COAL";
    case "norway-hydro":
      return "NORWAY HYDRO";
  }
}

export const SupplierBenchmarkPanel: React.FC<SupplierBenchmarkPanelProps> = ({
  benchmark,
  commodityFamily,
  vietnamEtsPriceEur,
  reportingYear,
  tonnes,
  dataReportingMode,
  maritimeRoute,
  importerEori,
  verifierAccreditationId,
  onChangeCommodityFamily,
  onChangeVietnamEtsPrice,
  onChangeReportingYear,
  onChangeTonnes,
  t
}) => {
  const [chartMode, setChartMode] = useState<ChartMode>("tariff_split");
  const [selectedOriginId, setSelectedOriginId] = useState<SupplierOriginId>("vietnam");

  const selectedOrigin = useMemo(
    () => benchmark.origins.find((o) => o.originId === selectedOriginId) ?? benchmark.origins[0],
    [benchmark.origins, selectedOriginId]
  );

  const vietnamOrigin = useMemo(
    () => benchmark.origins.find((o) => o.isVietnamOrigin) ?? benchmark.origins[0],
    [benchmark.origins]
  );

  const handleExportCsv = (): void => {
    const csv = buildCustomsBrokerCsv(benchmark, importerEori);
    triggerDownload(
      `cbam-5origin-broker-declaration-cn${benchmark.cnCode}-${benchmark.reportingYear}-vnets${vietnamEtsPriceEur.toFixed(0)}.csv`,
      csv,
      "text/csv;charset=utf-8"
    );
  };

  const handleExportJson = (): void => {
    const json = buildCustomsBrokerJson(benchmark, importerEori, verifierAccreditationId);
    triggerDownload(
      `cbam-5origin-broker-declaration-cn${benchmark.cnCode}-${benchmark.reportingYear}-vnets${vietnamEtsPriceEur.toFixed(0)}.json`,
      json,
      "application/json;charset=utf-8"
    );
  };

  // SVG chart geometry
  const width = 880;
  const height = 352;
  const padLeft = 78;
  const padRight = 28;
  const padTop = 36;
  const padBottom = 62;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxMetric = useMemo(() => {
    if (chartMode === "tariff_split") {
      const rawMax = Math.max(
        20,
        ...benchmark.origins.map((o) =>
          Math.max(o.grossCbamPerTonneEur, o.totalCarbonBurdenPerTonneEur)
        )
      );
      return Math.ceil((rawMax * 1.18) / 10) * 10;
    }
    const rawMax = Math.max(
      100,
      ...benchmark.origins.map((o) => o.totalLandedCostPerTonneEur)
    );
    const step = rawMax > 1200 ? 500 : 100;
    return Math.ceil((rawMax * 1.12) / step) * step;
  }, [benchmark.origins, chartMode]);

  const yForVal = (val: number): number => padTop + plotH - (Math.max(0, val) / maxMetric) * plotH;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxMetric);
  const slotW = plotW / benchmark.origins.length;
  const barW = Math.min(82, slotW * 0.54);

  return (
    <div className="control-stack">
      {/* Controls & Export Header */}
      <section className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">{t.p4Kicker}</span>
            <h2 className="sheet-title">{t.p4Title}</h2>
          </div>
          <div className="quick-scenario-bar">
            <button type="button" className="action-btn primary" onClick={handleExportCsv}>
              {t.p4ExportCsv}
            </button>
            <button type="button" className="action-btn" onClick={handleExportJson}>
              {t.p4ExportJson}
            </button>
          </div>
        </div>

        <div className="sheet-body control-stack">
          <div className="grid-4-kpi" style={{ alignItems: "end" }}>
            {/* Commodity Family Toggle */}
            <div className="control-group">
              <span className="control-label">{t.p4CommodityFamily}</span>
              <div className="segmented-control">
                <button
                  type="button"
                  className={`seg-btn ${commodityFamily === "steel" ? "active-emerald" : ""}`}
                  onClick={() => onChangeCommodityFamily("steel")}
                >
                  {t.p4FamilySteel}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${commodityFamily === "aluminium" ? "active-emerald" : ""}`}
                  onClick={() => onChangeCommodityFamily("aluminium")}
                >
                  {t.p4FamilyAlu}
                </button>
              </div>
            </div>

            {/* Vietnam Pilot Domestic ETS Slider */}
            <div className="control-group">
              <div className="control-row">
                <label className="control-label" htmlFor="vn-ets-slider">
                  {t.p4VnEtsLabel}
                </label>
                <span className="control-value">EUR {vietnamEtsPriceEur.toFixed(0)} / t</span>
              </div>
              <input
                id="vn-ets-slider"
                type="range"
                min={0}
                max={95}
                step={1}
                value={vietnamEtsPriceEur}
                onChange={(e) => onChangeVietnamEtsPrice(Number(e.target.value))}
              />
            </div>

            {/* Reporting Year Inline Control */}
            <div className="control-group">
              <div className="control-row">
                <label className="control-label" htmlFor="bench-year-slider">
                  {t.reportingYearLabel}
                </label>
                <span className="control-value">
                  {reportingYear} ({(benchmark.cbamPhaseOutFactor * 100).toFixed(1)}%)
                </span>
              </div>
              <input
                id="bench-year-slider"
                type="range"
                min={2026}
                max={2034}
                step={1}
                value={reportingYear}
                onChange={(e) => onChangeReportingYear(Number(e.target.value))}
              />
            </div>

            {/* Shipment Volume Inline Control */}
            <div className="control-group">
              <div className="control-row">
                <label className="control-label" htmlFor="bench-tonnes-slider">
                  {t.shipmentVolumeLabel}
                </label>
                <span className="control-value">{tonnes.toLocaleString("en-US")} t</span>
              </div>
              <input
                id="bench-tonnes-slider"
                type="range"
                min={1000}
                max={50000}
                step={1000}
                value={tonnes}
                onChange={(e) => onChangeTonnes(Number(e.target.value))}
              />
            </div>
          </div>

          {/* 1-Click Vietnam Pilot Domestic ETS Presets */}
          <div className="control-row" style={{ flexWrap: "wrap", gap: 10 }}>
            <span className="control-label">{t.p4VnEtsPresets}:</span>
            <div className="quick-scenario-bar">
              {(
                [
                  [0, t.p4PresetNoEts],
                  [8, t.p4PresetPilot],
                  [25, t.p4PresetPhase2],
                  [45, t.p4PresetMature],
                  [85, t.p4PresetCapTest]
                ] as const
              ).map(([price, label]) => (
                <button
                  key={price}
                  type="button"
                  className={`action-btn small ${vietnamEtsPriceEur === price ? "primary" : ""}`}
                  onClick={() => onChangeVietnamEtsPrice(price)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="formula-strip">
            <span>{t.p4PolicyNote}</span>
          </div>
        </div>
      </section>

      {/* 4 Executive Arbitrage KPI Cards */}
      <section className="grid-4-kpi" aria-label="Vietnam ETS Arbitrage Telemetry">
        <div className="kpi-card highlight-emerald">
          <span className="kpi-label">{t.p4KpiVnRetained}</span>
          <span className="kpi-value emerald">
            {fmtEurCompact(benchmark.vietnamDomesticRevenueRetainedEur)}
          </span>
          <span className="kpi-sub">
            {benchmark.vietnamRetentionShareOfGrossPct.toFixed(1)}% {t.p4KpiVnRetainedSub} (EUR{" "}
            {vietnamEtsPriceEur.toFixed(0)}/t VN-ETS)
          </span>
        </div>

        <div
          className={`kpi-card ${
            benchmark.vietnamNetEuCbamTariffEur === 0
              ? "highlight-emerald"
              : "highlight-terracotta"
          }`}
        >
          <span className="kpi-label">{t.p4KpiVnNetCbam}</span>
          <span
            className={`kpi-value ${
              benchmark.vietnamNetEuCbamTariffEur === 0 ? "emerald" : "terracotta"
            }`}
          >
            EUR {vietnamOrigin.netEuCbamPerTonneEur.toFixed(2)} / t
          </span>
          <span className="kpi-sub">
            {benchmark.vietnamCreditCappedAtGrossCbam
              ? t.p4KpiCappedNote
              : `${fmtEurCompact(benchmark.vietnamNetEuCbamTariffEur)} | ${t.p4KpiVnNetCbamSub} ${fmtEurCompact(benchmark.vietnamGrossCbamLiabilityEur)}`}
          </span>
        </div>

        <div className="kpi-card highlight-teal">
          <span className="kpi-label">{t.p4KpiLowestLanded}</span>
          <span className="kpi-value teal">
            EUR {benchmark.lowestLandedCostPerTonneEur.toFixed(2)} / t
          </span>
          <span className="kpi-sub">
            #1 {benchmark.lowestLandedCostOriginName} | VN Rank #{benchmark.vietnamLandedCostRank}
          </span>
        </div>

        <div className="kpi-card highlight-slate">
          <span className="kpi-label">{t.p4KpiVnEdge}</span>
          <span
            className={`kpi-value ${
              benchmark.vietnamNetCbamSavingsVsIndiaEur >= 0 ? "emerald" : "terracotta"
            }`}
          >
            {benchmark.vietnamNetCbamSavingsVsIndiaEur >= 0 ? "+" : ""}
            {fmtEurCompact(benchmark.vietnamNetCbamSavingsVsIndiaEur)}
          </span>
          <span className="kpi-sub">
            {t.p4KpiVsChina}{" "}
            {benchmark.vietnamNetCbamSavingsVsChinaEur >= 0 ? "+" : ""}
            {fmtEurCompact(benchmark.vietnamNetCbamSavingsVsChinaEur)} ({dataReportingMode.toUpperCase()} /{" "}
            {maritimeRoute.toUpperCase()})
          </span>
        </div>
      </section>

      {/* Interactive SVG 5-Origin Landed Carbon Tariff Comparison Bar Chart */}
      <section className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">{t.p4ChartKicker}</span>
            <h3 className="sheet-title">{t.p4ChartTitle}</h3>
          </div>
          <div className="segmented-control" style={{ maxWidth: 420 }}>
            <button
              type="button"
              className={`seg-btn ${chartMode === "tariff_split" ? "active-emerald" : ""}`}
              onClick={() => setChartMode("tariff_split")}
            >
              {t.p4ModeTariffSplit}
            </button>
            <button
              type="button"
              className={`seg-btn ${chartMode === "landed_cost" ? "active-emerald" : ""}`}
              onClick={() => setChartMode("landed_cost")}
            >
              {t.p4ModeLandedCost}
            </button>
          </div>
        </div>

        <div className="sheet-body">
          <div className="globe-legend" style={{ marginBottom: 12 }}>
            {chartMode === "tariff_split" ? (
              <>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: "#065f46" }} />
                  {t.p4LegendDomesticRetained}
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: "#c2410c" }} />
                  {t.p4LegendNetEuCbam}
                </span>
              </>
            ) : (
              <>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: "#64748b" }} />
                  {t.p4LegendFobBase}
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: "#0d9488" }} />
                  {t.p4LegendFreight}
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: "#065f46" }} />
                  {t.p4LegendDomesticRetained}
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: "#c2410c" }} />
                  {t.p4LegendNetEuCbam}
                </span>
              </>
            )}
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            width="100%"
            role="img"
            aria-label="5-Origin Landed Carbon Tariff Comparison Bar Chart"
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
                    EUR {tick.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* 5 Origin Bars */}
            {benchmark.origins.map((origin, idx) => {
              const cx = padLeft + slotW * idx + slotW / 2;
              const bx = cx - barW / 2;
              const baseY = padTop + plotH;
              const isSelected = origin.originId === selectedOrigin.originId;

              if (chartMode === "tariff_split") {
                const domesticPerT =
                  origin.domesticCarbonRevenueRetainedEur / Math.max(1, benchmark.tonnes);
                const netCbamPerT = origin.netEuCbamPerTonneEur;
                const totalCarbonPerT = domesticPerT + netCbamPerT;

                const domH = (domesticPerT / maxMetric) * plotH;
                const netH = (netCbamPerT / maxMetric) * plotH;
                const domY = baseY - domH;
                const netY = domY - netH;
                const grossLineY = yForVal(origin.grossCbamPerTonneEur);

                return (
                  <g
                    key={origin.originId}
                    style={{ cursor: "pointer" }}
                    onClick={() => setSelectedOriginId(origin.originId)}
                    onMouseEnter={() => setSelectedOriginId(origin.originId)}
                  >
                    {isSelected && (
                      <rect
                        x={bx - 12}
                        y={padTop - 8}
                        width={barW + 24}
                        height={plotH + 10}
                        fill="#065f46"
                        fillOpacity="0.06"
                        stroke="#065f46"
                        strokeWidth="1"
                        strokeDasharray="4 3"
                      />
                    )}

                    {/* Domestic ETS Retained Segment */}
                    {domH > 0.5 && (
                      <rect
                        x={bx}
                        y={domY}
                        width={barW}
                        height={domH}
                        fill="#065f46"
                        stroke="#ffffff"
                        strokeWidth="0.8"
                      />
                    )}

                    {/* Net EU CBAM Tariff Segment */}
                    {netH > 0.5 && (
                      <rect
                        x={bx}
                        y={netY}
                        width={barW}
                        height={netH}
                        fill="#c2410c"
                        stroke="#ffffff"
                        strokeWidth="0.8"
                      />
                    )}

                    {/* Gross CBAM Ceiling Marker if capped */}
                    {origin.isCreditCappedAtGrossCbam && (
                      <line
                        x1={bx - 8}
                        y1={grossLineY}
                        x2={bx + barW + 8}
                        y2={grossLineY}
                        stroke="#1e293b"
                        strokeWidth="1.8"
                        strokeDasharray="4 2"
                      />
                    )}

                    {/* Top numeric readout */}
                    <text
                      x={cx}
                      y={Math.max(padTop - 8, yForVal(totalCarbonPerT) - 8)}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="10.5"
                      fontWeight="700"
                      fill={netCbamPerT === 0 ? "#065f46" : "#c2410c"}
                    >
                      {origin.isEeaLinkedEts
                        ? "EEA EUR 0/t"
                        : origin.isCreditCappedAtGrossCbam
                          ? "CAP EUR 0/t"
                          : `EU EUR ${netCbamPerT.toFixed(1)}/t`}
                    </text>

                    {/* Retained sub-readout inside or just above emerald bar */}
                    {domH >= 18 && (
                      <text
                        x={cx}
                        y={domY + domH / 2 + 4}
                        textAnchor="middle"
                        fontFamily="JetBrains Mono, monospace"
                        fontSize="9.5"
                        fontWeight="700"
                        fill="#ffffff"
                      >
                        ETS {domesticPerT.toFixed(1)}
                      </text>
                    )}

                    {/* X-Axis Labels */}
                    <text
                      x={cx}
                      y={baseY + 20}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="10.5"
                      fontWeight={origin.isVietnamOrigin || isSelected ? "700" : "600"}
                      fill={origin.isVietnamOrigin ? "#065f46" : "#1e293b"}
                    >
                      {shortOriginAxisLabel(origin.originId)}
                    </text>
                    <text
                      x={cx}
                      y={baseY + 36}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="9.5"
                      fill="#64748b"
                    >
                      {origin.isEeaLinkedEts
                        ? `EEA ETS EUR ${origin.domesticCarbonPriceEurPerTco2.toFixed(0)}`
                        : `ETS EUR ${origin.domesticCarbonPriceEurPerTco2.toFixed(1)}/t`}
                    </text>
                  </g>
                );
              }

              // Landed Cost Stacked Bar Mode
              const domesticPerT =
                origin.domesticCarbonRevenueRetainedEur / Math.max(1, benchmark.tonnes);
              const fobH = (origin.fobPriceEurPerTonne / maxMetric) * plotH;
              const freightH = (origin.seaFreightCostPerTonneEur / maxMetric) * plotH;
              const domH = (domesticPerT / maxMetric) * plotH;
              const netH = (origin.netEuCbamPerTonneEur / maxMetric) * plotH;

              const fobY = baseY - fobH;
              const freightY = fobY - freightH;
              const domY = freightY - domH;
              const netY = domY - netH;

              return (
                <g
                  key={origin.originId}
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelectedOriginId(origin.originId)}
                  onMouseEnter={() => setSelectedOriginId(origin.originId)}
                >
                  {isSelected && (
                    <rect
                      x={bx - 12}
                      y={padTop - 8}
                      width={barW + 24}
                      height={plotH + 10}
                      fill="#065f46"
                      fillOpacity="0.06"
                      stroke="#065f46"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                  )}
                  <rect x={bx} y={fobY} width={barW} height={fobH} fill="#64748b" />
                  <rect x={bx} y={freightY} width={barW} height={freightH} fill="#0d9488" />
                  {domH > 0.5 && <rect x={bx} y={domY} width={barW} height={domH} fill="#065f46" />}
                  {netH > 0.5 && <rect x={bx} y={netY} width={barW} height={netH} fill="#c2410c" />}

                  <text
                    x={cx}
                    y={Math.max(padTop - 8, netY - 8)}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#1e293b"
                  >
                    EUR {origin.totalLandedCostPerTonneEur.toFixed(0)} (#{origin.landedCostRank})
                  </text>

                  <text
                    x={cx}
                    y={baseY + 20}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10.5"
                    fontWeight={origin.isVietnamOrigin || isSelected ? "700" : "600"}
                    fill={origin.isVietnamOrigin ? "#065f46" : "#1e293b"}
                  >
                    {shortOriginAxisLabel(origin.originId)}
                  </text>
                  <text
                    x={cx}
                    y={baseY + 36}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="9.5"
                    fill="#64748b"
                  >
                    {origin.directPerTonne.toFixed(2)} tCO2e/t
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Active Origin Telemetry Strip */}
          <div className="formula-strip" style={{ marginTop: 10 }}>
            <span>
              <strong>{selectedOrigin.originName}</strong> ({selectedOrigin.portHub}) | Direct:{" "}
              {selectedOrigin.directPerTonne.toFixed(2)} tCO2e/t | Gross CBAM:{" "}
              {fmtEurCompact(selectedOrigin.grossCbamLiabilityEur)} | Art. 9 Credit:{" "}
              {fmtEurCompact(selectedOrigin.art9CarbonCreditEur)} | Net EU Tariff:{" "}
              <strong>{fmtEurCompact(selectedOrigin.netEuCbamTariffEur)}</strong>
            </span>
            <span style={{ color: "#065f46", fontWeight: 700 }}>
              ROTTERDAM CIF+CARBON: EUR {selectedOrigin.totalLandedCostPerTonneEur.toFixed(2)}/t (#
              {selectedOrigin.landedCostRank})
            </span>
          </div>
        </div>
      </section>

      {/* Side-by-Side 5-Origin Landed-Cost & CBAM Arbitrage Ledger Table */}
      <section className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">{t.p4TableKicker}</span>
            <h3 className="sheet-title">{t.p4TableTitle}</h3>
          </div>
          <span className="status-badge emerald">
            CN {benchmark.cnCode} // {benchmark.tonnes.toLocaleString("en-US")} t
          </span>
        </div>

        <div className="table-scroll-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>{t.p4ColOrigin}</th>
                <th className="num">{t.p4ColDirect}</th>
                <th className="num">{t.p4ColCif}</th>
                <th className="num">{t.p4ColGrossCbam}</th>
                <th className="num">{t.p4ColArt9Credit}</th>
                <th className="num">{t.p4ColNetCbam}</th>
                <th className="num">{t.p4ColLanded}</th>
                <th>{t.p4ColStatus}</th>
              </tr>
            </thead>
            <tbody>
              {benchmark.origins.map((origin) => {
                const isSelected = origin.originId === selectedOrigin.originId;
                const badgeClass = origin.isVietnamOrigin
                  ? "emerald"
                  : origin.isEeaLinkedEts
                    ? "teal"
                    : origin.netEuCbamPerTonneEur >= 60
                      ? "terracotta"
                      : "slate";
                const statusText = origin.isEeaLinkedEts
                  ? "EEA EU-ETS"
                  : origin.isCreditCappedAtGrossCbam
                    ? "ART. 9 CAPPED"
                    : origin.isVietnamOrigin
                      ? `VN-ETS EUR ${origin.domesticCarbonPriceEurPerTco2.toFixed(0)}`
                      : `ETS EUR ${origin.domesticCarbonPriceEurPerTco2.toFixed(1)}`;

                return (
                  <tr
                    key={origin.originId}
                    className={isSelected ? "selected-row" : ""}
                    onClick={() => setSelectedOriginId(origin.originId)}
                    style={{ cursor: "pointer" }}
                  >
                    <td>
                      <strong>{origin.originName}</strong>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{origin.productionRoute}</div>
                    </td>
                    <td className="num">{origin.directPerTonne.toFixed(2)}</td>
                    <td className="num">
                      {origin.cifBaseCostPerTonneEur.toFixed(2)}
                      <div style={{ fontSize: 10, color: "#64748b" }}>
                        {origin.fobPriceEurPerTonne.toFixed(0)} + {origin.seaFreightCostPerTonneEur.toFixed(0)}
                      </div>
                    </td>
                    <td className="num">{origin.grossCbamPerTonneEur.toFixed(2)}</td>
                    <td className="num" style={{ color: "#065f46", fontWeight: 700 }}>
                      {origin.art9CreditPerTonneEur > 0
                        ? `-${origin.art9CreditPerTonneEur.toFixed(2)}`
                        : "0.00"}
                      <div style={{ fontSize: 10, color: "#047857" }}>
                        {fmtEurCompact(origin.domesticCarbonRevenueRetainedEur)}
                      </div>
                    </td>
                    <td
                      className="num"
                      style={{
                        color: origin.netEuCbamPerTonneEur === 0 ? "#065f46" : "#c2410c",
                        fontWeight: 700
                      }}
                    >
                      {origin.netEuCbamPerTonneEur.toFixed(2)}
                      <div style={{ fontSize: 10 }}>
                        {fmtEurCompact(origin.netEuCbamTariffEur)}
                      </div>
                    </td>
                    <td className="num">
                      <strong>EUR {origin.totalLandedCostPerTonneEur.toFixed(2)}</strong>
                      <div style={{ fontSize: 10, color: "#64748b" }}>
                        Rank #{origin.landedCostRank}
                      </div>
                    </td>
                    <td>
                      <span className={`status-badge ${badgeClass}`}>{statusText}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="sheet-body" style={{ paddingTop: 12, paddingBottom: 12 }}>
          <div className="formula-strip">
            <span>
              <strong>{t.p4DigestLabel}</strong>
            </span>
            <span className="mono" style={{ color: "#065f46", fontWeight: 700, wordBreak: "break-all" }}>
              {benchmark.benchmarkAuditDigest}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
