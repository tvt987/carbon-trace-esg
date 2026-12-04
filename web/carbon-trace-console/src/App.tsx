import React, { useMemo, useState } from "react";
import {
  COMMODITY_CATALOG,
  CommodityFamily,
  CommodityId,
  DataReportingMode,
  EU_ETS_REFERENCE_PRICES,
  EuEtsQuarterId,
  MaritimeRouteId,
  benchmarkSuppliers,
  calculateCbam,
  forecastPhaseOut,
  getCommodityProfile,
  issueDigitalProductPassport,
  optimizeSupplyChain
} from "./engines/cbamEngine";
import { Locale, TRANSLATIONS } from "./i18n/translations";
import { SupplyChainGlobe3D } from "./components/SupplyChainGlobe3D";
import { ScopeSankeySvg } from "./components/ScopeSankeySvg";
import { PhaseOutChartSvg } from "./components/PhaseOutChartSvg";
import { DppStudioPanel } from "./components/DppStudioPanel";
import { SupplierBenchmarkPanel } from "./components/SupplierBenchmarkPanel";

type WorkbenchTab = "globe_calc" | "phaseout_roi" | "dpp_studio" | "supplier_benchmark";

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
  const [locale, setLocale] = useState<Locale>("en");
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("globe_calc");

  const t = TRANSLATIONS[locale];

  // Shared shipment state across all 4 workbenches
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

  // Tab 04: Multi-Origin Supplier Benchmark & Vietnam Pilot Domestic ETS
  const [benchmarkFamily, setBenchmarkFamily] = useState<CommodityFamily>("steel");
  const [vietnamEtsPriceEur, setVietnamEtsPriceEur] = useState<number>(25);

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

  const supplierBenchmark = useMemo(
    () =>
      benchmarkSuppliers({
        commodityFamily: benchmarkFamily,
        tonnes,
        reportingYear,
        dataReportingMode,
        euEtsPriceEur,
        vietnamEtsPriceEurPerTco2: vietnamEtsPriceEur,
        maritimeRoute,
        vesselSpeedKnots
      }),
    [
      benchmarkFamily,
      tonnes,
      reportingYear,
      dataReportingMode,
      euEtsPriceEur,
      vietnamEtsPriceEur,
      maritimeRoute,
      vesselSpeedKnots
    ]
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
            <div className="brand-top-row">
              <span className="brand-eyebrow">{t.eyebrow}</span>
              <div className="lang-toggle" role="group" aria-label={t.langToggleAria}>
                <button
                  type="button"
                  className={`lang-btn ${locale === "en" ? "active" : ""}`}
                  onClick={() => setLocale("en")}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={`lang-btn ${locale === "vi" ? "active" : ""}`}
                  onClick={() => setLocale("vi")}
                >
                  VI
                </button>
              </div>
            </div>
            <h1 className="brand-title">CarbonTrace ESG</h1>
            <span className="brand-subtitle">{t.subtitle}</span>
          </div>

          <div className="masthead-telemetry">
            <div className="telemetry-chip">
              <span className="telemetry-chip-label">{t.chipEuEts}</span>
              <span className="telemetry-chip-value">EUR {euEtsPriceEur.toFixed(2)} / t</span>
            </div>
            <div className={`telemetry-chip ${isCleanCorridor ? "clean" : "alert"}`}>
              <span className="telemetry-chip-label">{t.chipCbamTax}</span>
              <span className="telemetry-chip-value">
                EUR {calcResult.cbamTaxPerTonneEur.toFixed(2)} / t
              </span>
            </div>
            <div
              className={`telemetry-chip ${
                calcResult.imoCiiRating === "A" || calcResult.imoCiiRating === "B" ? "clean" : ""
              }`}
            >
              <span className="telemetry-chip-label">{t.chipImoCii}</span>
              <span className="telemetry-chip-value">
                CLASS {calcResult.imoCiiRating} ({vesselSpeedKnots.toFixed(1)} kn)
              </span>
            </div>
            <div className={`telemetry-chip ${dataReportingMode === "default" ? "alert" : "clean"}`}>
              <span className="telemetry-chip-label">{t.chipMarkup}</span>
              <span className="telemetry-chip-value">
                {dataReportingMode === "actual"
                  ? t.actualLabel
                  : `${t.defaultLabel} (+${calcResult.defaultMarkupPenaltyPct.toFixed(0)}%)`}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs — Crisp 4-Column Architectural Strip */}
      <nav className="tabs-bar" aria-label="Workbench Navigation">
        <div className="tabs-inner">
          <button
            type="button"
            className={`tab-btn ${activeTab === "globe_calc" ? "active" : ""}`}
            onClick={() => setActiveTab("globe_calc")}
          >
            {t.tab1}
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === "phaseout_roi" ? "active" : ""}`}
            onClick={() => setActiveTab("phaseout_roi")}
          >
            {t.tab2}
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === "dpp_studio" ? "active" : ""}`}
            onClick={() => setActiveTab("dpp_studio")}
          >
            {t.tab3}
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === "supplier_benchmark" ? "active" : ""}`}
            onClick={() => setActiveTab("supplier_benchmark")}
          >
            {t.tab4}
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
              <div
                className={`kpi-card ${
                  calcResult.totalCbamTaxEur === 0 ? "highlight-emerald" : "highlight-terracotta"
                }`}
              >
                <span className="kpi-label">{t.kpiBorderTaxPerTonne}</span>
                <span
                  className={`kpi-value ${
                    calcResult.totalCbamTaxEur === 0 ? "emerald" : "terracotta"
                  }`}
                >
                  EUR {calcResult.cbamTaxPerTonneEur.toFixed(2)}
                </span>
                <span className="kpi-sub">
                  CN {calcResult.cnCode} | {calcResult.reportingYear} {t.kpiFactor}{" "}
                  {(calcResult.cbamPhaseOutFactor * 100).toFixed(1)}%
                </span>
              </div>

              <div
                className={`kpi-card ${
                  calcResult.totalCbamTaxEur === 0 ? "highlight-emerald" : "highlight-terracotta"
                }`}
              >
                <span className="kpi-label">{t.kpiTotalLiability}</span>
                <span
                  className={`kpi-value ${
                    calcResult.totalCbamTaxEur === 0 ? "emerald" : "terracotta"
                  }`}
                >
                  {fmtEurCompact(calcResult.totalCbamTaxEur)}
                </span>
                <span className="kpi-sub">
                  {calcResult.defaultValuePenaltyCostEur > 0
                    ? `${t.kpiIncludesPenalty} ${fmtEurCompact(calcResult.defaultValuePenaltyCostEur)}`
                    : `${calcResult.tonnes.toLocaleString("en-US")} t ${t.kpiVerifiedData}`}
                </span>
              </div>

              <div className="kpi-card highlight-slate">
                <span className="kpi-label">{t.kpiCertificates}</span>
                <span className="kpi-value">
                  {calcResult.certificatesOwed.toLocaleString("en-US", {
                    maximumFractionDigits: 1
                  })}
                </span>
                <span className="kpi-sub">
                  {t.kpiFreeAllocShield}{" "}
                  {calcResult.freeAllocationAdjustmentTotal.toLocaleString("en-US", {
                    maximumFractionDigits: 0
                  })}{" "}
                  tCO2e
                </span>
              </div>

              <div className="kpi-card highlight-teal">
                <span className="kpi-label">{t.kpiCradleIntensity}</span>
                <span className="kpi-value teal">
                  {calcResult.totalCradleToBorderPerTonne.toFixed(3)} tCO2e/t
                </span>
                <span className="kpi-sub">
                  {t.kpiBunkerVs20} {calcResult.bunkerCo2SavingsPctVs20Kn >= 0 ? "-" : "+"}
                  {Math.abs(calcResult.bunkerCo2SavingsPctVs20Kn).toFixed(1)}% CO2
                </span>
              </div>
            </section>

            <div className="grid-workbench-1">
              {/* Left Control Ledger */}
              <aside className="ledger-sheet">
                <div className="sheet-header">
                  <div className="sheet-title-group">
                    <span className="sheet-kicker">{t.ctrlKicker}</span>
                    <h2 className="sheet-title">{t.ctrlTitle}</h2>
                  </div>
                </div>

                <div className="sheet-body control-stack">
                  {/* Quick Comparison Triggers */}
                  <div className="control-group">
                    <span className="control-label">{t.quickScenario}</span>
                    <div className="quick-scenario-bar">
                      <button
                        type="button"
                        className="action-btn terracotta small"
                        onClick={applyHighCarbonScenario}
                      >
                        {t.btnHighCarbon}
                      </button>
                      <button
                        type="button"
                        className="action-btn primary small"
                        onClick={applyGreenDecarbScenario}
                      >
                        {t.btnGreenDecarb}
                      </button>
                    </div>
                  </div>

                  {/* Covered CN-Code Commodity Selector */}
                  <div className="control-group">
                    <span className="control-label">{t.commodityRouteLabel}</span>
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
                      <span className="control-label">{t.mrvRegimeLabel}</span>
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
                        {t.btnActualVerified}
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${
                          dataReportingMode === "default" ? "active-terracotta" : ""
                        }`}
                        onClick={() => setDataReportingMode("default")}
                      >
                        {t.btnDefaultPenalty} (+
                        {reportingYear === 2026 ? "10" : reportingYear === 2027 ? "20" : "30"}%)
                      </button>
                    </div>
                  </div>

                  {/* Reporting Year */}
                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="year-slider">
                        {t.reportingYearLabel}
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
                      <span className="control-label">{t.euEtsPriceLabel}</span>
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
                        {t.shipmentVolumeLabel}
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
                        {t.renewablePpaLabel}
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
                        {t.vesselSpeedLabel}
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
                    <span className="control-label">{t.maritimeCorridorLabel}</span>
                    <div className="segmented-control">
                      <button
                        type="button"
                        className={`seg-btn ${maritimeRoute === "suez" ? "active-emerald" : ""}`}
                        onClick={() => setMaritimeRoute("suez")}
                      >
                        {t.btnSuez}
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${maritimeRoute === "cape" ? "active-terracotta" : ""}`}
                        onClick={() => setMaritimeRoute("cape")}
                      >
                        {t.btnCape}
                      </button>
                    </div>
                  </div>

                  {/* Foreign Carbon Price Credit */}
                  <div className="control-group">
                    <div className="control-row">
                      <label className="control-label" htmlFor="foreign-price-slider">
                        {t.foreignPriceLabel}
                      </label>
                      <span className="control-value">
                        EUR {foreignCarbonPriceEur.toFixed(0)} / t
                      </span>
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
                      <span>
                        {t.annex2StressLabel} {activeProfile.sector})
                      </span>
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
                      <span className="sheet-kicker">{t.globeKicker}</span>
                      <h2 className="sheet-title">{t.globeTitle}</h2>
                    </div>
                    <span className={`status-badge ${isCleanCorridor ? "emerald" : "terracotta"}`}>
                      {isCleanCorridor ? t.badgeLowCarbon : t.badgeElevatedExposure}
                    </span>
                  </div>

                  <SupplyChainGlobe3D
                    profile={activeProfile}
                    result={calcResult}
                    renewablePpaPct={renewablePpaPct}
                    t={t}
                  />

                  <div className="sheet-body" style={{ paddingTop: 14, paddingBottom: 14 }}>
                    <div className="formula-strip">
                      <span>
                        {t.formulaPrefix} Certs = max(0, (
                        {calcResult.directEmissionsTotal.toLocaleString("en-US")} +{" "}
                        {calcResult.applicableIndirectTotal.toLocaleString("en-US")}) x{" "}
                        {calcResult.defaultMarkupFactor.toFixed(2)} -{" "}
                        {calcResult.freeAllocationAdjustmentTotal.toLocaleString("en-US")} -{" "}
                        {calcResult.carbonPricePaidAbroadCreditTotal.toLocaleString("en-US")}) ={" "}
                        <strong>{calcResult.certificatesOwed.toLocaleString("en-US")}</strong>
                      </span>
                      <span style={{ color: "#0d9488", fontWeight: 700 }}>
                        {t.vs20knBaseline}{" "}
                        {optimizationDelta.seaFreightCo2SavedTonnes >= 0 ? "-" : "+"}
                        {Math.abs(optimizationDelta.seaFreightCo2SavedTonnes).toLocaleString(
                          "en-US"
                        )}{" "}
                        t SEA CO2 ({optimizationDelta.seaFreightReductionPct >= 0 ? "-" : "+"}
                        {Math.abs(optimizationDelta.seaFreightReductionPct).toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </section>

                {/* Analytical SVG Scope 1-2-3 Sankey Breakdown */}
                <section className="ledger-sheet">
                  <div className="sheet-header">
                    <div className="sheet-title-group">
                      <span className="sheet-kicker">{t.sankeyKicker}</span>
                      <h2 className="sheet-title">{t.sankeyTitle}</h2>
                    </div>
                    <span className="status-badge teal">
                      {calcResult.indirectEmissionsApplicable ? t.annex2Included : t.annex2Exempt}
                    </span>
                  </div>
                  <div className="sheet-body">
                    <ScopeSankeySvg result={calcResult} t={t} />
                  </div>
                </section>

                {/* Detailed Per-Stage Audit Ledger Table */}
                <section className="ledger-sheet">
                  <div className="sheet-header">
                    <div className="sheet-title-group">
                      <span className="sheet-kicker">{t.tableKicker}</span>
                      <h2 className="sheet-title">{t.tableTitle}</h2>
                    </div>
                  </div>
                  <div className="table-scroll-wrap">
                    <table className="ledger-table">
                      <thead>
                        <tr>
                          <th>{t.colStage}</th>
                          <th>{t.colScope}</th>
                          <th className="num">{t.colSpecific}</th>
                          <th className="num">{t.colShipmentTotal}</th>
                          <th>{t.colAnnexStatus}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>
                            01 / Raw Ore / Feedstock Extraction ({activeProfile.oreOriginName})
                          </td>
                          <td className="mono">Scope 3 Upstream</td>
                          <td className="num">{calcResult.upstreamOrePerTonne.toFixed(4)}</td>
                          <td className="num">
                            {(calcResult.upstreamOrePerTonne * calcResult.tonnes).toLocaleString(
                              "en-US",
                              {
                                maximumFractionDigits: 1
                              }
                            )}
                          </td>
                          <td className="mono">DPP Provenance</td>
                        </tr>
                        <tr>
                          <td>
                            02 / Smelting / Calcination ({activeProfile.productionRoute})
                          </td>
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
                            {calcResult.vesselSpeedKnots.toFixed(1)} kn,{" "}
                            {calcResult.transitDays.toFixed(1)} d)
                          </td>
                          <td className="mono">Scope 3 Freight</td>
                          <td className="num">{calcResult.seaFreightPerTonne.toFixed(4)}</td>
                          <td className="num">
                            {(calcResult.seaFreightPerTonne * calcResult.tonnes).toLocaleString(
                              "en-US",
                              {
                                maximumFractionDigits: 1
                              }
                            )}
                          </td>
                          <td className="mono">IMO CII Rating {calcResult.imoCiiRating}</td>
                        </tr>
                        <tr>
                          <td>05 / EU Rotterdam Maasvlakte II Border Clearance</td>
                          <td className="mono">Scope 3 Port</td>
                          <td className="num">{calcResult.portClearancePerTonne.toFixed(4)}</td>
                          <td className="num">
                            {(calcResult.portClearancePerTonne * calcResult.tonnes).toLocaleString(
                              "en-US",
                              {
                                maximumFractionDigits: 1
                              }
                            )}
                          </td>
                          <td className="mono">Shore-Power Terminal</td>
                        </tr>
                        <tr className="selected-row">
                          <td>
                            <strong>
                              {t.netSettlementRow} ({calcResult.euEtsQuarter})
                            </strong>
                          </td>
                          <td className="mono">
                            <strong>
                              {calcResult.certificatesOwed.toLocaleString("en-US")} certs
                            </strong>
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
                                : t.verifiedOptimal}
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
                      onChange={(e) => setAnnualTonnes(Number(e.target.value))}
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
                      onChange={(e) => setEtsEscalationPct(Number(e.target.value))}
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
                      onChange={(e) => setGreenTargetPpaPct(Number(e.target.value))}
                    />
                  </div>

                  <div className="control-group">
                    <span className="control-label">{t.p2SwitchCommodity}</span>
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
                  {t.p2KpiVsDefault}{" "}
                  {fmtEurCompact(phaseOutForecast.totalNineYearSavingsVsDefaultEur)}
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
                  {t.p2KpiEstCapex} {fmtEurCompact(phaseOutForecast.estimatedGreenCapexEur)}{" "}
                  (Default: {phaseOutForecast.paybackYearVsDefault ?? "N/A"})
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

            {/* Interactive SVG Phase-Out Chart */}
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
            t={t}
          />
        )}

        {/* TAB 04: MULTI-ORIGIN SUPPLIER BENCHMARK & VIETNAM ETS CARBON CREDIT OFFSET */}
        {activeTab === "supplier_benchmark" && (
          <SupplierBenchmarkPanel
            benchmark={supplierBenchmark}
            commodityFamily={benchmarkFamily}
            vietnamEtsPriceEur={vietnamEtsPriceEur}
            reportingYear={reportingYear}
            tonnes={tonnes}
            dataReportingMode={dataReportingMode}
            maritimeRoute={maritimeRoute}
            importerEori={importerEori}
            verifierAccreditationId={verifierAccreditationId}
            onChangeCommodityFamily={setBenchmarkFamily}
            onChangeVietnamEtsPrice={setVietnamEtsPriceEur}
            onChangeReportingYear={setReportingYear}
            onChangeTonnes={setTonnes}
            t={t}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>{t.footerLeft}</span>
          <span>{t.footerRight}</span>
        </div>
      </footer>
    </div>
  );
};
