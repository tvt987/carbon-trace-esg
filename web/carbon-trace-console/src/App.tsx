import React, { useMemo, useState } from "react";
import {
  COMMODITY_CATALOG,
  CommodityId,
  DataReportingMode,
  EU_ETS_REFERENCE_PRICES,
  EuEtsQuarterId,
  MaritimeRouteId,
  calculateCbam,
  forecastPhaseOut,
  getCommodityProfile,
  issueDigitalProductPassport,
  optimizeSupplyChain
} from "./engines/cbamEngine";
import { SupplyChainGlobe3D } from "./components/SupplyChainGlobe3D";
import { ScopeSankeySvg } from "./components/ScopeSankeySvg";
import { PhaseOutChartSvg } from "./components/PhaseOutChartSvg";
import { DppStudioPanel } from "./components/DppStudioPanel";

type WorkbenchTab = "globe_calc" | "phaseout_roi" | "dpp_studio";

function fmtEur(value: number): string {
  return `EUR ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function fmtEurCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `EUR ${(value / 1_000_000).toFixed(2)}M`;
  }
  return `EUR ${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("globe_calc");

  // Shared shipment state across all 3 workbenches
  const [commodityId, setCommodityId] = useState<CommodityId>("steel-bf-bof");
  const [tonnes, setTonnes] = useState<number>(10000);
  const [reportingYear, setReportingYear] = useState<number>(2026);
  const [dataReportingMode, setDataReportingMode] = useState<DataReportingMode>("actual");
  const [euEtsQuarter, setEuEtsQuarter] = useState<EuEtsQuarterId>("Q1_2026");
  const [euEtsPriceEur, setEuEtsPriceEur] = useState<number>(75.36);
  const [renewablePpaPct, setRenewablePpaPct] = useState<number>(10);
  const [foreignCarbonPriceEur, setForeignCarbonPriceEur] = useState<number>(0);
  const [vesselSpeedKnots, setVesselSpeedKnots] = useState<number>(20);
  const [maritimeRoute, setMaritimeRoute] = useState<MaritimeRouteId>("suez");
  const [includeIndirectOverride, setIncludeIndirectOverride] = useState<boolean>(false);

  // Tab 02: 2026-2034 Phase-Out & ROI parameters
  const [annualTonnes, setAnnualTonnes] = useState<number>(50000);
  const [etsEscalationPct, setEtsEscalationPct] = useState<number>(5.5);
  const [greenTargetPpaPct, setGreenTargetPpaPct] = useState<number>(85);
  const [selectedForecastYear, setSelectedForecastYear] = useState<number>(2030);

  // Tab 03: DPP Verifier metadata
  const [importerEori, setImporterEori] = useState<string>("NL821495023B01");
  const [installationId, setInstallationId] = useState<string>("INST-VN-HT-0042");
  const [verifierAccreditationId, setVerifierAccreditationId] = useState<string>(
    "EU-CBAM-VER-2026-DE-091"
  );

  const activeProfile = useMemo(() => getCommodityProfile(commodityId), [commodityId]);

  const calcRequest = useMemo(
    () => ({
      commodityId,
      tonnes,
      reportingYear,
      dataReportingMode,
      euEtsQuarter,
      euEtsPriceEur,
      renewablePpaPct,
      foreignCarbonPriceEurPerTco2: foreignCarbonPriceEur,
      vesselSpeedKnots,
      maritimeRoute,
      includeIndirectOverride
    }),
    [
      commodityId,
      tonnes,
      reportingYear,
      dataReportingMode,
      euEtsQuarter,
      euEtsPriceEur,
      renewablePpaPct,
      foreignCarbonPriceEur,
      vesselSpeedKnots,
      maritimeRoute,
      includeIndirectOverride
    ]
  );

  const calcResult = useMemo(() => calculateCbam(calcRequest), [calcRequest]);

  // Counterfactual slow-steaming (20kn -> 14kn) + 80% PPA optimization readout
  const optimizationDelta = useMemo(
    () =>
      optimizeSupplyChain({
        commodityId,
        tonnes,
        reportingYear,
        euEtsPriceEur,
        currentSpeedKnots: 20,
        targetSpeedKnots: vesselSpeedKnots,
        currentRenewablePpaPct: 10,
        targetRenewablePpaPct: renewablePpaPct,
        maritimeRoute,
        foreignCarbonPriceEurPerTco2: foreignCarbonPriceEur
      }),
    [
      commodityId,
      tonnes,
      reportingYear,
      euEtsPriceEur,
      vesselSpeedKnots,
      renewablePpaPct,
      maritimeRoute,
      foreignCarbonPriceEur
    ]
  );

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

  const passport = useMemo(
    () =>
      issueDigitalProductPassport({
        calculation: calcRequest,
        importerEori,
        installationId,
        verifierAccreditationId
      }),
    [calcRequest, importerEori, installationId, verifierAccreditationId]
  );

  const handleSelectCommodity = (id: CommodityId): void => {
    const profile = getCommodityProfile(id);
    setCommodityId(id);
    setRenewablePpaPct(profile.defaultRenewablePpaPct);
    setForeignCarbonPriceEur(profile.defaultForeignCarbonPriceEur);
  };

  const applyHighCarbonScenario = (): void => {
    setCommodityId("steel-bf-bof");
    setReportingYear(2026);
    setDataReportingMode("default");
    setEuEtsQuarter("Q3_2026");
    setEuEtsPriceEur(82.32);
    setRenewablePpaPct(5);
    setForeignCarbonPriceEur(0);
    setVesselSpeedKnots(20);
    setMaritimeRoute("cape");
  };

  const applyGreenDecarbScenario = (): void => {
    setCommodityId("steel-green-eaf");
    setReportingYear(2026);
    setDataReportingMode("actual");
    setEuEtsQuarter("Q3_2026");
    setEuEtsPriceEur(82.32);
    setRenewablePpaPct(85);
    setForeignCarbonPriceEur(12);
    setVesselSpeedKnots(14);
    setMaritimeRoute("suez");
  };

  const isCleanCorridor = calcResult.cbamTaxPerTonneEur <= 15 && dataReportingMode === "actual";

  return (
    <div className="app-shell">
      {/* Masthead */}
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand-block">
            <span className="brand-eyebrow">
              EU REGULATION 2023/956 &amp; IR (EU) 2026/1740 // DEFINITIVE CARBON LEDGER
            </span>
            <h1 className="brand-title">CarbonTrace ESG</h1>
            <span className="brand-subtitle">
              EU CBAM 2026 Definitive Carbon Ledger, Scope 1-2-3 Supply-Chain Twin &amp; Digital Product Passport Studio
            </span>
          </div>

          <div className="masthead-telemetry">
            <div className="telemetry-chip">
              <span className="telemetry-chip-label">EU ETS CARBON PRICE</span>
              <span className="telemetry-chip-value">EUR {euEtsPriceEur.toFixed(2)} / t</span>
            </div>
            <div className={`telemetry-chip ${isCleanCorridor ? "clean" : "alert"}`}>
              <span className="telemetry-chip-label">CBAM BORDER TAX</span>
              <span className="telemetry-chip-value">
                EUR {calcResult.cbamTaxPerTonneEur.toFixed(2)} / t
              </span>
            </div>
            <div className={`telemetry-chip ${calcResult.imoCiiRating === "A" || calcResult.imoCiiRating === "B" ? "clean" : ""}`}>
              <span className="telemetry-chip-label">IMO CII / SPEED</span>
              <span className="telemetry-chip-value">
                CLASS {calcResult.imoCiiRating} ({vesselSpeedKnots.toFixed(1)} kn)
              </span>
            </div>
            <div className={`telemetry-chip ${dataReportingMode === "default" ? "alert" : "clean"}`}>
              <span className="telemetry-chip-label">MARK-UP REGIME</span>
              <span className="telemetry-chip-value">
                {dataReportingMode === "actual"
                  ? "ACTUAL (1.00x)"
                  : `DEFAULT (+${calcResult.defaultMarkupPenaltyPct.toFixed(0)}%)`}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="tabs-bar" aria-label="Workbench Navigation">
        <div className="tabs-inner">
          <button
            type="button"
            className={`tab-btn ${activeTab === "globe_calc" ? "active" : ""}`}
            onClick={() => setActiveTab("globe_calc")}
          >
            01 // 3D SUPPLY-CHAIN GLOBE &amp; EU CBAM 2026 CALCULATOR
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === "phaseout_roi" ? "active" : ""}`}
            onClick={() => setActiveTab("phaseout_roi")}
          >
            02 // 2026-2034 FREE-ALLOCATION PHASE-OUT &amp; DECARBONIZATION ROI
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === "dpp_studio" ? "active" : ""}`}
            onClick={() => setActiveTab("dpp_studio")}
          >
            03 // EU DIGITAL PRODUCT PASSPORT (JSON-LD) &amp; VERIFIER AUDIT
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="workspace-main">
        {/* TAB 01: 3D SUPPLY-CHAIN GLOBE & CBAM CALCULATOR */}
        {activeTab === "globe_calc" && (
          <>
            {/* Executive KPI Strip */}
            <section className="grid-4-kpi" aria-label="CBAM Financial Telemetry">
              <div className={`kpi-card ${calcResult.totalCbamTaxEur === 0 ? "highlight-emerald" : "highlight-terracotta"}`}>
                <span className="kpi-label">EU BORDER TAX PER TONNE</span>
                <span className={`kpi-value ${calcResult.totalCbamTaxEur === 0 ? "emerald" : "terracotta"}`}>
                  EUR {calcResult.cbamTaxPerTonneEur.toFixed(2)}
                </span>
                <span className="kpi-sub">
                  CN {calcResult.cnCode} | {calcResult.reportingYear} Factor {(calcResult.cbamPhaseOutFactor * 100).toFixed(1)}%
                </span>
              </div>

              <div className={`kpi-card ${calcResult.totalCbamTaxEur === 0 ? "highlight-emerald" : "highlight-terracotta"}`}>
                <span className="kpi-label">TOTAL SHIPMENT CBAM LIABILITY</span>
                <span className={`kpi-value ${calcResult.totalCbamTaxEur === 0 ? "emerald" : "terracotta"}`}>
                  {fmtEurCompact(calcResult.totalCbamTaxEur)}
                </span>
                <span className="kpi-sub">
                  {calcResult.defaultValuePenaltyCostEur > 0
                    ? `Includes ${fmtEurCompact(calcResult.defaultValuePenaltyCostEur)} Default Markup Penalty`
                    : `${calcResult.tonnes.toLocaleString("en-US")} t verified installation data`}
                </span>
              </div>

              <div className="kpi-card highlight-slate">
                <span className="kpi-label">CERTIFICATES TO SURRENDER</span>
                <span className="kpi-value">
                  {calcResult.certificatesOwed.toLocaleString("en-US", { maximumFractionDigits: 1 })}
                </span>
                <span className="kpi-sub">
                  Free Alloc Shield: {calcResult.freeAllocationAdjustmentTotal.toLocaleString("en-US", { maximumFractionDigits: 0 })} tCO2e
                </span>
              </div>

              <div className="kpi-card highlight-teal">
                <span className="kpi-label">CRADLE-TO-BORDER INTENSITY</span>
                <span className="kpi-value teal">
                  {calcResult.totalCradleToBorderPerTonne.toFixed(3)} tCO2e/t
                </span>
                <span className="kpi-sub">
                  Bunker vs 20kn: {calcResult.bunkerCo2SavingsPctVs20Kn >= 0 ? "-" : "+"}
                  {Math.abs(calcResult.bunkerCo2SavingsPctVs20Kn).toFixed(1)}% CO2
                </span>
              </div>
            </section>

            <div className="grid-workbench-1">
              {/* Left Control Ledger */}
              <aside className="ledger-sheet">
                <div className="sheet-header">
                  <div className="sheet-title-group">
                    <span className="sheet-kicker">STATUTORY INPUT PARAMETERS</span>
                    <h2 className="sheet-title">Shipment &amp; Decarbonization Controls</h2>
                  </div>
                </div>

                <div className="sheet-body control-stack">
                  {/* One-click dramatic comparison triggers */}
                  <div className="control-group">
                    <span className="control-label">QUICK SCENARIO COMPARISON</span>
                    <div className="quick-scenario-bar">
                      <button
                        type="button"
                        className="action-btn terracotta small"
                        onClick={applyHighCarbonScenario}
                      >
                        BF-BOF COAL + DEFAULT PENALTY
                      </button>
                      <button
                        type="button"
                        className="action-btn primary small"
                        onClick={applyGreenDecarbScenario}
                      >
                        GREEN EAF + 85% PPA + 14KN
                      </button>
                    </div>
                  </div>

                  {/* Covered CN-Code Commodity Selector */}
                  <div className="control-group">
                    <span className="control-label">COVERED CN-CODE COMMODITY ROUTE</span>
                    <div className="preset-grid">
                      {COMMODITY_CATALOG.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`preset-btn ${commodityId === item.id ? "active" : ""}`}
                          onClick={() => handleSelectCommodity(item.id)}
                        >
                          <span className="preset-btn-cn">
                            CN {item.cnCode} // {item.sector}
                          </span>
                          <span className="preset-btn-name">{item.name}</span>
                          <span className="preset-btn-route">
                            Direct {item.directProcessIntensity.toFixed(2)} tCO2e/t
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Actual vs EU Default Punitive Markup */}
                  <div className="control-group">
                    <div className="control-row">
                      <span className="control-label">MRV REPORTING REGIME (IR 2026/1740)</span>
                      <span className="control-value">
                        {calcResult.defaultMarkupFactor.toFixed(2)}x
                      </span>
                    </div>
                    <div className="segmented-control">
                      <button
                        type="button"
                        className={`seg-btn ${dataReportingMode === "actual" ? "active-emerald" : ""}`}
                        onClick={() => setDataReportingMode("actual")}
                      >
                        ACTUAL VERIFIED (1.00x)
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${dataReportingMode === "default" ? "active-terracotta" : ""}`}
                        onClick={() => setDataReportingMode("default")}
                      >
                        DEFAULT PENALTY (+{reportingYear === 2026 ? "10" : reportingYear === 2027 ? "20" : "30"}%)
                      </button>
                    </div>
                  </div>

                  {/* Reporting Year */}
                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="year-slider">
                        DEFINITIVE REPORTING YEAR
                      </label>
                      <span className="control-value">
                        {reportingYear} (CBAM {(calcResult.cbamPhaseOutFactor * 100).toFixed(1)}%)
                      </span>
                    </div>
                    <input
                      id="year-slider"
                      type="range"
                      min={2026}
                      max={2034}
                      step={1}
                      value={reportingYear}
                      onChange={(e) => setReportingYear(Number(e.target.value))}
                    />
                  </div>

                  {/* EU ETS Reference Quarter & Price */}
                  <div className="control-group">
                    <div className="control-row">
                      <span className="control-label">EU ETS CARBON PRICE (EUR/tCO2e)</span>
                      <span className="control-value">EUR {euEtsPriceEur.toFixed(2)}</span>
                    </div>
                    <div className="segmented-control">
                      {EU_ETS_REFERENCE_PRICES.filter((q) => q.quarterId !== "CUSTOM").map((q) => (
                        <button
                          key={q.quarterId}
                          type="button"
                          className={`seg-btn ${euEtsQuarter === q.quarterId ? "active" : ""}`}
                          onClick={() => {
                            setEuEtsQuarter(q.quarterId);
                            setEuEtsPriceEur(q.priceEur);
                          }}
                        >
                          {q.quarterId.replace("_2026", "")} EUR {q.priceEur.toFixed(2)}
                        </button>
                      ))}
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={160}
                      step={0.5}
                      value={euEtsPriceEur}
                      aria-label="Custom EU ETS Spot Price EUR per tonne CO2e"
                      onChange={(e) => {
                        setEuEtsQuarter("CUSTOM");
                        setEuEtsPriceEur(Number(e.target.value));
                      }}
                    />
                  </div>

                  {/* Shipment Tonnage */}
                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="tonnes-slider">
                        SHIPMENT VOLUME (NET MASS)
                      </label>
                      <span className="control-value">{tonnes.toLocaleString("en-US")} t</span>
                    </div>
                    <input
                      id="tonnes-slider"
                      type="range"
                      min={1000}
                      max={100000}
                      step={1000}
                      value={tonnes}
                      onChange={(e) => setTonnes(Number(e.target.value))}
                    />
                  </div>

                  {/* Renewable PPA % */}
                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="ppa-slider">
                        INSTALLATION RENEWABLE PPA SHARE
                      </label>
                      <span className="control-value">{renewablePpaPct}%</span>
                    </div>
                    <input
                      id="ppa-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={renewablePpaPct}
                      onChange={(e) => setRenewablePpaPct(Number(e.target.value))}
                    />
                  </div>

                  {/* Maritime Slow-Steaming Speed */}
                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="speed-slider">
                        VESSEL SERVICE SPEED (IMO CII CUBIC LAW)
                      </label>
                      <span className="control-value">
                        {vesselSpeedKnots.toFixed(1)} kn (CII {calcResult.imoCiiRating})
                      </span>
                    </div>
                    <input
                      id="speed-slider"
                      type="range"
                      min={12}
                      max={22}
                      step={0.5}
                      value={vesselSpeedKnots}
                      onChange={(e) => setVesselSpeedKnots(Number(e.target.value))}
                    />
                  </div>

                  {/* Maritime Corridor */}
                  <div className="control-group">
                    <span className="control-label">MARITIME CORRIDOR TO ROTTERDAM</span>
                    <div className="segmented-control">
                      <button
                        type="button"
                        className={`seg-btn ${maritimeRoute === "suez" ? "active-emerald" : ""}`}
                        onClick={() => setMaritimeRoute("suez")}
                      >
                        SUEZ CANAL (BASE)
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${maritimeRoute === "cape" ? "active-terracotta" : ""}`}
                        onClick={() => setMaritimeRoute("cape")}
                      >
                        CAPE REROUTE (+34%)
                      </button>
                    </div>
                  </div>

                  {/* Foreign Carbon Price Credit */}
                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="foreign-price-slider">
                        CARBON PRICE PAID ABROAD (ART. 9 CREDIT)
                      </label>
                      <span className="control-value">EUR {foreignCarbonPriceEur.toFixed(0)} / t</span>
                    </div>
                    <input
                      id="foreign-price-slider"
                      type="range"
                      min={0}
                      max={80}
                      step={2}
                      value={foreignCarbonPriceEur}
                      onChange={(e) => setForeignCarbonPriceEur(Number(e.target.value))}
                    />
                  </div>

                  {/* Optional Annex II Indirect Stress Test */}
                  {!activeProfile.indirectCoveredByCbam && (
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={includeIndirectOverride}
                        onChange={(e) => setIncludeIndirectOverride(e.target.checked)}
                      />
                      <span>Stress-test Annex II Expansion (charge Scope 2 on {activeProfile.sector})</span>
                    </label>
                  )}
                </div>
              </aside>

              {/* Right Visualization & Ledger Stack */}
              <div className="control-stack">
                {/* Interactive Three.js 3D Global Supply-Chain Emissions Globe */}
                <section className="ledger-sheet">
                  <div className="sheet-header">
                    <div className="sheet-title-group">
                      <span className="sheet-kicker">INTERACTIVE WEBGL TELEMETRY // THREE.JS</span>
                      <h2 className="sheet-title">
                        Global Supply-Chain Emissions Globe &amp; Maritime Corridor
                      </h2>
                    </div>
                    <span className={`status-badge ${isCleanCorridor ? "emerald" : "terracotta"}`}>
                      {isCleanCorridor ? "LOW-CARBON CORRIDOR" : "ELEVATED CBAM EXPOSURE"}
                    </span>
                  </div>

                  <SupplyChainGlobe3D
                    profile={activeProfile}
                    result={calcResult}
                    renewablePpaPct={renewablePpaPct}
                  />

                  <div className="sheet-body" style={{ paddingTop: 14, paddingBottom: 14 }}>
                    <div className="formula-strip">
                      <span>
                        STATUTORY FORMULA: Certs = max(0, ({calcResult.directEmissionsTotal.toLocaleString("en-US")} +{" "}
                        {calcResult.applicableIndirectTotal.toLocaleString("en-US")}) x{" "}
                        {calcResult.defaultMarkupFactor.toFixed(2)} -{" "}
                        {calcResult.freeAllocationAdjustmentTotal.toLocaleString("en-US")} -{" "}
                        {calcResult.carbonPricePaidAbroadCreditTotal.toLocaleString("en-US")}) ={" "}
                        <strong>{calcResult.certificatesOwed.toLocaleString("en-US")}</strong>
                      </span>
                      <span style={{ color: "#0d9488", fontWeight: 700 }}>
                        VS 20KN BASELINE: {optimizationDelta.seaFreightCo2SavedTonnes >= 0 ? "-" : "+"}
                        {Math.abs(optimizationDelta.seaFreightCo2SavedTonnes).toLocaleString("en-US")} t SEA CO2 (
                        {optimizationDelta.seaFreightReductionPct >= 0 ? "-" : "+"}
                        {Math.abs(optimizationDelta.seaFreightReductionPct).toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </section>

                {/* Analytical SVG Scope 1-2-3 Sankey Breakdown */}
                <section className="ledger-sheet">
                  <div className="sheet-header">
                    <div className="sheet-title-group">
                      <span className="sheet-kicker">GHG PROTOCOL BILL-OF-MATERIALS LEDGER</span>
                      <h2 className="sheet-title">Scope 1-2-3 Emissions Sankey &amp; CBAM Boundary Split</h2>
                    </div>
                    <span className="status-badge teal">
                      ANNEX II INDIRECT: {calcResult.indirectEmissionsApplicable ? "INCLUDED" : "EXEMPT (DPP TRACKED)"}
                    </span>
                  </div>
                  <div className="sheet-body">
                    <ScopeSankeySvg result={calcResult} />
                  </div>
                </section>

                {/* Detailed Per-Stage Audit Ledger Table */}
                <section className="ledger-sheet">
                  <div className="sheet-header">
                    <div className="sheet-title-group">
                      <span className="sheet-kicker">ITEMIZED LINE-OF-ACCOUNTING</span>
                      <h2 className="sheet-title">Cradle-to-Rotterdam Stage Emissions &amp; CBAM Settlement</h2>
                    </div>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <table className="ledger-table">
                      <thead>
                        <tr>
                          <th>Stage / Regulatory Line Item</th>
                          <th>GHG Scope</th>
                          <th className="num">Specific (tCO2e/t)</th>
                          <th className="num">Shipment Total (tCO2e)</th>
                          <th>CBAM Annex II Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>01 / Raw Ore / Feedstock Extraction ({activeProfile.oreOriginName})</td>
                          <td className="mono">Scope 3 Upstream</td>
                          <td className="num">{calcResult.upstreamOrePerTonne.toFixed(4)}</td>
                          <td className="num">
                            {(calcResult.upstreamOrePerTonne * calcResult.tonnes).toLocaleString("en-US", {
                              maximumFractionDigits: 1
                            })}
                          </td>
                          <td className="mono">DPP Provenance</td>
                        </tr>
                        <tr>
                          <td>02 / Smelting / Calcination ({activeProfile.productionRoute})</td>
                          <td className="mono">Scope 1 Direct</td>
                          <td className="num">{calcResult.directPerTonne.toFixed(4)}</td>
                          <td className="num">
                            {calcResult.directEmissionsTotal.toLocaleString("en-US", {
                              maximumFractionDigits: 1
                            })}
                          </td>
                          <td className="mono" style={{ color: "#c2410c", fontWeight: 700 }}>
                            Chargeable ({calcResult.defaultMarkupFactor.toFixed(2)}x)
                          </td>
                        </tr>
                        <tr>
                          <td>03 / Installation Power ({renewablePpaPct}% Renewable PPA)</td>
                          <td className="mono">Scope 2 Indirect</td>
                          <td className="num">{calcResult.scope2ElectricityPerTonne.toFixed(4)}</td>
                          <td className="num">
                            {calcResult.scope2Total.toLocaleString("en-US", {
                              maximumFractionDigits: 1
                            })}
                          </td>
                          <td className="mono">
                            {calcResult.indirectEmissionsApplicable
                              ? "Chargeable (Annex II)"
                              : "Tracked in DPP"}
                          </td>
                        </tr>
                        <tr>
                          <td>
                            04 / Sea Freight ({calcResult.maritimeRoute.toUpperCase()},{" "}
                            {calcResult.vesselSpeedKnots.toFixed(1)} kn, {calcResult.transitDays.toFixed(1)} d)
                          </td>
                          <td className="mono">Scope 3 Freight</td>
                          <td className="num">{calcResult.seaFreightPerTonne.toFixed(4)}</td>
                          <td className="num">
                            {(calcResult.seaFreightPerTonne * calcResult.tonnes).toLocaleString("en-US", {
                              maximumFractionDigits: 1
                            })}
                          </td>
                          <td className="mono">IMO CII Rating {calcResult.imoCiiRating}</td>
                        </tr>
                        <tr>
                          <td>05 / EU Rotterdam Maasvlakte II Border Clearance</td>
                          <td className="mono">Scope 3 Port</td>
                          <td className="num">{calcResult.portClearancePerTonne.toFixed(4)}</td>
                          <td className="num">
                            {(calcResult.portClearancePerTonne * calcResult.tonnes).toLocaleString("en-US", {
                              maximumFractionDigits: 1
                            })}
                          </td>
                          <td className="mono">Shore-Power Terminal</td>
                        </tr>
                        <tr className="selected-row">
                          <td>
                            <strong>NET EU CBAM SETTLEMENT ({calcResult.euEtsQuarter})</strong>
                          </td>
                          <td className="mono">
                            <strong>{calcResult.certificatesOwed.toLocaleString("en-US")} certs</strong>
                          </td>
                          <td className="num">
                            <strong>EUR {calcResult.cbamTaxPerTonneEur.toFixed(2)}/t</strong>
                          </td>
                          <td className="num">
                            <strong>{fmtEur(calcResult.totalCbamTaxEur)}</strong>
                          </td>
                          <td className="mono">
                            <strong>
                              {calcResult.defaultValuePenaltyCostEur > 0
                                ? `+${fmtEurCompact(calcResult.defaultValuePenaltyCostEur)} Penalty`
                                : "Verified Optimal"}
                            </strong>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </div>
          </>
        )}

        {/* TAB 02: 2026-2034 FREE-ALLOCATION PHASE-OUT & DECARBONIZATION ROI */}
        {activeTab === "phaseout_roi" && (
          <div className="control-stack">
            {/* Forecast Controls Bar */}
            <section className="ledger-sheet">
              <div className="sheet-header">
                <div className="sheet-title-group">
                  <span className="sheet-kicker">
                    REGULATION (EU) 2023/956 ART. 31 // 9-YEAR HORIZON MODEL
                  </span>
                  <h2 className="sheet-title">
                    2026–2034 Free-Allocation Cliff &amp; Green Decarbonization CapEx ROI
                  </h2>
                </div>
                <span className="status-badge emerald">
                  BENCHMARK: {phaseOutForecast.commodityName} vs {phaseOutForecast.greenComparisonName}
                </span>
              </div>

              <div className="sheet-body">
                <div className="grid-4-kpi">
                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="annual-tonnes-slider">
                        ANNUAL EU IMPORT VOLUME
                      </label>
                      <span className="control-value">{annualTonnes.toLocaleString("en-US")} t/yr</span>
                    </div>
                    <input
                      id="annual-tonnes-slider"
                      type="range"
                      min={10000}
                      max={250000}
                      step={5000}
                      value={annualTonnes}
                      onChange={(e) => setAnnualTonnes(Number(e.target.value))}
                    />
                  </div>

                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="ets-esc-slider">
                        EU ETS ANNUAL ESCALATION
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
                      onChange={(e) => setEtsEscalationPct(Number(e.target.value))}
                    />
                  </div>

                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="green-ppa-slider">
                        GREEN ROUTE TARGET PPA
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
                      onChange={(e) => setGreenTargetPpaPct(Number(e.target.value))}
                    />
                  </div>

                  <div className="control-group">
                    <span className="control-label">SWITCH BASELINE COMMODITY</span>
                    <select
                      className="text-input"
                      value={commodityId}
                      onChange={(e) => handleSelectCommodity(e.target.value as CommodityId)}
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

            {/* 4 CFO KPI Cards */}
            <section className="grid-4-kpi">
              <div className="kpi-card highlight-terracotta">
                <span className="kpi-label">9-YR BAU DEFAULT PENALTY TAX</span>
                <span className="kpi-value terracotta">
                  {fmtEurCompact(phaseOutForecast.totalBauDefaultTaxEur)}
                </span>
                <span className="kpi-sub">
                  Verified BAU: {fmtEurCompact(phaseOutForecast.totalBauVerifiedTaxEur)}
                </span>
              </div>

              <div className="kpi-card highlight-emerald">
                <span className="kpi-label">9-YR GREEN ROUTE SAVINGS (VS VERIFIED)</span>
                <span className="kpi-value emerald">
                  {fmtEurCompact(phaseOutForecast.totalNineYearSavingsVsVerifiedEur)}
                </span>
                <span className="kpi-sub">
                  Vs Default Penalty: {fmtEurCompact(phaseOutForecast.totalNineYearSavingsVsDefaultEur)}
                </span>
              </div>

              <div className="kpi-card highlight-teal">
                <span className="kpi-label">GREEN CAPEX &amp; PAYBACK YEAR</span>
                <span className="kpi-value teal">
                  {phaseOutForecast.paybackYearVsVerified
                    ? `YEAR ${phaseOutForecast.paybackYearVsVerified}`
                    : "POST-2034"}
                </span>
                <span className="kpi-sub">
                  Est. CapEx: {fmtEurCompact(phaseOutForecast.estimatedGreenCapexEur)} (Default payback:{" "}
                  {phaseOutForecast.paybackYearVsDefault ?? "N/A"})
                </span>
              </div>

              <div className="kpi-card highlight-slate">
                <span className="kpi-label">9-YEAR DECARBONIZATION ROI</span>
                <span className="kpi-value emerald">
                  {phaseOutForecast.nineYearRoiPctVsVerified >= 0 ? "+" : ""}
                  {phaseOutForecast.nineYearRoiPctVsVerified.toFixed(1)}%
                </span>
                <span className="kpi-sub">
                  Vs Default Penalty: +{phaseOutForecast.nineYearRoiPctVsDefault.toFixed(1)}%
                </span>
              </div>
            </section>

            {/* Interactive SVG Phase-Out Chart */}
            <section className="ledger-sheet">
              <div className="sheet-header">
                <div className="sheet-title-group">
                  <span className="sheet-kicker">CLICK OR HOVER ANY YEAR COLUMN TO INSPECT LEDGER</span>
                  <h2 className="sheet-title">
                    Annual CBAM Liability Ramp: BAU Default vs BAU Verified vs Green Route
                  </h2>
                </div>
                <div className="globe-legend" style={{ border: "none", padding: 0 }}>
                  <span className="legend-item">
                    <span className="legend-swatch" style={{ background: "#c2410c" }} />
                    BAU DEFAULT PENALTY
                  </span>
                  <span className="legend-item">
                    <span className="legend-swatch" style={{ background: "#1e293b" }} />
                    BAU VERIFIED ACTUALS
                  </span>
                  <span className="legend-item">
                    <span className="legend-swatch" style={{ background: "#065f46" }} />
                    GREEN ROUTE
                  </span>
                </div>
              </div>
              <div className="sheet-body">
                <PhaseOutChartSvg
                  forecast={phaseOutForecast}
                  selectedYear={selectedForecastYear}
                  onSelectYear={setSelectedForecastYear}
                />
              </div>
            </section>

            {/* Full 9-Year Financial Schedule Table */}
            <section className="ledger-sheet">
              <div className="sheet-header">
                <div className="sheet-title-group">
                  <span className="sheet-kicker">YEAR-BY-YEAR STATUTORY SCHEDULE (2026–2034)</span>
                  <h2 className="sheet-title">CBAM Phase-Out Financial Exposure Ledger</h2>
                </div>
              </div>
              <div style={{ overflowX: "auto" }}>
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
                        onClick={() => setSelectedForecastYear(row.year)}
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
        )}

        {/* TAB 03: EU DIGITAL PRODUCT PASSPORT STUDIO */}
        {activeTab === "dpp_studio" && (
          <DppStudioPanel
            passport={passport}
            importerEori={importerEori}
            installationId={installationId}
            verifierAccreditationId={verifierAccreditationId}
            onChangeImporterEori={setImporterEori}
            onChangeInstallationId={setInstallationId}
            onChangeVerifierId={setVerifierAccreditationId}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>
            CARBONTRACE ESG // DETERMINISTIC .NET 10 + TYPESCRIPT PARITY ENGINE (SHA-256 MERKLE VERIFIED)
          </span>
          <span>
            REGULATION (EU) 2023/956 | IR (EU) 2026/1740 | IMO CII CUBIC LAW | ARCHITECT: TRUONG VAN TINH
          </span>
        </div>
      </footer>
    </div>
  );
};
