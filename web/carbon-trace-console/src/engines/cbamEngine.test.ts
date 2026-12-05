import { describe, expect, it } from "vitest";
import indexHtmlRaw from "../../index.html?raw";
import viteConfigRaw from "../../vite.config.ts?raw";
import appSourceRaw from "../App.tsx?raw";
import stageSourceRaw from "../components/NorthSeaDecarbStage3D.tsx?raw";
import workbenchDeepRaw from "../components/WorkbenchDeep.tsx?raw";
import shadersSourceRaw from "../graphics/northSeaShaders.ts?raw";
import pbrSourceRaw from "../graphics/northSeaPbrAndPmrem.ts?raw";
import nordicCssRaw from "../styles/nordic.css?raw";
import globeSourceRaw from "../components/SupplyChainGlobe3D.tsx?raw";
import sankeySourceRaw from "../components/ScopeSankeySvg.tsx?raw";
import phaseOutSourceRaw from "../components/PhaseOutChartSvg.tsx?raw";
import dppSourceRaw from "../components/DppStudioPanel.tsx?raw";
import benchmarkSourceRaw from "../components/SupplierBenchmarkPanel.tsx?raw";
import qualitySourceRaw from "../components/SupplyQualityPanel.tsx?raw";
import { sha256Hex } from "./sha256";
import {
  COMMODITY_CATALOG,
  EU_ETS_REFERENCE_PRICES,
  PHASE_OUT_SCHEDULE,
  SUPPLIER_ORIGIN_CATALOG,
  benchmarkSuppliers,
  buildCustomsBrokerCsv,
  buildCustomsBrokerJson,
  buildVerificationDossierJson,
  calculateCbam,
  evaluateSupplyQuality,
  forecastPhaseOut,
  getDefaultMarkupFactor,
  getSupplierOriginsForFamily,
  issueDigitalProductPassport,
  optimizeSupplyChain,
  resolveImoCiiRating,
  resolvePcafGrade
} from "./cbamEngine";
import { TRANSLATIONS } from "../i18n/translations";

