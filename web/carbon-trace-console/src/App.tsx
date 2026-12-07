import React, {
  Suspense,
  lazy,
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useState
} from "react";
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
  evaluateSupplyQuality,
  getCommodityProfile,
  issueDigitalProductPassport,
  optimizeSupplyChain
} from "./engines/cbamEngine";
import type {
  StageCameraPreset,
  StagePickZone
} from "./components/NorthSeaDecarbStage3D";
import type { PcafMixState } from "./components/SupplyQualityPanel";
import type { DeepModuleTab } from "./components/WorkbenchDeep";
import type { NorthSeaLightingMode } from "./graphics/northSeaShaders";
import { Locale, TRANSLATIONS } from "./i18n/translations";
import {
  decodeAndVerifyReplayToken,
  encodeReplayToken
} from "./utils/deterministicReplayCodec";
import { matchStudioShortcut } from "./utils/studioMotion";

// Strictly 1 eager-mounted 3D stage chunk + deferred below-fold workbench-deep & project-docs chunks
const NorthSeaDecarbStage3D = lazy(() => import("./components/NorthSeaDecarbStage3D"));
const WorkbenchDeep = lazy(() => import("./components/WorkbenchDeep"));
const ProjectDocsDrawer = lazy(() => import("./components/ProjectDocsDrawer"));

const DEEP_MODULES: readonly DeepModuleTab[] = [
  "dpp_studio",
  "sankey_ledger",
  "phaseout_roi",
  "supplier_benchmark",
  "pcaf_scrap"
];

const VALID_COMMODITIES = new Set<string>(COMMODITY_CATALOG.map((c) => c.id));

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

function localizeCommodityShort(id: CommodityId, locale: Locale): string {
  if (locale === "en") {
    switch (id) {
      case "steel-bf-bof":
        return "CN 7208 · Steel HRC (BF-BOF Coal)";
      case "steel-green-eaf":
        return "CN 7208 · Green H2-DRI-EAF Steel";
      case "aluminium-coal":
        return "CN 7601 · Aluminium (Coal Smelter)";
      case "aluminium-hydro":
        return "CN 7601 · Aluminium (Hydro Smelter)";
      case "cement-clinker":
        return "CN 2523 · Portland Cement Clinker";
      case "ammonia-fertilizer":
        return "CN 2814 · Anhydrous Ammonia (SMR)";
    }
  }
  switch (id) {
    case "steel-bf-bof":
      return "CN 7208 · Thép Cuộn HRC (Lò Cao Than)";
    case "steel-green-eaf":
      return "CN 7208 · Thép Xanh H2-DRI-EAF";
    case "aluminium-coal":
      return "CN 7601 · Nhôm Thỏi (Nhiệt Điện Than)";
    case "aluminium-hydro":
      return "CN 7601 · Nhôm Thỏi (Thủy Điện Xanh)";
    case "cement-clinker":
      return "CN 2523 · Clinker Xi Măng Portland";
    case "ammonia-fertilizer":
      return "CN 2814 · Amoniac Phân Bón (SMR)";
  }
}

