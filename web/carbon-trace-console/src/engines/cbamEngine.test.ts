import { describe, expect, it } from "vitest";
import { sha256Hex } from "./sha256";
import {
  COMMODITY_CATALOG,
  EU_ETS_REFERENCE_PRICES,
  PHASE_OUT_SCHEDULE,
  calculateCbam,
  forecastPhaseOut,
  getDefaultMarkupFactor,
  issueDigitalProductPassport,
  optimizeSupplyChain,
  resolveImoCiiRating
} from "./cbamEngine";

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