describe("FIPS 180-4 SHA-256 Implementation", () => {
  it("matches NIST test vector for empty string", () => {
    expect(sha256Hex("")).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    );
  });

  it("matches NIST test vector for 'abc'", () => {
    expect(sha256Hex("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });

  it("matches NIST multi-block test vector", () => {
    expect(
      sha256Hex("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")
    ).toBe("248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1");
  });
});

describe("EU CBAM 2026 Definitive Period Regulation Engine", () => {
  it("exposes exact 2026 EU ETS quarterly reference prices", () => {
    const q1 = EU_ETS_REFERENCE_PRICES.find((p) => p.quarterId === "Q1_2026");
    const q2 = EU_ETS_REFERENCE_PRICES.find((p) => p.quarterId === "Q2_2026");
    const q3 = EU_ETS_REFERENCE_PRICES.find((p) => p.quarterId === "Q3_2026");
    expect(q1?.priceEur).toBe(75.36);
    expect(q2?.priceEur).toBe(75.28);
    expect(q3?.priceEur).toBe(82.32);
  });

  it("contains all 6 commodity routes across 4 covered CN codes", () => {
    expect(COMMODITY_CATALOG).toHaveLength(6);
    const cnCodes = new Set(COMMODITY_CATALOG.map((c) => c.cnCode));
    expect(cnCodes).toEqual(new Set(["7208", "7601", "2523", "2814"]));
  });

  it("applies IR (EU) 2026/1740 default markup escalation (+10% / +20% / +30%)", () => {
    expect(getDefaultMarkupFactor(2026, "actual")).toBe(1.0);
    expect(getDefaultMarkupFactor(2026, "default")).toBe(1.1);
    expect(getDefaultMarkupFactor(2027, "default")).toBe(1.2);
    expect(getDefaultMarkupFactor(2028, "default")).toBe(1.3);
    expect(getDefaultMarkupFactor(2034, "default")).toBe(1.3);
  });

  it("computes exact statutory 2026 Q1 CBAM liability for BF-BOF steel", () => {
    const res = calculateCbam({
      commodityId: "steel-bf-bof",
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsQuarter: "Q1_2026",
      euEtsPriceEur: 75.36,
      renewablePpaPct: 10,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 20,
      maritimeRoute: "suez"
    });

    expect(res.directEmissionsTotal).toBe(19800);
    expect(res.freeAllocationAdjustmentTotal).toBe(12948);
    expect(res.certificatesOwed).toBe(6852);
    expect(res.totalCbamTaxEur).toBe(516366.72);
    expect(res.cbamTaxPerTonneEur).toBe(51.64);
    expect(res.defaultValuePenaltyCostEur).toBe(0);
  });

  it("quantifies exact EUR penalty cost when defaulting to EU benchmark +10% in 2026", () => {
    const actual = calculateCbam({
      commodityId: "steel-bf-bof",
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsQuarter: "Q1_2026",
      euEtsPriceEur: 75.36,
      renewablePpaPct: 10,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 20,
      maritimeRoute: "suez"
    });

    const fallback = calculateCbam({
      commodityId: "steel-bf-bof",
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "default",
      euEtsQuarter: "Q1_2026",
      euEtsPriceEur: 75.36,
      renewablePpaPct: 10,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 20,
      maritimeRoute: "suez"
    });

    expect(fallback.defaultMarkupFactor).toBe(1.1);
    expect(fallback.defaultMarkupPenaltyPct).toBe(10);
    expect(fallback.totalCbamTaxEur).toBeGreaterThan(actual.totalCbamTaxEur);
    expect(fallback.defaultValuePenaltyCostEur).toBeCloseTo(
      fallback.totalCbamTaxEur - actual.totalCbamTaxEur,
      2
    );
  });

  it("reduces 2026 CBAM liability to zero for verified Green Hydrogen DRI-EAF steel", () => {
    const green = calculateCbam({
      commodityId: "steel-green-eaf",
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsQuarter: "Q3_2026",
      euEtsPriceEur: 82.32,
      renewablePpaPct: 85,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 14,
      maritimeRoute: "suez"
    });

    expect(green.certificatesOwed).toBe(0);
    expect(green.totalCbamTaxEur).toBe(0);
    expect(green.imoCiiRating).toBe("A");
  });

  it("deducts foreign carbon price paid abroad proportionally and floors at zero", () => {
    const base = {
      commodityId: "steel-bf-bof" as const,
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual" as const,
      euEtsQuarter: "CUSTOM" as const,
      euEtsPriceEur: 80,
      renewablePpaPct: 10,
      vesselSpeedKnots: 20,
      maritimeRoute: "suez" as const
    };

    const zeroForeign = calculateCbam({ ...base, foreignCarbonPriceEurPerTco2: 0 });
    const partialForeign = calculateCbam({ ...base, foreignCarbonPriceEurPerTco2: 20 });
    const fullForeign = calculateCbam({ ...base, foreignCarbonPriceEurPerTco2: 95 });

    expect(partialForeign.carbonPricePaidAbroadCreditTotal).toBeCloseTo(
      zeroForeign.certificatesOwed * 0.25,
      2
    );
    expect(partialForeign.totalCbamTaxEur).toBeCloseTo(zeroForeign.totalCbamTaxEur * 0.75, 2);
    expect(fullForeign.certificatesOwed).toBe(0);
    expect(fullForeign.totalCbamTaxEur).toBe(0);
  });

  it("includes Scope 2 indirect emissions in CBAM certificates for Cement and Ammonia", () => {
    const cementZeroPpa = calculateCbam({
      commodityId: "cement-clinker",
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsQuarter: "Q1_2026",
      euEtsPriceEur: 75.36,
      renewablePpaPct: 0,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 18,
      maritimeRoute: "suez"
    });

    const cementFullPpa = calculateCbam({
      commodityId: "cement-clinker",
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsQuarter: "Q1_2026",
      euEtsPriceEur: 75.36,
      renewablePpaPct: 100,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 18,
      maritimeRoute: "suez"
    });

    expect(cementZeroPpa.indirectEmissionsApplicable).toBe(true);
    expect(cementZeroPpa.applicableIndirectTotal).toBeGreaterThan(0);
    expect(cementFullPpa.applicableIndirectTotal).toBe(0);
    expect(cementFullPpa.totalCbamTaxEur).toBeLessThan(cementZeroPpa.totalCbamTaxEur);
  });

  it("exposes massive Scope 2 abatement between Coal and Hydro Aluminium", () => {
    const coal = calculateCbam({
      commodityId: "aluminium-coal",
      tonnes: 1000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsQuarter: "Q1_2026",
      euEtsPriceEur: 75.36,
      renewablePpaPct: 5,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 18,
      maritimeRoute: "suez"
    });

    const hydro = calculateCbam({
      commodityId: "aluminium-hydro",
      tonnes: 1000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsQuarter: "Q1_2026",
      euEtsPriceEur: 75.36,
      renewablePpaPct: 92,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 18,
      maritimeRoute: "suez"
    });

    expect(coal.indirectEmissionsApplicable).toBe(false);
    expect(coal.scope2ElectricityPerTonne).toBeGreaterThan(10);
    expect(hydro.scope2ElectricityPerTonne).toBeLessThan(0.25);
    expect(hydro.totalCradleToBorderTotal).toBeLessThan(coal.totalCradleToBorderTotal * 0.25);
  });

  it("supports Annex II indirect expansion stress-test override on Steel", () => {
    const standard = calculateCbam({
      commodityId: "steel-bf-bof",
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsQuarter: "Q1_2026",
      euEtsPriceEur: 75.36,
      renewablePpaPct: 0,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 20,
      maritimeRoute: "suez",
      includeIndirectOverride: false
    });

    const expanded = calculateCbam({
      commodityId: "steel-bf-bof",
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsQuarter: "Q1_2026",
      euEtsPriceEur: 75.36,
      renewablePpaPct: 0,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 20,
      maritimeRoute: "suez",
      includeIndirectOverride: true
    });

    expect(standard.applicableIndirectTotal).toBe(0);
    expect(expanded.applicableIndirectTotal).toBeGreaterThan(2500);
    expect(expanded.totalCbamTaxEur).toBeGreaterThan(standard.totalCbamTaxEur);
  });
});

describe("IMO CII Maritime Slow-Steaming & Supply-Chain Optimization", () => {
  it("cuts sea freight bunker CO2 by ~48% when slow-steaming from 20kn to 14kn", () => {
    const result = optimizeSupplyChain({
      commodityId: "steel-bf-bof",
      tonnes: 10000,
      reportingYear: 2026,
      euEtsPriceEur: 75.36,
      currentSpeedKnots: 20,
      targetSpeedKnots: 14,
      currentRenewablePpaPct: 10,
      targetRenewablePpaPct: 10,
      maritimeRoute: "suez",
      foreignCarbonPriceEurPerTco2: 0
    });

    expect(result.seaFreightReductionPct).toBeGreaterThanOrEqual(47.5);
    expect(result.seaFreightReductionPct).toBeLessThanOrEqual(48.5);
    expect(result.imoCiiBaselineRating).toBe("D");
    expect(result.imoCiiOptimizedRating).toBe("A");
    expect(result.transitDaysDelta).toBeGreaterThan(8);
  });

  it("maps voyage fuel factors monotonically across IMO CII ratings A through E", () => {
    expect(resolveImoCiiRating(0.52)).toBe("A");
    expect(resolveImoCiiRating(0.72)).toBe("B");
    expect(resolveImoCiiRating(0.9)).toBe("C");
    expect(resolveImoCiiRating(1.0)).toBe("D");
    expect(resolveImoCiiRating(1.25)).toBe("E");
  });

  it("applies +34% nautical mileage penalty for Cape of Good Hope rerouting", () => {
    const base = {
      commodityId: "steel-bf-bof" as const,
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual" as const,
      euEtsQuarter: "Q1_2026" as const,
      euEtsPriceEur: 75.36,
      renewablePpaPct: 10,
      foreignCarbonPriceEurPerTco2: 0,
      vesselSpeedKnots: 18
    };

    const suez = calculateCbam({ ...base, maritimeRoute: "suez" });
    const cape = calculateCbam({ ...base, maritimeRoute: "cape" });

    expect(cape.effectiveSeaDistanceNm / suez.effectiveSeaDistanceNm).toBeCloseTo(1.34, 3);
    expect(cape.seaFreightPerTonne).toBeGreaterThan(suez.seaFreightPerTonne * 1.33);
  });

  it("combines Renewable PPA and slow-steaming to cut Cement CBAM tax and total footprint", () => {
    const opt = optimizeSupplyChain({
      commodityId: "cement-clinker",
      tonnes: 20000,
      reportingYear: 2026,
      euEtsPriceEur: 82.32,
      currentSpeedKnots: 20,
      targetSpeedKnots: 14,
      currentRenewablePpaPct: 10,
      targetRenewablePpaPct: 90,
      maritimeRoute: "suez",
      foreignCarbonPriceEurPerTco2: 0
    });

    expect(opt.scope2Co2SavedTonnes).toBeGreaterThan(1300);
    expect(opt.cbamTaxSavedEur).toBeGreaterThan(100000);
    expect(opt.totalCradleToBorderSavedTonnes).toBeGreaterThan(2000);
  });
});

describe("2026-2034 Free-Allocation Phase-Out & CapEx ROI", () => {
  it("ramps CBAM factor strictly monotonically from 2.5% in 2026 to 100% in 2034", () => {
    expect(PHASE_OUT_SCHEDULE).toHaveLength(9);
    expect(PHASE_OUT_SCHEDULE[0].cbamFactor).toBe(0.025);
    expect(PHASE_OUT_SCHEDULE[4].cbamFactor).toBe(0.485);
    expect(PHASE_OUT_SCHEDULE[8].cbamFactor).toBe(1.0);

    for (let i = 1; i < PHASE_OUT_SCHEDULE.length; i++) {
      expect(PHASE_OUT_SCHEDULE[i].cbamFactor).toBeGreaterThan(
        PHASE_OUT_SCHEDULE[i - 1].cbamFactor
      );
      expect(PHASE_OUT_SCHEDULE[i].freeAllocationRetention).toBeLessThan(
        PHASE_OUT_SCHEDULE[i - 1].freeAllocationRetention
      );
    }
  });

  it("projects escalating BAU tax and positive Green EAF CapEx payback before 2034", () => {
    const forecast = forecastPhaseOut({
      commodityId: "steel-bf-bof",
      annualTonnes: 50000,
      baseEuEtsPriceEur: 82.32,
      etsAnnualEscalationPct: 6.0,
      renewablePpaPct: 10,
      greenRenewablePpaPct: 85,
      foreignCarbonPriceEurPerTco2: 0
    });

    expect(forecast.years).toHaveLength(9);
    expect(forecast.greenComparisonCommodityId).toBe("steel-green-eaf");
    expect(forecast.paybackYearVsVerified).not.toBeNull();
    expect(forecast.paybackYearVsDefault).not.toBeNull();
    expect(forecast.paybackYearVsDefault!).toBeLessThanOrEqual(forecast.paybackYearVsVerified!);
    expect(forecast.nineYearRoiPctVsVerified).toBeGreaterThan(100);
    expect(forecast.totalBauDefaultTaxEur).toBeGreaterThan(forecast.totalBauVerifiedTaxEur);
    expect(forecast.totalBauVerifiedTaxEur).toBeGreaterThan(forecast.totalGreenRouteTaxEur);
  });

  it("supports CCUS Clinker and Green Ammonia decarbonization benchmarks in forecast", () => {
    const cement = forecastPhaseOut({
      commodityId: "cement-clinker",
      annualTonnes: 40000,
      baseEuEtsPriceEur: 75.36,
      etsAnnualEscalationPct: 5,
      renewablePpaPct: 15,
      greenRenewablePpaPct: 90,
      foreignCarbonPriceEurPerTco2: 0
    });
    const ammonia = forecastPhaseOut({
      commodityId: "ammonia-fertilizer",
      annualTonnes: 30000,
      baseEuEtsPriceEur: 75.36,
      etsAnnualEscalationPct: 5,
      renewablePpaPct: 20,
      greenRenewablePpaPct: 90,
      foreignCarbonPriceEurPerTco2: 0
    });

    expect(cement.greenComparisonName).toContain("CCUS");
    expect(ammonia.greenComparisonName).toContain("Green Electrolytic");
    expect(cement.totalNineYearSavingsVsVerifiedEur).toBeGreaterThan(5_000_000);
    expect(ammonia.totalNineYearSavingsVsVerifiedEur).toBeGreaterThan(20_000_000);
  });
});

describe("EU Digital Product Passport (JSON-LD) & Cryptographic Provenance", () => {
  const canonicalCalc = {
    commodityId: "steel-bf-bof" as const,
    tonnes: 10000,
    reportingYear: 2026,
    dataReportingMode: "actual" as const,
    euEtsQuarter: "Q1_2026" as const,
    euEtsPriceEur: 75.36,
    renewablePpaPct: 10,
    foreignCarbonPriceEurPerTco2: 0,
    vesselSpeedKnots: 20,
    maritimeRoute: "suez" as const
  };

  it("issues deterministic W3C Verifiable JSON-LD passport with verified SHA-256 Merkle root", () => {
    const dpp1 = issueDigitalProductPassport({
      calculation: canonicalCalc,
      importerEori: "NL821495023B01",
      installationId: "INST-VN-HT-0042",
      verifierAccreditationId: "EU-CBAM-VER-2026-DE-091"
    });
    const dpp2 = issueDigitalProductPassport({
      calculation: canonicalCalc,
      importerEori: "NL821495023B01",
      installationId: "INST-VN-HT-0042",
      verifierAccreditationId: "EU-CBAM-VER-2026-DE-091"
    });

    expect(dpp1["@context"]).toHaveLength(2);
    expect(dpp1.id).toBe(dpp2.id);
    expect(dpp1.merkleProvenance.merkleRoot).toBe(dpp2.merkleProvenance.merkleRoot);
    expect(dpp1.merkleProvenance.merkleRoot).toHaveLength(64);
    expect(dpp1.merkleProvenance.leaves).toHaveLength(4);

    // Independently verify binary Merkle tree
    const [l0, l1, l2, l3] = dpp1.merkleProvenance.leaves;
    const left = sha256Hex(`${sha256Hex(l0.canonicalPayload)}:${sha256Hex(l1.canonicalPayload)}`);
    const right = sha256Hex(`${sha256Hex(l2.canonicalPayload)}:${sha256Hex(l3.canonicalPayload)}`);
    const root = sha256Hex(`${left}:${right}`);
    expect(dpp1.merkleProvenance.branchLeft).toBe(left);
    expect(dpp1.merkleProvenance.branchRight).toBe(right);
    expect(dpp1.merkleProvenance.merkleRoot).toBe(root);
    // Exact bit-for-bit parity with .NET 10 DigitalProductPassportEngine
    expect(dpp1.merkleProvenance.merkleRoot).toBe(
      "3cfd4575a480af263965324ee5552ab46f3b9fc82b26489a539696b3ac4d256c"
    );
    expect(dpp1.id).toBe("urn:eu:cbam:dpp:2026:7208:3CFD4575A480");
  });

  it("alters Merkle root whenever shipment parameters change", () => {
    const dppBase = issueDigitalProductPassport({
      calculation: canonicalCalc,
      importerEori: "NL821495023B01",
      installationId: "INST-VN-HT-0042",
      verifierAccreditationId: "EU-CBAM-VER-2026-DE-091"
    });
    const dppSlow = issueDigitalProductPassport({
      calculation: { ...canonicalCalc, vesselSpeedKnots: 14 },
      importerEori: "NL821495023B01",
      installationId: "INST-VN-HT-0042",
      verifierAccreditationId: "EU-CBAM-VER-2026-DE-091"
    });
    const dppDefault = issueDigitalProductPassport({
      calculation: { ...canonicalCalc, dataReportingMode: "default" },
      importerEori: "NL821495023B01",
      installationId: "INST-VN-HT-0042",
      verifierAccreditationId: "EU-CBAM-VER-2026-DE-091"
    });

    expect(dppBase.merkleProvenance.merkleRoot).not.toBe(dppSlow.merkleProvenance.merkleRoot);
    expect(dppBase.merkleProvenance.merkleRoot).not.toBe(dppDefault.merkleProvenance.merkleRoot);
  });

  it("constructs a deterministic 25x25 QR matrix with valid finder patterns", () => {
    const dpp = issueDigitalProductPassport({
      calculation: canonicalCalc,
      importerEori: "NL821495023B01",
      installationId: "INST-VN-HT-0042",
      verifierAccreditationId: "EU-CBAM-VER-2026-DE-091"
    });

    expect(dpp.qrMatrix.size).toBe(25);
    expect(dpp.qrMatrix.rows).toHaveLength(25);
    for (const row of dpp.qrMatrix.rows) {
      expect(row).toHaveLength(25);
    }
    expect(dpp.qrMatrix.rows[0].startsWith("11111110")).toBe(true);
    expect(dpp.qrMatrix.rows[1].startsWith("10000010")).toBe(true);
    expect(dpp.qrMatrix.rows[2].startsWith("10111010")).toBe(true);
    expect(dpp.qrMatrix.rows[0].endsWith("01111111")).toBe(true);
    expect(dpp.qrMatrix.rows[24].startsWith("11111110")).toBe(true);
  });

  it("embeds passport URN, CN code, and SHA-256 Merkle seal in CBAM XML report", () => {
    const dpp = issueDigitalProductPassport({
      calculation: canonicalCalc,
      importerEori: "NL821495023B01",
      installationId: "INST-VN-HT-0042",
      verifierAccreditationId: "EU-CBAM-VER-2026-DE-091"
    });

    expect(dpp.cbamQuarterlyXmlPreview).toContain("CBAMDefinitiveDeclaration");
    expect(dpp.cbamQuarterlyXmlPreview).toContain("<CNCode>7208</CNCode>");
    expect(dpp.cbamQuarterlyXmlPreview).toContain(dpp.id);
    expect(dpp.cbamQuarterlyXmlPreview).toContain(dpp.merkleProvenance.merkleRoot);
  });

  it("rejects out-of-range domain inputs cleanly", () => {
    expect(() =>
      calculateCbam({ ...canonicalCalc, tonnes: 0 })
    ).toThrow(/tonnes/i);
    expect(() =>
      calculateCbam({ ...canonicalCalc, reportingYear: 2025 })
    ).toThrow(/reportingYear/i);
    expect(() =>
      calculateCbam({ ...canonicalCalc, euEtsPriceEur: 25 })
    ).toThrow(/euEtsPriceEur/i);
    expect(() =>
      calculateCbam({ ...canonicalCalc, vesselSpeedKnots: 30 })
    ).toThrow(/vesselSpeedKnots/i);
  });
});

describe("Multi-Origin Supplier Benchmark & Vietnam Pilot Domestic ETS Offset (v2.0)", () => {
  const canonicalBenchReq = {
    commodityFamily: "steel" as const,
    tonnes: 10000,
    reportingYear: 2026,
    dataReportingMode: "actual" as const,
    euEtsPriceEur: 75.36,
    vietnamEtsPriceEurPerTco2: 18.0,
    maritimeRoute: "suez" as const,
    vesselSpeedKnots: 18.0
  };

  it("exposes 10 supplier origin profiles across steel (CN 7208) and aluminium (CN 7601)", () => {
    expect(SUPPLIER_ORIGIN_CATALOG).toHaveLength(10);
    expect(getSupplierOriginsForFamily("steel")).toHaveLength(5);
    expect(getSupplierOriginsForFamily("aluminium")).toHaveLength(5);
  });

  it("evaluates all 5 export origins with deterministic landed-cost ranks 1..5", () => {
    const res = benchmarkSuppliers(canonicalBenchReq);
    expect(res.cnCode).toBe("7208");
    expect(res.origins.map((o) => o.originId)).toEqual([
      "vietnam",
      "india-bf-bof",
      "turkey-eaf",
      "china-coal",
      "norway-hydro"
    ]);
    expect([...res.origins.map((o) => o.landedCostRank)].sort()).toEqual([1, 2, 3, 4, 5]);
    const rank1 = res.origins.find((o) => o.landedCostRank === 1)!;
    expect(res.lowestLandedCostOriginId).toBe(rank1.originId);
  });

  it("transfers EUR 1-for-1 from EU CBAM border tariff to Vietnam ETS (€8 -> €45/t) with zero Rotterdam landed-cost increase", () => {
    const vn0 = benchmarkSuppliers({ ...canonicalBenchReq, vietnamEtsPriceEurPerTco2: 0 });
    const vn8 = benchmarkSuppliers({ ...canonicalBenchReq, vietnamEtsPriceEurPerTco2: 8 });
    const vn45 = benchmarkSuppliers({ ...canonicalBenchReq, vietnamEtsPriceEurPerTco2: 45 });

    expect(vn0.vietnamGrossCbamLiabilityEur).toBe(471150.72);
    expect(vn0.vietnamDomesticRevenueRetainedEur).toBe(0);
    expect(vn0.vietnamNetEuCbamTariffEur).toBe(471150.72);

    expect(vn8.vietnamDomesticRevenueRetainedEur).toBe(50016);
    expect(vn8.vietnamArt9CreditEur).toBe(50016);
    expect(vn8.vietnamNetEuCbamTariffEur).toBe(421134.72);
    expect(vn8.vietnamCreditCappedAtGrossCbam).toBe(false);

    expect(vn45.vietnamDomesticRevenueRetainedEur).toBe(281340);
    expect(vn45.vietnamArt9CreditEur).toBe(281340);
    expect(vn45.vietnamNetEuCbamTariffEur).toBe(189810.72);
    expect(vn45.vietnamRetentionShareOfGrossPct).toBeCloseTo(59.71, 2);

    const landed0 = vn0.origins.find((o) => o.isVietnamOrigin)!.totalLandedCostPerTonneEur;
    const landed8 = vn8.origins.find((o) => o.isVietnamOrigin)!.totalLandedCostPerTonneEur;
    const landed45 = vn45.origins.find((o) => o.isVietnamOrigin)!.totalLandedCostPerTonneEur;
    expect(landed8).toBe(landed0);
    expect(landed45).toBe(landed0);
  });

  it("caps Article 9 foreign carbon price deduction at gross CBAM liability when VN-ETS exceeds EU ETS", () => {
    const capped = benchmarkSuppliers({
      ...canonicalBenchReq,
      vietnamEtsPriceEurPerTco2: 95
    });
    const vn = capped.origins.find((o) => o.isVietnamOrigin)!;

    expect(capped.vietnamCreditCappedAtGrossCbam).toBe(true);
    expect(vn.isCreditCappedAtGrossCbam).toBe(true);
    expect(vn.art9CarbonCreditEur).toBe(vn.grossCbamLiabilityEur);
    expect(vn.art9CarbonCreditEur).toBeLessThanOrEqual(vn.grossCbamLiabilityEur);
    expect(vn.netEuCbamTariffEur).toBe(0);
    expect(vn.netCertificatesOwed).toBe(0);
    expect(vn.domesticRetentionShareOfGrossPct).toBe(100);
  });

  it("grants EEA-linked Norway Hydro zero net EU CBAM border tariff across 2026-2034", () => {
    for (const year of [2026, 2030, 2034]) {
      const steel = benchmarkSuppliers({ ...canonicalBenchReq, reportingYear: year });
      const alu = benchmarkSuppliers({
        ...canonicalBenchReq,
        commodityFamily: "aluminium",
        reportingYear: year
      });
      const noSteel = steel.origins.find((o) => o.originId === "norway-hydro")!;
      const noAlu = alu.origins.find((o) => o.originId === "norway-hydro")!;
      expect(noSteel.isEeaLinkedEts).toBe(true);
      expect(noSteel.netEuCbamTariffEur).toBe(0);
      expect(noAlu.netEuCbamTariffEur).toBe(0);
    }
  });

  it("quantifies Vietnam net CBAM savings vs India BF-BOF and China Coal under pilot VN-ETS", () => {
    const res = benchmarkSuppliers({
      ...canonicalBenchReq,
      vietnamEtsPriceEurPerTco2: 25
    });
    expect(res.vietnamNetCbamSavingsVsIndiaEur).toBeGreaterThan(400_000);
    expect(res.vietnamNetCbamSavingsVsChinaEur).toBeGreaterThan(200_000);
  });

  it("evaluates Aluminium (CN 7601) 5-origin arbitrage and Vietnam ETS retention", () => {
    const res = benchmarkSuppliers({
      ...canonicalBenchReq,
      commodityFamily: "aluminium",
      euEtsPriceEur: 82.32,
      vietnamEtsPriceEurPerTco2: 30
    });
    expect(res.cnCode).toBe("7601");
    expect(res.origins).toHaveLength(5);
    expect(res.vietnamGrossCbamLiabilityEur).toBeGreaterThan(0);
    expect(res.vietnamDomesticRevenueRetainedEur).toBeGreaterThan(50_000);
    expect(res.vietnamNetEuCbamTariffEur).toBeLessThan(res.vietnamGrossCbamLiabilityEur);
  });

  it("applies Cape of Good Hope distance and freight surcharges only to Suez-dependent Asian corridors", () => {
    const suez = benchmarkSuppliers({ ...canonicalBenchReq, maritimeRoute: "suez" });
    const cape = benchmarkSuppliers({ ...canonicalBenchReq, maritimeRoute: "cape" });

    const vnSuez = suez.origins.find((o) => o.originId === "vietnam")!;
    const vnCape = cape.origins.find((o) => o.originId === "vietnam")!;
    const trSuez = suez.origins.find((o) => o.originId === "turkey-eaf")!;
    const trCape = cape.origins.find((o) => o.originId === "turkey-eaf")!;
    const noSuez = suez.origins.find((o) => o.originId === "norway-hydro")!;
    const noCape = cape.origins.find((o) => o.originId === "norway-hydro")!;

    expect(vnCape.effectiveSeaDistanceNm).toBeGreaterThan(vnSuez.effectiveSeaDistanceNm * 1.33);
    expect(vnCape.seaFreightCostPerTonneEur).toBeGreaterThan(vnSuez.seaFreightCostPerTonneEur * 1.27);
    expect(trCape.effectiveSeaDistanceNm).toBe(trSuez.effectiveSeaDistanceNm);
    expect(trCape.seaFreightCostPerTonneEur).toBe(trSuez.seaFreightCostPerTonneEur);
    expect(noCape.effectiveSeaDistanceNm).toBe(noSuez.effectiveSeaDistanceNm);
  });

  it("escalates 5-origin gross CBAM under IR (EU) 2026/1740 default penalty regime (+10%/+20%/+30%)", () => {
    const d2026 = benchmarkSuppliers({
      ...canonicalBenchReq,
      reportingYear: 2026,
      dataReportingMode: "default"
    });
    const d2027 = benchmarkSuppliers({
      ...canonicalBenchReq,
      reportingYear: 2027,
      dataReportingMode: "default"
    });
    const d2028 = benchmarkSuppliers({
      ...canonicalBenchReq,
      reportingYear: 2028,
      dataReportingMode: "default"
    });

    expect(d2026.defaultMarkupFactor).toBe(1.1);
    expect(d2027.defaultMarkupFactor).toBe(1.2);
    expect(d2028.defaultMarkupFactor).toBe(1.3);
    expect(d2028.vietnamGrossCbamLiabilityEur).toBeGreaterThan(d2027.vietnamGrossCbamLiabilityEur);
    expect(d2027.vietnamGrossCbamLiabilityEur).toBeGreaterThan(d2026.vietnamGrossCbamLiabilityEur);
  });

  it("amplifies Vietnam domestic ETS revenue retention across 2026 -> 2030 -> 2034 free-allocation cliff", () => {
    const y2026 = benchmarkSuppliers({
      ...canonicalBenchReq,
      reportingYear: 2026,
      vietnamEtsPriceEurPerTco2: 45
    });
    const y2030 = benchmarkSuppliers({
      ...canonicalBenchReq,
      reportingYear: 2030,
      vietnamEtsPriceEurPerTco2: 45
    });
    const y2034 = benchmarkSuppliers({
      ...canonicalBenchReq,
      reportingYear: 2034,
      vietnamEtsPriceEurPerTco2: 45
    });

    expect(y2030.vietnamDomesticRevenueRetainedEur).toBeGreaterThan(
      y2026.vietnamDomesticRevenueRetainedEur * 1.9
    );
    expect(y2034.vietnamDomesticRevenueRetainedEur).toBeGreaterThan(
      y2030.vietnamDomesticRevenueRetainedEur * 1.5
    );
  });

  it("produces deterministic 64-char SHA-256 benchmarkAuditDigest sensitive to any parameter shift", () => {
    const run1 = benchmarkSuppliers(canonicalBenchReq);
    const run2 = benchmarkSuppliers(canonicalBenchReq);
    const run45 = benchmarkSuppliers({ ...canonicalBenchReq, vietnamEtsPriceEurPerTco2: 45 });

    expect(run1.benchmarkAuditDigest).toHaveLength(64);
    expect(run1.benchmarkAuditDigest).toBe(run2.benchmarkAuditDigest);
    expect(run1.benchmarkAuditDigest).not.toBe(run45.benchmarkAuditDigest);
    // Exact bit-for-bit cross-runtime SHA-256 parity with .NET 10 SupplierBenchmarkEngine
    expect(run1.benchmarkAuditDigest).toBe(
      "c16ecd3c8109861930e27cf5cf342d4b3e00f38be176aedce6c0a4d160aa5ec7"
    );
  });

  it("rejects invalid supplier benchmark domain parameters cleanly", () => {
    expect(() =>
      benchmarkSuppliers({ ...canonicalBenchReq, tonnes: 0 })
    ).toThrow(/tonnes/i);
    expect(() =>
      benchmarkSuppliers({ ...canonicalBenchReq, reportingYear: 2025 })
    ).toThrow(/reportingYear/i);
    expect(() =>
      benchmarkSuppliers({ ...canonicalBenchReq, vietnamEtsPriceEurPerTco2: -1 })
    ).toThrow(/vietnamEtsPriceEurPerTco2/i);
    expect(() =>
      benchmarkSuppliers({ ...canonicalBenchReq, euEtsPriceEur: 20 })
    ).toThrow(/euEtsPriceEur/i);
  });

  it("exports UTF-8 BOM RFC 4180 Customs Broker CSV with all 5 origins, EORI, and SHA-256 digest", () => {
    const res = benchmarkSuppliers(canonicalBenchReq);
    const csv = buildCustomsBrokerCsv(res, "NL821495023B01");

    expect(csv.startsWith("\uFEFF")).toBe(true);
    const lines = csv.slice(1).split("\n");
    expect(lines).toHaveLength(6); // header + 5 origins
    expect(lines[0]).toContain("OriginId,OriginName");
    expect(lines[1]).toContain("vietnam");
    expect(lines[1]).toContain("NL821495023B01");
    expect(lines[1]).toContain(res.benchmarkAuditDigest);
  });

  it("exports structured Customs Broker JSON declaration with Vietnam fiscal retention summary", () => {
    const res = benchmarkSuppliers({ ...canonicalBenchReq, vietnamEtsPriceEurPerTco2: 45 });
    const raw = buildCustomsBrokerJson(res, "NL821495023B01", "EU-CBAM-VER-2026-DE-091");
    const parsed = JSON.parse(raw);

    expect(parsed.schema).toBe("urn:eu:cbam:customs-broker-declaration:2026:v2");
    expect(parsed.importerEori).toBe("NL821495023B01");
    expect(parsed.originComparisons).toHaveLength(5);
    expect(parsed.vietnamFiscalRetentionSummary.domesticRevenueRetainedInVietnamEur).toBe(281340);
    expect(parsed.cryptographicAudit.benchmarkAuditDigest).toBe(res.benchmarkAuditDigest);
  });
});

describe("Bilingual EN / VI Translation Completeness & Zero-Emoji Discipline", () => {
  it("maintains 100% key parity between EN and VI bundles with non-empty strings", () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    const viKeys = Object.keys(TRANSLATIONS.vi).sort();
    expect(viKeys).toEqual(enKeys);
    for (const key of enKeys) {
      const enVal = TRANSLATIONS.en[key as keyof typeof TRANSLATIONS.en];
      const viVal = TRANSLATIONS.vi[key as keyof typeof TRANSLATIONS.vi];
      expect(enVal.trim().length).toBeGreaterThan(0);
      expect(viVal.trim().length).toBeGreaterThan(0);
    }
  });

  it("enforces zero emoji glyphs across EN and VI translation bundles", () => {
    const emojiPattern = /\p{Extended_Pictographic}/u;
    for (const bundle of [TRANSLATIONS.en, TRANSLATIONS.vi]) {
      for (const value of Object.values(bundle)) {
        expect(emojiPattern.test(value)).toBe(false);
      }
    }
  });
});

describe("PCAF Data-Quality Tiering (Score 1-5) & Secondary Recycled Scrap Quota Engine (v3.0)", () => {
  const canonicalQualityReq = {
    commodityFamily: "steel" as const,
    tonnes: 10000,
    reportingYear: 2026,
    euEtsPriceEur: 75.36,
    foreignCarbonPriceEurPerTco2: 0,
    secondaryScrapPct: 15,
    pcafTier1Pct: 15,
    pcafTier2Pct: 20,
    pcafTier3Pct: 25,
    pcafTier4Pct: 25,
    pcafTier5Pct: 15
  };

  it("evaluates PCAF tiers 1-5 with strictly monotonic intensity and punitive default surcharges", () => {
    const res = evaluateSupplyQuality({
      ...canonicalQualityReq,
      pcafTier1Pct: 20,
      pcafTier2Pct: 20,
      pcafTier3Pct: 20,
      pcafTier4Pct: 20,
      pcafTier5Pct: 20
    });

    expect(res.tiers).toHaveLength(5);
    expect(res.weightedPcafScore).toBe(3.0);
    expect(res.pcafQualityGrade).toBe("C");
    expect(res.unverifiedDefaultExposurePct).toBe(50);

    for (let i = 1; i < res.tiers.length; i++) {
      expect(res.tiers[i].effectiveIntensityPerTonne).toBeGreaterThan(
        res.tiers[i - 1].effectiveIntensityPerTonne
      );
      expect(res.tiers[i].tierCbamTaxEur).toBeGreaterThan(res.tiers[i - 1].tierCbamTaxEur);
      expect(res.tiers[i].tierPunitiveSurchargeEur).toBeGreaterThan(
        res.tiers[i - 1].tierPunitiveSurchargeEur
      );
    }
    expect(res.tiers[0].tierPunitiveSurchargeEur).toBe(0);
  });

  it("escalates IR (EU) 2026/1740 punitive default surcharge across 2026 (+10%) -> 2027 (+20%) -> 2028 (+30%)", () => {
    const y2026 = evaluateSupplyQuality({
      ...canonicalQualityReq,
      reportingYear: 2026,
      pcafTier1Pct: 0,
      pcafTier2Pct: 0,
      pcafTier3Pct: 0,
      pcafTier4Pct: 100,
      pcafTier5Pct: 0
    });
    const y2027 = evaluateSupplyQuality({
      ...canonicalQualityReq,
      reportingYear: 2027,
      pcafTier1Pct: 0,
      pcafTier2Pct: 0,
      pcafTier3Pct: 0,
      pcafTier4Pct: 100,
      pcafTier5Pct: 0
    });
    const y2028 = evaluateSupplyQuality({
      ...canonicalQualityReq,
      reportingYear: 2028,
      pcafTier1Pct: 0,
      pcafTier2Pct: 0,
      pcafTier3Pct: 0,
      pcafTier4Pct: 100,
      pcafTier5Pct: 0
    });

    expect(y2026.defaultMarkupFactor).toBe(1.1);
    expect(y2027.defaultMarkupFactor).toBe(1.2);
    expect(y2028.defaultMarkupFactor).toBe(1.3);
    expect(y2028.pcafAuditPenaltyEliminatedEur).toBeGreaterThan(
      y2027.pcafAuditPenaltyEliminatedEur
    );
    expect(y2027.pcafAuditPenaltyEliminatedEur).toBeGreaterThan(
      y2026.pcafAuditPenaltyEliminatedEur
    );
  });

  it("slashes Steel (CN 7208) direct intensity monotonically across 0% -> 90% secondary scrap (-74% factor)", () => {
    const levels = [0, 20, 45, 65, 90];
    const runs = levels.map((scrap) =>
      evaluateSupplyQuality({
        ...canonicalQualityReq,
        reportingYear: 2030,
        euEtsPriceEur: 82.32,
        secondaryScrapPct: scrap,
        pcafTier1Pct: 100,
        pcafTier2Pct: 0,
        pcafTier3Pct: 0,
        pcafTier4Pct: 0,
        pcafTier5Pct: 0
      })
    );

    expect(runs[0].scrapEmissionReductionFactorPct).toBe(74);
    expect(runs[0].activeScrapBlendedDirectPerTonne).toBe(1.98);
    expect(runs[runs.length - 1].scrapIntensitySavingsPct).toBeCloseTo(66.6, 1);

    for (let i = 1; i < runs.length; i++) {
      expect(runs[i].activeScrapBlendedDirectPerTonne).toBeLessThan(
        runs[i - 1].activeScrapBlendedDirectPerTonne
      );
      expect(runs[i].currentTotalCbamTaxEur).toBeLessThanOrEqual(
        runs[i - 1].currentTotalCbamTaxEur
      );
    }
  });

  it("slashes Aluminium (CN 7601) direct intensity across 0% -> 85% secondary scrap (-92% factor)", () => {
    const virgin = evaluateSupplyQuality({
      ...canonicalQualityReq,
      commodityFamily: "aluminium",
      reportingYear: 2034,
      euEtsPriceEur: 82.32,
      secondaryScrapPct: 0,
      pcafTier1Pct: 100,
      pcafTier2Pct: 0,
      pcafTier3Pct: 0,
      pcafTier4Pct: 0,
      pcafTier5Pct: 0
    });
    const recycled = evaluateSupplyQuality({
      ...canonicalQualityReq,
      commodityFamily: "aluminium",
      reportingYear: 2034,
      euEtsPriceEur: 82.32,
      secondaryScrapPct: 85,
      pcafTier1Pct: 100,
      pcafTier2Pct: 0,
      pcafTier3Pct: 0,
      pcafTier4Pct: 0,
      pcafTier5Pct: 0
    });

    expect(virgin.cnCode).toBe("7601");
    expect(virgin.scrapEmissionReductionFactorPct).toBe(92);
    expect(recycled.scrapIntensitySavingsPct).toBeCloseTo(78.2, 1);
    expect(recycled.currentTotalCbamTaxEur).toBeLessThan(virgin.currentTotalCbamTaxEur * 0.23);
  });

  it("eliminates 2026 CBAM tax completely when verifying Tier-1 meters & boosting 65% recycled scrap", () => {
    const baseline = evaluateSupplyQuality(canonicalQualityReq);
    const optimized = evaluateSupplyQuality({
      ...canonicalQualityReq,
      secondaryScrapPct: 65,
      pcafTier1Pct: 100,
      pcafTier2Pct: 0,
      pcafTier3Pct: 0,
      pcafTier4Pct: 0,
      pcafTier5Pct: 0
    });

    expect(baseline.currentTotalCbamTaxEur).toBeGreaterThan(550_000);
    expect(baseline.optimalTier1Scrap65TaxEur).toBe(0);
    expect(optimized.currentTotalCbamTaxEur).toBe(0);
    expect(optimized.weightedPcafScore).toBe(1.0);
    expect(optimized.pcafQualityGrade).toBe("A");
    expect(optimized.unverifiedDefaultExposurePct).toBe(0);
  });

  it("denies recycled scrap abatement credit on unverified PCAF-4/5 default-fallback volume", () => {
    const unverified0 = evaluateSupplyQuality({
      ...canonicalQualityReq,
      secondaryScrapPct: 0,
      pcafTier1Pct: 0,
      pcafTier2Pct: 0,
      pcafTier3Pct: 0,
      pcafTier4Pct: 100,
      pcafTier5Pct: 0
    });
    const unverified65 = evaluateSupplyQuality({
      ...canonicalQualityReq,
      secondaryScrapPct: 65,
      pcafTier1Pct: 0,
      pcafTier2Pct: 0,
      pcafTier3Pct: 0,
      pcafTier4Pct: 100,
      pcafTier5Pct: 0
    });

    expect(unverified65.currentTotalCbamTaxEur).toBe(unverified0.currentTotalCbamTaxEur);
    expect(unverified65.tier1VerifiedCurrentScrapTaxEur).toBe(0);
  });

  it("decomposes 4-step waterfall savings accurately from current BOM to Tier-1 + 65% scrap", () => {
    const res = evaluateSupplyQuality({
      ...canonicalQualityReq,
      reportingYear: 2030,
      euEtsPriceEur: 82.32,
      secondaryScrapPct: 20
    });

    expect(res.waterfall).toHaveLength(4);
    expect(res.pcafAuditPenaltyEliminatedEur + res.scrapDecarbAdditionalSavingsEur).toBeCloseTo(
      res.totalOptimizationSavingsEur,
      2
    );
  });

  it("computes exact 2026 zero-CBAM scrap cutoff threshold and null in 2034", () => {
    const y2026 = evaluateSupplyQuality(canonicalQualityReq);
    const y2034 = evaluateSupplyQuality({ ...canonicalQualityReq, reportingYear: 2034 });

    expect(y2026.netZeroScrapThresholdPct).not.toBeNull();
    expect(y2026.netZeroScrapThresholdPct!).toBeGreaterThan(46.5);
    expect(y2026.netZeroScrapThresholdPct!).toBeLessThan(47.0);
    expect(y2034.netZeroScrapThresholdPct).toBeNull();
  });

  it("maps weighted PCAF quality scores monotonically across grades A through E", () => {
    expect(resolvePcafGrade(1.0)).toBe("A");
    expect(resolvePcafGrade(1.85)).toBe("B");
    expect(resolvePcafGrade(2.75)).toBe("C");
    expect(resolvePcafGrade(3.55)).toBe("D");
    expect(resolvePcafGrade(4.4)).toBe("E");
  });

  it("produces deterministic 64-char SHA-256 qualityAuditDigest matching .NET 10 byte-for-byte", () => {
    const run1 = evaluateSupplyQuality(canonicalQualityReq);
    const run2 = evaluateSupplyQuality(canonicalQualityReq);
    const run65 = evaluateSupplyQuality({ ...canonicalQualityReq, secondaryScrapPct: 65 });

    expect(run1.qualityAuditDigest).toHaveLength(64);
    expect(run1.qualityAuditDigest).toBe(run2.qualityAuditDigest);
    expect(run1.qualityAuditDigest).not.toBe(run65.qualityAuditDigest);
    // Exact bit-for-bit cross-runtime SHA-256 parity with .NET 10 SupplyQualityEngine
    expect(run1.qualityAuditDigest).toBe(
      "fe4829f42af16d8bf933c1049accd164af3f4982fccb91b2c6e20ac86afca146"
    );
  });

  it("rejects out-of-range scrap quotas and non-100% PCAF tier sums cleanly", () => {
    expect(() =>
      evaluateSupplyQuality({ ...canonicalQualityReq, secondaryScrapPct: 95 })
    ).toThrow(/secondaryScrapPct/i);
    expect(() =>
      evaluateSupplyQuality({
        ...canonicalQualityReq,
        commodityFamily: "aluminium",
        secondaryScrapPct: 90
      })
    ).toThrow(/secondaryScrapPct/i);
    expect(() =>
      evaluateSupplyQuality({
        ...canonicalQualityReq,
        pcafTier1Pct: 10,
        pcafTier2Pct: 10,
        pcafTier3Pct: 10,
        pcafTier4Pct: 10,
        pcafTier5Pct: 10
      })
    ).toThrow(/sum to 100/i);
  });

  it("exports structured JSON Verification Dossier stamped with SHA-256 qualityAuditDigest", () => {
    const res = evaluateSupplyQuality(canonicalQualityReq);
    const raw = buildVerificationDossierJson(
      res,
      "NL821495023B01",
      "INST-VN-HT-0042",
      "EU-CBAM-VER-2026-DE-091"
    );
    const parsed = JSON.parse(raw);

    expect(parsed.schema).toBe("urn:eu:cbam:pcaf-verification-dossier:2026:v3");
    expect(parsed.declarantMetadata.importerEori).toBe("NL821495023B01");
    expect(parsed.pcafTierBreakdown).toHaveLength(5);
    expect(parsed.decarbonizationWaterfall).toHaveLength(4);
    expect(parsed.cryptographicAudit.qualityAuditDigest).toBe(res.qualityAuditDigest);
  });
});

describe("Wave 11 Security & Field-Hardening Guards (OWASP CSP, Chunk Consolidation & Zero-SAST)", () => {
  it("enforces Strict OWASP Content-Security-Policy meta tag and zero external CDN in index.html", () => {
    expect(indexHtmlRaw).toContain('http-equiv="Content-Security-Policy"');
    expect(indexHtmlRaw).toContain("default-src 'self'");
    expect(indexHtmlRaw).toContain("script-src 'self'");
    expect(indexHtmlRaw).toContain("object-src 'none'");
    expect(indexHtmlRaw).not.toContain("unsafe-eval");
    expect(indexHtmlRaw).not.toContain("fonts.googleapis.com");
    expect(indexHtmlRaw).not.toContain("fonts.gstatic.com");
  });

  it("normalizes Vite base='./' and consolidates secondary tabs into one deferred WorkbenchDeep chunk", () => {
    expect(viteConfigRaw).toContain('base: "./"');
    expect(viteConfigRaw).toContain('split("\\\\").join("/")');
    expect(viteConfigRaw).toContain('"workbench-deep"');
    expect(appSourceRaw).toContain("Suspense");
    expect(appSourceRaw).toContain('import("./components/NorthSeaDecarbStage3D")');
    expect(appSourceRaw).toContain('import("./components/WorkbenchDeep")');
    expect(nordicCssRaw).not.toContain("backdrop-filter");
    expect(nordicCssRaw).not.toContain("overscroll-behavior: contain");
  });

  it("enforces zero innerHTML, dangerouslySetInnerHTML, or eval across UI and 3D graphics modules", () => {
    const sources = [
      appSourceRaw,
      stageSourceRaw,
      workbenchDeepRaw,
      shadersSourceRaw,
      pbrSourceRaw,
      globeSourceRaw,
      sankeySourceRaw,
      phaseOutSourceRaw,
      dppSourceRaw,
      benchmarkSourceRaw,
      qualitySourceRaw
    ];
    for (const content of sources) {
      expect(content).not.toMatch(/dangerouslySetInnerHTML/);
      expect(content).not.toMatch(/\.innerHTML\b/);
      expect(content).not.toMatch(/\beval\s*\(/);
    }
  });
});