export const App: React.FC = () => {
  const [locale, setLocale] = useState<Locale>("en");
  const [lightingMode, setLightingMode] = useState<NorthSeaLightingMode>("twilight_dawn");
  const [cameraPreset, setCameraPreset] = useState<StageCameraPreset>("coastal_overview");
  const [cutawayEnabled, setCutawayEnabled] = useState<boolean>(false);
  const [isScenePaused, setIsScenePaused] = useState<boolean>(false);
  const [cameraResetSeq, setCameraResetSeq] = useState<number>(0);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);

  // Deferred Deep Workbench state (0 B fetched at T=0 until opened!)
  const [isDeepOpen, setIsDeepOpen] = useState<boolean>(false);
  const [activeDeepModule, setActiveDeepModule] = useState<DeepModuleTab>("dpp_studio");

  // Wave 13 ?replay= state
  const [replayToken, setReplayToken] = useState<string | null>(null);
  const [replayDigest, setReplayDigest] = useState<string | null>(null);
  const [replayBanner, setReplayBanner] = useState<string | null>(null);

  const t = TRANSLATIONS[locale];

  // Shared shipment & decarbonization state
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

  // Secondary Deep Workbench parameters
  const [annualTonnes, setAnnualTonnes] = useState<number>(50000);
  const [etsEscalationPct, setEtsEscalationPct] = useState<number>(5.5);
  const [greenTargetPpaPct, setGreenTargetPpaPct] = useState<number>(85);
  const [selectedForecastYear, setSelectedForecastYear] = useState<number>(2030);
  const [importerEori, setImporterEori] = useState<string>("NL821495023B01");
  const [installationId, setInstallationId] = useState<string>("INST-VN-HT-0042");
  const [verifierAccreditationId, setVerifierAccreditationId] = useState<string>(
    "EU-CBAM-VER-2026-DE-091"
  );
  const [benchmarkFamily, setBenchmarkFamily] = useState<CommodityFamily>("steel");
  const [vietnamEtsPriceEur, setVietnamEtsPriceEur] = useState<number>(25);
  const [qualityFamily, setQualityFamily] = useState<CommodityFamily>("steel");
  const [secondaryScrapPct, setSecondaryScrapPct] = useState<number>(15);
  const [pcafMix, setPcafMix] = useState<PcafMixState>({
    tier1: 15,
    tier2: 20,
    tier3: 25,
    tier4: 25,
    tier5: 15
  });

  // Hydrate tamper-evident ?replay=<token> bundle on arrival if present
  useEffect(() => {
    if (typeof window === "undefined") return;
    const rawParam = new URLSearchParams(window.location.search).get("replay");
    if (!rawParam) return;
    let cancelled = false;
    void decodeAndVerifyReplayToken(rawParam).then((res) => {
      if (cancelled) return;
      if (!res.valid || !res.payload || res.payload.appId !== "carbon-trace-esg") {
        setReplayBanner("TAMPERED");
        return;
      }
      const p = res.payload.params;
      if (typeof p.commodityId === "string" && VALID_COMMODITIES.has(p.commodityId)) {
        setCommodityId(p.commodityId as CommodityId);
      }
      if (typeof p.tonnes === "number" && p.tonnes >= 1000 && p.tonnes <= 100000) {
        setTonnes(p.tonnes);
      }
      if (typeof p.reportingYear === "number" && p.reportingYear >= 2026 && p.reportingYear <= 2034) {
        setReportingYear(Math.trunc(p.reportingYear));
      }
      if (p.mode === "actual" || p.mode === "default") {
        setDataReportingMode(p.mode);
      }
      if (typeof p.etsEur === "number" && p.etsEur >= 50 && p.etsEur <= 160) {
        setEuEtsPriceEur(p.etsEur);
        setEuEtsQuarter("CUSTOM");
      }
      if (typeof p.ppaPct === "number" && p.ppaPct >= 0 && p.ppaPct <= 100) {
        setRenewablePpaPct(p.ppaPct);
      }
      if (typeof p.scrapPct === "number" && p.scrapPct >= 0 && p.scrapPct <= 90) {
        setSecondaryScrapPct(p.scrapPct);
      }
      if (typeof p.foreignEur === "number" && p.foreignEur >= 0 && p.foreignEur <= 80) {
        setForeignCarbonPriceEur(p.foreignEur);
      }
      if (typeof p.speedKn === "number" && p.speedKn >= 12 && p.speedKn <= 22) {
        setVesselSpeedKnots(p.speedKn);
      }
      if (p.route === "suez" || p.route === "cape") {
        setMaritimeRoute(p.route);
      }
      setReplayToken(rawParam);
      setReplayDigest(res.digestHex);
      setReplayBanner("VERIFIED");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent): void => {
      const action = matchStudioShortcut(ev, DEEP_MODULES.length);
      if (!action) return;
      switch (action.type) {
        case "tab":
          setIsDeepOpen(true);
          setActiveDeepModule(DEEP_MODULES[action.index]);
          break;
        case "togglePlay":
          ev.preventDefault();
          setIsScenePaused((prev) => !prev);
          break;
        case "resetCamera":
          setCameraPreset("coastal_overview");
          setCutawayEnabled(false);
          setCameraResetSeq((n) => n + 1);
          break;
        case "toggleLocale":
          setLocale((prev) => (prev === "en" ? "vi" : "en"));
          break;
        case "toggleShortcuts":
          setShowShortcuts((prev) => !prev);
          break;
        case "closeShortcuts":
          setShowShortcuts(false);
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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

  const deferredCalcRequest = useDeferredValue(calcRequest);
  const deferredImporterEori = useDeferredValue(importerEori);
  const deferredInstallationId = useDeferredValue(installationId);
  const deferredVerifierAccreditationId = useDeferredValue(verifierAccreditationId);
  const deferredBenchmarkFamily = useDeferredValue(benchmarkFamily);
  const deferredVietnamEtsPriceEur = useDeferredValue(vietnamEtsPriceEur);
  const deferredQualityFamily = useDeferredValue(qualityFamily);
  const deferredSecondaryScrapPct = useDeferredValue(secondaryScrapPct);
  const deferredPcafMix = useDeferredValue(pcafMix);

  const calcResult = useMemo(() => calculateCbam(deferredCalcRequest), [deferredCalcRequest]);

  const optimizationDelta = useMemo(
    () =>
      optimizeSupplyChain({
        commodityId: deferredCalcRequest.commodityId,
        tonnes: deferredCalcRequest.tonnes,
        reportingYear: deferredCalcRequest.reportingYear,
        euEtsPriceEur: deferredCalcRequest.euEtsPriceEur,
        currentSpeedKnots: 20,
        targetSpeedKnots: deferredCalcRequest.vesselSpeedKnots,
        currentRenewablePpaPct: 10,
        targetRenewablePpaPct: deferredCalcRequest.renewablePpaPct,
        maritimeRoute: deferredCalcRequest.maritimeRoute,
        foreignCarbonPriceEurPerTco2: deferredCalcRequest.foreignCarbonPriceEurPerTco2
      }),
    [deferredCalcRequest]
  );

  const passport = useMemo(
    () =>
      issueDigitalProductPassport({
        calculation: deferredCalcRequest,
        importerEori: deferredImporterEori,
        installationId: deferredInstallationId,
        verifierAccreditationId: deferredVerifierAccreditationId
      }),
    [
      deferredCalcRequest,
      deferredImporterEori,
      deferredInstallationId,
      deferredVerifierAccreditationId
    ]
  );

  const supplierBenchmark = useMemo(
    () =>
      isDeepOpen
        ? benchmarkSuppliers({
            commodityFamily: deferredBenchmarkFamily,
            tonnes: deferredCalcRequest.tonnes,
            reportingYear: deferredCalcRequest.reportingYear,
            dataReportingMode: deferredCalcRequest.dataReportingMode,
            euEtsPriceEur: deferredCalcRequest.euEtsPriceEur,
            vietnamEtsPriceEurPerTco2: deferredVietnamEtsPriceEur,
            maritimeRoute: deferredCalcRequest.maritimeRoute,
            vesselSpeedKnots: deferredCalcRequest.vesselSpeedKnots
          })
        : null,
    [isDeepOpen, deferredBenchmarkFamily, deferredCalcRequest, deferredVietnamEtsPriceEur]
  );

  const supplyQuality = useMemo(
    () =>
      isDeepOpen
        ? evaluateSupplyQuality({
            commodityFamily: deferredQualityFamily,
            tonnes: deferredCalcRequest.tonnes,
            reportingYear: deferredCalcRequest.reportingYear,
            euEtsPriceEur: deferredCalcRequest.euEtsPriceEur,
            foreignCarbonPriceEurPerTco2: deferredCalcRequest.foreignCarbonPriceEurPerTco2,
            secondaryScrapPct: Math.min(
              deferredSecondaryScrapPct,
              deferredQualityFamily === "steel" ? 90 : 85
            ),
            pcafTier1Pct: deferredPcafMix.tier1,
            pcafTier2Pct: deferredPcafMix.tier2,
            pcafTier3Pct: deferredPcafMix.tier3,
            pcafTier4Pct: deferredPcafMix.tier4,
            pcafTier5Pct: deferredPcafMix.tier5
          })
        : null,
    [
      isDeepOpen,
      deferredQualityFamily,
      deferredCalcRequest,
      deferredSecondaryScrapPct,
      deferredPcafMix
    ]
  );

  const handleMintReplayProof = (): void => {
    void encodeReplayToken({
      appId: "carbon-trace-esg",
      seed: 20260415,
      stepCount: reportingYear - 2025,
      params: {
        commodityId,
        tonnes,
        reportingYear,
        mode: dataReportingMode,
        etsEur: euEtsPriceEur,
        ppaPct: renewablePpaPct,
        scrapPct: secondaryScrapPct,
        foreignEur: foreignCarbonPriceEur,
        speedKn: vesselSpeedKnots,
        route: maritimeRoute
      }
    }).then((bundle) => {
      setReplayToken(bundle.token);
      setReplayDigest(bundle.digestHex);
      setReplayBanner("SEALED");
      if (typeof window !== "undefined" && window.history?.replaceState) {
        const url = new URL(window.location.href);
        url.searchParams.set("replay", bundle.token);
        window.history.replaceState(null, "", `${url.pathname}${url.search}`);
      }
    });
  };

  const handleSelectCommodity = (id: CommodityId): void => {
    const profile = getCommodityProfile(id);
    startTransition(() => {
      setCommodityId(id);
      setRenewablePpaPct(profile.defaultRenewablePpaPct);
      setForeignCarbonPriceEur(profile.defaultForeignCarbonPriceEur);
    });
  };

  const handleChangeQualityFamily = (family: CommodityFamily): void => {
    startTransition(() => {
      setQualityFamily(family);
      const maxScrap = family === "steel" ? 90 : 85;
      if (secondaryScrapPct > maxScrap) {
        setSecondaryScrapPct(maxScrap);
      }
    });
  };

  const applyHighCarbonScenario = (): void => {
    startTransition(() => {
      setCommodityId("steel-bf-bof");
      setReportingYear(2026);
      setDataReportingMode("default");
      setEuEtsQuarter("Q3_2026");
      setEuEtsPriceEur(82.32);
      setRenewablePpaPct(5);
      setSecondaryScrapPct(10);
      setForeignCarbonPriceEur(0);
      setVesselSpeedKnots(20);
      setMaritimeRoute("cape");
      setCutawayEnabled(false);
      setCameraPreset("coastal_overview");
    });
  };

  const applyGreenSimulatorAndOpenDpp = (): void => {
    startTransition(() => {
      setCommodityId("steel-green-eaf");
      setReportingYear(2026);
      setDataReportingMode("actual");
      setEuEtsQuarter("Q3_2026");
      setEuEtsPriceEur(82.32);
      setRenewablePpaPct(85);
      setSecondaryScrapPct(65);
      setForeignCarbonPriceEur(12);
      setVesselSpeedKnots(14);
      setMaritimeRoute("suez");
      setCutawayEnabled(false);
      setCameraPreset("customs_arch");
      setIsDeepOpen(true);
      setActiveDeepModule("dpp_studio");
    });
    handleMintReplayProof();
  };

  const handlePick3DZone = (zone: StagePickZone): void => {
    startTransition(() => {
      if (zone === "bf_bof_smelter") {
        setDataReportingMode((prev) => (prev === "actual" ? "default" : "actual"));
      } else if (zone === "green_h2_wind") {
        setCommodityId("steel-green-eaf");
        setRenewablePpaPct(85);
        setSecondaryScrapPct(65);
      } else if (zone === "panamax_vessel") {
        setVesselSpeedKnots((prev) => (prev <= 15 ? 20 : 14));
      } else if (zone === "customs_dpp_arch") {
        setCameraPreset("customs_arch");
        setIsDeepOpen(true);
        setActiveDeepModule("dpp_studio");
      }
    });
  };

  const openDeepModule = (mod: DeepModuleTab): void => {
    startTransition(() => {
      setIsDeepOpen(true);
      setActiveDeepModule(mod);
    });
  };

  const isCleanCorridor = calcResult.cbamTaxPerTonneEur <= 15 && dataReportingMode === "actual";

  return (
    <div className="app-shell">
      {/* Single <= 50px EU CBAM Compliance Masthead */}
      <header className="cbam-masthead">
        <div className="cbam-masthead-inner">
          <div className="masthead-brand">
            <span className="brand-mark" />
            <h1 className="masthead-title">CARBONTRACE ESG</h1>
            <span className="masthead-reg-pill">
              {locale === "vi" ? "CBAM EU 2023/956 · IR 2026/1740" : "EU CBAM 2023/956 · IR 2026/1740"}
            </span>
          </div>

          <div className="masthead-metrics-strip">
            <span className="m-pill">
              ETS EUR {euEtsPriceEur.toFixed(2)}/t
            </span>
            <span className={`m-pill ${isCleanCorridor ? "emerald" : "amber"}`}>
              CBAM EUR {calcResult.cbamTaxPerTonneEur.toFixed(2)}/t
            </span>
            <span className="m-pill gold">
              {calcResult.certificatesOwed.toLocaleString("en-US", { maximumFractionDigits: 1 })}{" "}
              {locale === "vi" ? "CHỨNG CHỈ" : "CERTS"}
            </span>
            <span
              className={`m-pill ${
                calcResult.imoCiiRating === "A" || calcResult.imoCiiRating === "B" ? "emerald" : ""
              }`}
            >
              CII {calcResult.imoCiiRating} · {vesselSpeedKnots.toFixed(1)} kn
            </span>
            <span className={`m-pill ${dataReportingMode === "default" ? "amber" : "emerald"}`}>
              {dataReportingMode === "actual"
                ? locale === "vi"
                  ? "THỰC TẾ 1.00x"
                  : "ACTUAL 1.00x"
                : `${locale === "vi" ? "MẶC ĐỊNH" : "DEFAULT"} +${calcResult.defaultMarkupPenaltyPct.toFixed(0)}%`}
            </span>
          </div>

          <div className="masthead-actions">
            <Suspense fallback={null}>
              <ProjectDocsDrawer locale={locale} />
            </Suspense>

            <button
              type="button"
              className={`replay-btn ${replayBanner === "VERIFIED" || replayBanner === "SEALED" ? "verified" : ""}`}
              onClick={handleMintReplayProof}
              title={
                locale === "vi"
                  ? "Tạo mã niêm phong trạng thái ?replay= SHA-256"
                  : "Mint tamper-evident ?replay= SHA-256 state proof"
              }
            >
              {replayDigest
                ? `DPP #${replayDigest.slice(0, 6).toUpperCase()}`
                : replayBanner === "TAMPERED"
                  ? locale === "vi"
                    ? "LỖI REPLAY"
                    : "REPLAY ERR"
                  : "?replay="}
            </button>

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

            <button
              type="button"
              className={`shortcut-trigger-btn mono ${showShortcuts ? "active" : ""}`}
              aria-expanded={showShortcuts}
              aria-label={locale === "vi" ? "Phím tắt (?)" : "Keyboard Shortcuts (?)"}
              onClick={() => setShowShortcuts((prev) => !prev)}
            >
              ?
            </button>
          </div>
        </div>
      </header>

      {/* Persistent Above-the-Fold 3D Hero Stage (>= 68% width x >= 596px height) + Right Inspector */}
      <section className="hero-workbench-grid" aria-label="Coastal Decarbonization 3D Twin and Controls">
        <div className="northsea-stage-card">
          <Suspense
            fallback={
              <div className="northsea-stage-wrap" style={{ display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                <span className="mono">{t.loadingPanelLabel}</span>
              </div>
            }
          >
            <NorthSeaDecarbStage3D
              profile={activeProfile}
              result={calcResult}
              renewablePpaPct={renewablePpaPct}
              secondaryScrapPct={secondaryScrapPct}
              lightingMode={lightingMode}
              onToggleLighting={() =>
                setLightingMode((prev) =>
                  prev === "twilight_dawn" ? "noon_daylight" : "twilight_dawn"
                )
              }
              cameraPreset={cameraPreset}
              onSelectCameraPreset={setCameraPreset}
              cutawayEnabled={cutawayEnabled}
              onToggleCutaway={() => {
                setCutawayEnabled((prev) => {
                  const next = !prev;
                  setCameraPreset(next ? "smelter_cutaway" : "coastal_overview");
                  return next;
                });
              }}
              isPaused={isScenePaused}
              onTogglePause={() => setIsScenePaused((prev) => !prev)}
              cameraResetSeq={cameraResetSeq}
              onResetCamera={() => {
                setCutawayEnabled(false);
                setCameraPreset("coastal_overview");
                setCameraResetSeq((n) => n + 1);
              }}
              onPickZone={handlePick3DZone}
              merkleRootHex={passport.merkleProvenance.merkleRoot}
              locale={locale}
            />
          </Suspense>
        </div>

        {/* Right Statutory Control & Live KPI Inspector Rail */}
        <aside className="inspector-rail">
          <div>
            <div className="inspector-head">
              <h2 className="inspector-title">
                {locale === "vi" ? "Điều Khiển CBAM & Giảm Phát Thải" : "CBAM & Decarbonization Controls"}
              </h2>
              <span className={`status-badge ${isCleanCorridor ? "emerald" : "terracotta"}`}>
                {isCleanCorridor
                  ? locale === "vi"
                    ? "XANH TỐI ƯU"
                    : "CLEAN ROUTE"
                  : locale === "vi"
                    ? "THUẾ CBAM"
                    : "CBAM ACTIVE"}
              </span>
            </div>

            <div className="scenario-duo-grid" style={{ marginTop: 8 }}>
              <button
                type="button"
                className="action-btn terracotta small"
                onClick={applyHighCarbonScenario}
              >
                {locale === "vi" ? "Lò Than + Mặc Định" : "BF-BOF Default"}
              </button>
              <button
                type="button"
                className="action-btn primary small"
                onClick={applyGreenSimulatorAndOpenDpp}
              >
                {locale === "vi" ? "Mô Phỏng H2 & DPP" : "Decarb Simulator & DPP"}
              </button>
            </div>
          </div>

          <div className="inspector-sliders">
            <div className="compact-field">
              <div className="compact-field-row">
                <label className="compact-label" htmlFor="commodity-select">
                  {locale === "vi" ? "Mặt Hàng Mã CN" : "Covered CN Commodity"}
                </label>
                <span className="compact-val">
                  {calcResult.directPerTonne.toFixed(2)} tCO2e/t
                </span>
              </div>
              <select
                id="commodity-select"
                className="text-input"
                value={commodityId}
                onChange={(e) => handleSelectCommodity(e.target.value as CommodityId)}
              >
                {COMMODITY_CATALOG.map((item) => (
                  <option key={item.id} value={item.id}>
                    {localizeCommodityShort(item.id, locale)}
                  </option>
                ))}
              </select>
            </div>

            <div className="compact-field">
              <div className="compact-field-row">
                <span className="compact-label">
                  {locale === "vi" ? "Chế Độ MRV (IR 2026/1740)" : "MRV Regime (IR 2026/1740)"}
                </span>
                <span className="compact-val">{calcResult.defaultMarkupFactor.toFixed(2)}x</span>
              </div>
              <div className="segmented-control">
                <button
                  type="button"
                  className={`seg-btn ${dataReportingMode === "actual" ? "active-emerald" : ""}`}
                  onClick={() => setDataReportingMode("actual")}
                >
                  {locale === "vi" ? "Thực Tế (1.00x)" : "Actual (1.00x)"}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${dataReportingMode === "default" ? "active-terracotta" : ""}`}
                  onClick={() => setDataReportingMode("default")}
                >
                  {locale === "vi" ? "Mặc Định" : "Default"} (+
                  {reportingYear === 2026 ? "10" : reportingYear === 2027 ? "20" : "30"}%)
                </button>
              </div>
            </div>

            <div className="compact-field">
              <div className="compact-field-row">
                <label className="compact-label" htmlFor="year-slider">
                  {locale === "vi" ? "Năm Báo Cáo CBAM" : "Reporting Year"}
                </label>
                <span className="compact-val">
                  {reportingYear} ({(calcResult.cbamPhaseOutFactor * 100).toFixed(1)}% CBAM)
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

            <div className="compact-field">
              <div className="compact-field-row">
                <label className="compact-label" htmlFor="ets-slider">
                  {locale === "vi" ? "Giá EU ETS (EUR/t)" : "EU ETS Price (EUR/t)"}
                </label>
                <span className="compact-val">EUR {euEtsPriceEur.toFixed(2)}</span>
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
                    {q.quarterId.replace("_2026", "")} {q.priceEur.toFixed(2)}
                  </button>
                ))}
              </div>
              <input
                id="ets-slider"
                type="range"
                min={50}
                max={160}
                step={0.5}
                value={euEtsPriceEur}
                onChange={(e) => {
                  setEuEtsQuarter("CUSTOM");
                  setEuEtsPriceEur(Number(e.target.value));
                }}
              />
            </div>

            <div className="compact-field">
              <div className="compact-field-row">
                <label className="compact-label" htmlFor="ppa-slider">
                  {locale === "vi" ? "Điện Gió / Mặt Trời PPA" : "Renewable PPA Share"}
                </label>
                <span className="compact-val">
                  {renewablePpaPct}% · {locale === "vi" ? "Phế liệu" : "Scrap"} {secondaryScrapPct}%
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <input
                  id="ppa-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={renewablePpaPct}
                  aria-label="Renewable PPA Share Percent"
                  onChange={(e) => setRenewablePpaPct(Number(e.target.value))}
                />
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={secondaryScrapPct}
                  aria-label="Secondary Recycled Scrap Percent"
                  onChange={(e) => setSecondaryScrapPct(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="compact-field">
              <div className="compact-field-row">
                <label className="compact-label" htmlFor="speed-slider">
                  {locale === "vi" ? "Tốc Độ Tàu Biển (IMO CII)" : "Panamax Speed (IMO CII)"}
                </label>
                <span className="compact-val">
                  {vesselSpeedKnots.toFixed(1)} kn ({calcResult.bunkerCo2SavingsPctVs20Kn >= 0 ? "-" : "+"}
                  {Math.abs(calcResult.bunkerCo2SavingsPctVs20Kn).toFixed(1)}% CO2)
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
              <div className="segmented-control">
                <button
                  type="button"
                  className={`seg-btn ${maritimeRoute === "suez" ? "active-emerald" : ""}`}
                  onClick={() => setMaritimeRoute("suez")}
                >
                  {locale === "vi" ? "Kênh Suez (Gốc)" : "Suez (Base)"}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${maritimeRoute === "cape" ? "active-terracotta" : ""}`}
                  onClick={() => setMaritimeRoute("cape")}
                >
                  {locale === "vi" ? "Mũi Hảo Vọng (+34%)" : "Cape (+34% nm)"}
                </button>
              </div>
            </div>

            <div className="compact-field">
              <div className="compact-field-row">
                <label className="compact-label" htmlFor="tonnes-slider">
                  {locale === "vi" ? "Khối Lượng & Thuế Đ.9" : "Tonnes & Art. 9 Credit"}
                </label>
                <span className="compact-val">
                  {tonnes.toLocaleString("en-US")} t · EUR {foreignCarbonPriceEur}/t
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <input
                  id="tonnes-slider"
                  type="range"
                  min={1000}
                  max={100000}
                  step={1000}
                  value={tonnes}
                  onChange={(e) => setTonnes(Number(e.target.value))}
                />
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={2}
                  value={foreignCarbonPriceEur}
                  aria-label="Foreign Carbon Price Paid Abroad EUR"
                  onChange={(e) => setForeignCarbonPriceEur(Number(e.target.value))}
                />
              </div>
            </div>

            {!activeProfile.indirectCoveredByCbam && (
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={includeIndirectOverride}
                  onChange={(e) => setIncludeIndirectOverride(e.target.checked)}
                />
                <span>
                  {locale === "vi"
                    ? "Kiểm thử mở rộng Phụ lục II (tính Scope 2)"
                    : "Annex II Scope 2 Stress-Test Override"}
                </span>
              </label>
            )}
          </div>

          <div className="inspector-kpi-2x2">
            <div className={`mini-kpi ${calcResult.totalCbamTaxEur === 0 ? "emerald" : "terracotta"}`}>
              <span className="mini-kpi-lbl">
                {locale === "vi" ? "Thuế CBAM / Tấn" : "Border Tax / t"}
              </span>
              <span className="mini-kpi-val">EUR {calcResult.cbamTaxPerTonneEur.toFixed(2)}</span>
              <span className="mini-kpi-sub">
                CN {calcResult.cnCode} · {(calcResult.cbamPhaseOutFactor * 100).toFixed(1)}%
              </span>
            </div>

            <div className={`mini-kpi ${calcResult.totalCbamTaxEur === 0 ? "emerald" : "terracotta"}`}>
              <span className="mini-kpi-lbl">
                {locale === "vi" ? "Tổng Thuế Lô Hàng" : "Total CBAM Tax"}
              </span>
              <span className="mini-kpi-val">{fmtEurCompact(calcResult.totalCbamTaxEur)}</span>
              <span className="mini-kpi-sub">
                {calcResult.defaultValuePenaltyCostEur > 0
                  ? `${locale === "vi" ? "Phạt" : "Penalty"} +${fmtEurCompact(calcResult.defaultValuePenaltyCostEur)}`
                  : locale === "vi"
                    ? "Dữ liệu thẩm định"
                    : "Verified actuals"}
              </span>
            </div>

            <div className="mini-kpi">
              <span className="mini-kpi-lbl">
                {locale === "vi" ? "Chứng Chỉ Phải Nộp" : "Certs Owed"}
              </span>
              <span className="mini-kpi-val">
                {calcResult.certificatesOwed.toLocaleString("en-US", { maximumFractionDigits: 1 })}
              </span>
              <span className="mini-kpi-sub">
                {locale === "vi" ? "Miễn phí" : "Free"}:{" "}
                {calcResult.freeAllocationAdjustmentTotal.toLocaleString("en-US", {
                  maximumFractionDigits: 0
                })}
              </span>
            </div>

            <div className="mini-kpi teal">
              <span className="mini-kpi-lbl">
                {locale === "vi" ? "Tổng Phát Thải" : "Cradle-to-Border"}
              </span>
              <span className="mini-kpi-val">{calcResult.totalCradleToBorderPerTonne.toFixed(3)}</span>
              <span className="mini-kpi-sub">
                tCO2e/t · CII {calcResult.imoCiiRating}
              </span>
            </div>
          </div>
        </aside>
      </section>

      {/* Coupled Below-the-Fold Institutional Compliance Desk */}
      <main className="workspace-main">
        {/* Launcher Strip for Deferred workbench-deep Modules (keeps 3D canvas 100% mounted!) */}
        <section
          className="deep-launcher-bar"
          aria-label="Deep Compliance Studio Modules"
          style={isDeepOpen ? { display: "none" } : undefined}
        >
          <span className="compact-label">
            {locale === "vi"
              ? "TỔ HỢP KIỂM TOÁN CHUYÊN SÂU (DPP · SANKEY · ROI 2034 · VN-ETS · PCAF):"
              : "DEEP COMPLIANCE STUDIOS (DPP · SANKEY · 2034 ROI · VN-ETS · PCAF):"}
          </span>
          <div className="deep-launcher-buttons">
            <button
              type="button"
              className={`action-btn small ${isDeepOpen && activeDeepModule === "dpp_studio" ? "primary" : ""}`}
              onClick={() => openDeepModule("dpp_studio")}
            >
              {t.tab3}
            </button>
            <button
              type="button"
              className={`action-btn small ${isDeepOpen && activeDeepModule === "sankey_ledger" ? "primary" : ""}`}
              onClick={() => openDeepModule("sankey_ledger")}
            >
              {locale === "vi" ? "02 // SANKEY SCOPE 1-2-3" : "02 // SCOPE 1-2-3 SANKEY"}
            </button>
            <button
              type="button"
              className={`action-btn small ${isDeepOpen && activeDeepModule === "phaseout_roi" ? "primary" : ""}`}
              onClick={() => openDeepModule("phaseout_roi")}
            >
              {t.tab2}
            </button>
            <button
              type="button"
              className={`action-btn small ${isDeepOpen && activeDeepModule === "supplier_benchmark" ? "primary" : ""}`}
              onClick={() => openDeepModule("supplier_benchmark")}
            >
              {t.tab4}
            </button>
            <button
              type="button"
              className={`action-btn small ${isDeepOpen && activeDeepModule === "pcaf_scrap" ? "primary" : ""}`}
              onClick={() => openDeepModule("pcaf_scrap")}
            >
              {t.tab5}
            </button>
          </div>
        </section>

        {isDeepOpen && supplierBenchmark && supplyQuality && (
          <Suspense
            fallback={
              <div className="skeleton-sheet" style={{ minHeight: 360 }} role="status" aria-live="polite">
                <div className="skeleton-bar wide" />
                <div className="skeleton-bar mid" />
                <span className="skeleton-caption">{t.loadingPanelLabel}</span>
              </div>
            }
          >
            <WorkbenchDeep
              activeModule={activeDeepModule}
              onSelectModule={(mod) => startTransition(() => setActiveDeepModule(mod))}
              calcResult={calcResult}
              commodityId={commodityId}
              tonnes={tonnes}
              reportingYear={reportingYear}
              dataReportingMode={dataReportingMode}
              euEtsPriceEur={euEtsPriceEur}
              renewablePpaPct={renewablePpaPct}
              foreignCarbonPriceEur={foreignCarbonPriceEur}
              maritimeRoute={maritimeRoute}
              annualTonnes={annualTonnes}
              etsEscalationPct={etsEscalationPct}
              greenTargetPpaPct={greenTargetPpaPct}
              selectedForecastYear={selectedForecastYear}
              importerEori={importerEori}
              installationId={installationId}
              verifierAccreditationId={verifierAccreditationId}
              benchmarkFamily={benchmarkFamily}
              vietnamEtsPriceEur={vietnamEtsPriceEur}
              qualityFamily={qualityFamily}
              secondaryScrapPct={secondaryScrapPct}
              pcafMix={pcafMix}
              passport={passport}
              supplierBenchmark={supplierBenchmark}
              supplyQuality={supplyQuality}
              replayToken={replayToken}
              replayDigest={replayDigest}
              onMintReplayProof={handleMintReplayProof}
              onSelectCommodity={handleSelectCommodity}
              onChangeAnnualTonnes={setAnnualTonnes}
              onChangeEtsEscalation={setEtsEscalationPct}
              onChangeGreenTargetPpa={setGreenTargetPpaPct}
              onSelectForecastYear={setSelectedForecastYear}
              onChangeImporterEori={setImporterEori}
              onChangeInstallationId={setInstallationId}
              onChangeVerifierId={setVerifierAccreditationId}
              onChangeBenchmarkFamily={(family) =>
                startTransition(() => setBenchmarkFamily(family))
              }
              onChangeVietnamEtsPrice={setVietnamEtsPriceEur}
              onChangeReportingYear={setReportingYear}
              onChangeTonnes={setTonnes}
              onChangeQualityFamily={handleChangeQualityFamily}
              onChangeSecondaryScrapPct={setSecondaryScrapPct}
              onChangePcafMix={setPcafMix}
              onVerifyTier1AndBoost65Scrap={() => {
                startTransition(() => {
                  setPcafMix({ tier1: 100, tier2: 0, tier3: 0, tier4: 0, tier5: 0 });
                  setSecondaryScrapPct(65);
                });
              }}
              onLoadUnverifiedStressBaseline={() => {
                startTransition(() => {
                  setPcafMix({ tier1: 5, tier2: 5, tier3: 15, tier4: 45, tier5: 30 });
                  setSecondaryScrapPct(10);
                });
              }}
              t={t}
              locale={locale}
            />
          </Suspense>
        )}

        {/* Statutory Formula & Itemized Cradle-to-Rotterdam Settlement Ledger Table */}
        <section className="ledger-sheet">
          <div className="sheet-header">
            <div className="sheet-title-group">
              <span className="sheet-kicker">{t.tableKicker}</span>
              <h2 className="sheet-title">{t.tableTitle}</h2>
            </div>
            <span className="status-badge emerald">
              DPP MERKLE: {passport.merkleProvenance.merkleRoot.slice(0, 12).toUpperCase()}
            </span>
          </div>

          <div className="sheet-body" style={{ paddingBottom: 10 }}>
            <div className="formula-strip">
              <span>
                {t.formulaPrefix} Certs = max(0, (
                {calcResult.directEmissionsTotal.toLocaleString("en-US")} +{" "}
                {calcResult.applicableIndirectTotal.toLocaleString("en-US")}) ×{" "}
                {calcResult.defaultMarkupFactor.toFixed(2)} -{" "}
                {calcResult.freeAllocationAdjustmentTotal.toLocaleString("en-US")} -{" "}
                {calcResult.carbonPricePaidAbroadCreditTotal.toLocaleString("en-US")}) ={" "}
                <strong>{calcResult.certificatesOwed.toLocaleString("en-US")}</strong>
              </span>
              <span style={{ color: "#047857", fontWeight: 700 }}>
                {t.vs20knBaseline}{" "}
                {optimizationDelta.seaFreightCo2SavedTonnes >= 0 ? "-" : "+"}
                {Math.abs(optimizationDelta.seaFreightCo2SavedTonnes).toLocaleString("en-US")} t CO2
                ({optimizationDelta.seaFreightReductionPct >= 0 ? "-" : "+"}
                {Math.abs(optimizationDelta.seaFreightReductionPct).toFixed(1)}%)
              </span>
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
                    {locale === "vi"
                      ? `01 / Khai Thác Quặng & Nguyên Liệu (${activeProfile.oreOriginName})`
                      : `01 / Raw Ore & Feedstock Extraction (${activeProfile.oreOriginName})`}
                  </td>
                  <td className="mono">
                    {locale === "vi" ? "Scope 3 Thượng Nguồn" : "Scope 3 Upstream"}
                  </td>
                  <td className="num">{calcResult.upstreamOrePerTonne.toFixed(4)}</td>
                  <td className="num">
                    {(calcResult.upstreamOrePerTonne * calcResult.tonnes).toLocaleString("en-US", {
                      maximumFractionDigits: 1
                    })}
                  </td>
                  <td className="mono">
                    {locale === "vi" ? "Truy Xuất DPP" : "DPP Provenance"}
                  </td>
                </tr>
                <tr>
                  <td>
                    {locale === "vi"
                      ? `02 / Luyện Kim / Nung Clinker (${activeProfile.productionRoute})`
                      : `02 / Smelting / Calcination (${activeProfile.productionRoute})`}
                  </td>
                  <td className="mono">
                    {locale === "vi" ? "Scope 1 Trực Tiếp" : "Scope 1 Direct"}
                  </td>
                  <td className="num">{calcResult.directPerTonne.toFixed(4)}</td>
                  <td className="num">
                    {calcResult.directEmissionsTotal.toLocaleString("en-US", {
                      maximumFractionDigits: 1
                    })}
                  </td>
                  <td className="mono" style={{ color: "#c2410c", fontWeight: 700 }}>
                    {locale === "vi"
                      ? `Chịu Thuế (${calcResult.defaultMarkupFactor.toFixed(2)}x)`
                      : `Chargeable (${calcResult.defaultMarkupFactor.toFixed(2)}x)`}
                  </td>
                </tr>
                <tr>
                  <td>
                    {locale === "vi"
                      ? `03 / Điện Năng Nhà Máy (${renewablePpaPct}% PPA Tái Tạo)`
                      : `03 / Installation Power (${renewablePpaPct}% Renewable PPA)`}
                  </td>
                  <td className="mono">
                    {locale === "vi" ? "Scope 2 Gián Tiếp" : "Scope 2 Indirect"}
                  </td>
                  <td className="num">{calcResult.scope2ElectricityPerTonne.toFixed(4)}</td>
                  <td className="num">
                    {calcResult.scope2Total.toLocaleString("en-US", { maximumFractionDigits: 1 })}
                  </td>
                  <td className="mono">
                    {calcResult.indirectEmissionsApplicable
                      ? locale === "vi"
                        ? "Chịu Thuế (Phụ Lục II)"
                        : "Chargeable (Annex II)"
                      : locale === "vi"
                        ? "Ghi Nhận Trong DPP"
                        : "Tracked in DPP"}
                  </td>
                </tr>
                <tr>
                  <td>
                    {locale === "vi"
                      ? `04 / Vận Tải Biển (${calcResult.maritimeRoute.toUpperCase()}, ${calcResult.vesselSpeedKnots.toFixed(1)} kn, ${calcResult.transitDays.toFixed(1)} ngày)`
                      : `04 / Sea Freight (${calcResult.maritimeRoute.toUpperCase()}, ${calcResult.vesselSpeedKnots.toFixed(1)} kn, ${calcResult.transitDays.toFixed(1)} d)`}
                  </td>
                  <td className="mono">
                    {locale === "vi" ? "Scope 3 Hàng Hải" : "Scope 3 Freight"}
                  </td>
                  <td className="num">{calcResult.seaFreightPerTonne.toFixed(4)}</td>
                  <td className="num">
                    {(calcResult.seaFreightPerTonne * calcResult.tonnes).toLocaleString("en-US", {
                      maximumFractionDigits: 1
                    })}
                  </td>
                  <td className="mono">
                    {locale === "vi"
                      ? `Xếp Hạng IMO CII ${calcResult.imoCiiRating}`
                      : `IMO CII Rating ${calcResult.imoCiiRating}`}
                  </td>
                </tr>
                <tr>
                  <td>
                    {locale === "vi"
                      ? "05 / Thông Quan Cảng Rotterdam Maasvlakte II (EU)"
                      : "05 / EU Rotterdam Maasvlakte II Border Clearance"}
                  </td>
                  <td className="mono">
                    {locale === "vi" ? "Scope 3 Cảng EU" : "Scope 3 Port"}
                  </td>
                  <td className="num">{calcResult.portClearancePerTonne.toFixed(4)}</td>
                  <td className="num">
                    {(calcResult.portClearancePerTonne * calcResult.tonnes).toLocaleString("en-US", {
                      maximumFractionDigits: 1
                    })}
                  </td>
                  <td className="mono">
                    {locale === "vi" ? "Điện Bờ Xanh Cảng EU" : "Shore-Power Terminal"}
                  </td>
                </tr>
                <tr className="selected-row">
                  <td>
                    <strong>
                      {t.netSettlementRow} ({calcResult.euEtsQuarter})
                    </strong>
                  </td>
                  <td className="mono">
                    <strong>
                      {calcResult.certificatesOwed.toLocaleString("en-US")}{" "}
                      {locale === "vi" ? "chứng chỉ" : "certs"}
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
                        ? `+${fmtEurCompact(calcResult.defaultValuePenaltyCostEur)} ${locale === "vi" ? "Phạt" : "Penalty"}`
                        : t.verifiedOptimal}
                    </strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>{t.footerLeft}</span>
          <span>{t.footerRight}</span>
        </div>
      </footer>

      {showShortcuts && (
        <aside
          className="studio-shortcut-pill"
          role="dialog"
          aria-label={locale === "vi" ? "Phím tắt Studio" : "Studio Keyboard Shortcuts"}
        >
          <div className="shortcut-pill-head">
            <span className="mono shortcut-pill-title">
              {locale === "vi" ? "PHÍM TẮT STUDIO" : "STUDIO SHORTCUTS"}
            </span>
            <button
              type="button"
              className="action-btn small"
              onClick={() => setShowShortcuts(false)}
            >
              ESC
            </button>
          </div>
          <div className="shortcut-pill-grid mono">
            <span className="shortcut-item">
              <kbd>1-5</kbd> {locale === "vi" ? "Mở mô-đun sâu" : "Deep studios"}
            </span>
            <span className="shortcut-item">
              <kbd>Space</kbd> {locale === "vi" ? "Chạy / Dừng 3D" : "Play / Pause 3D"}
            </span>
            <span className="shortcut-item">
              <kbd>R</kbd> {locale === "vi" ? "Đặt lại camera" : "Reset camera"}
            </span>
            <span className="shortcut-item">
              <kbd>L</kbd> {locale === "vi" ? "Đổi EN / VI" : "Toggle EN / VI"}
            </span>
            <span className="shortcut-item">
              <kbd>?</kbd> {locale === "vi" ? "Bảng phím tắt" : "Toggle legend"}
            </span>
          </div>
        </aside>
      )}
    </div>
  );
};
