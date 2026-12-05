import { describe, expect, it } from "vitest";
import goldenVectors from "../../../../tests/golden_vectors.json";
import {
  COMMODITY_CATALOG,
  CommodityId,
  DataReportingMode,
  EU_ETS_REFERENCE_PRICES,
  EuEtsQuarterId,
  MaritimeRouteId,
  PHASE_OUT_SCHEDULE,
  benchmarkSuppliers,
  calculateCbam,
  evaluateSupplyQuality,
  getDefaultMarkupFactor,
  issueDigitalProductPassport
} from "./cbamEngine";
import {
  ClientPerfTelemetryGuard,
  assertRule14Consistency,
  formatTelemetryPill
} from "../utils/clientPerfTelemetryGuard";
import {
  computePrngFingerprint,
  decodeAndVerifyReplayToken,
  encodeReplayToken
} from "../utils/deterministicReplayCodec";

describe("Shared Golden Vectors Cross-Language Parity (TS === .NET 10)", () => {
  it("loads canonical Wave 11 golden_vectors.json manifest", () => {
    expect(goldenVectors.schema).toBe("urn:tvt:wave11:golden-vectors:carbon-trace-esg:v1");
    expect(goldenVectors.statutoryLiabilityVectors.length).toBeGreaterThanOrEqual(6);
    expect(goldenVectors.dppMerkleVectors.length).toBeGreaterThanOrEqual(1);
  });

  it("matches EU ETS 2026 quarterly reference prices", () => {
    for (const ref of goldenVectors.euEts2026QuarterlyReferences) {
      const match = EU_ETS_REFERENCE_PRICES.find((p) => p.quarterId === ref.quarterId);
      expect(match?.priceEur).toBe(ref.priceEur);
    }
  });

  it("matches IR (EU) 2026/1740 default markup factors across years and modes", () => {
    for (const v of goldenVectors.defaultMarkupVectors) {
      const factor = getDefaultMarkupFactor(v.year, v.mode as DataReportingMode);
      expect(factor).toBe(v.expectedFactor);
      const calc = calculateCbam({
        commodityId: "steel-bf-bof",
        tonnes: 10000,
        reportingYear: v.year,
        dataReportingMode: v.mode as DataReportingMode,
        euEtsQuarter: "Q1_2026",
        euEtsPriceEur: 75.36,
        renewablePpaPct: 10,
        foreignCarbonPriceEurPerTco2: 0,
        vesselSpeedKnots: 20,
        maritimeRoute: "suez"
      });
      expect(calc.defaultMarkupFactor).toBe(v.expectedFactor);
      expect(calc.defaultMarkupPenaltyPct).toBe(v.expectedPenaltyPct);
    }
  });

  it("matches non-linear 2026-2034 free-allocation phase-out schedule", () => {
    expect(PHASE_OUT_SCHEDULE).toHaveLength(goldenVectors.phaseOutSchedule.length);
    goldenVectors.phaseOutSchedule.forEach((exp, idx) => {
      const actual = PHASE_OUT_SCHEDULE[idx];
      expect(actual.year).toBe(exp.year);
      expect(actual.cbamFactor).toBe(exp.cbamFactor);
      expect(actual.freeAllocationRetention).toBe(exp.freeAllocationRetention);
      expect(actual.defaultMarkupFactor).toBe(exp.defaultMarkupFactor);
      expect(actual.cbamFactor + actual.freeAllocationRetention).toBeCloseTo(1.0, 6);
    });
  });

  it("matches Annex II Scope 2 indirect coverage rules", () => {
    for (const rule of goldenVectors.annex2ScopeRules) {
      const profile = COMMODITY_CATALOG.find((c) => c.id === rule.commodityId);
      expect(profile).toBeDefined();
      expect(profile!.cnCode).toBe(rule.cnCode);
      expect(profile!.indirectCoveredByCbam).toBe(rule.indirectCoveredByCbam);
    }
  });

  it("matches Admiralty cubic speed-power law (-48.0% at 14.0 kn) and Cape reroute", () => {
    for (const v of goldenVectors.admiraltyMaritimeVectors) {
      const res = calculateCbam({
        commodityId: v.commodityId as CommodityId,
        tonnes: 10000,
        reportingYear: 2026,
        dataReportingMode: "actual",
        euEtsQuarter: "Q1_2026",
        euEtsPriceEur: 75.36,
        renewablePpaPct: 10,
        foreignCarbonPriceEurPerTco2: 0,
        vesselSpeedKnots: v.vesselSpeedKnots,
        maritimeRoute: v.maritimeRoute as MaritimeRouteId
      });
      expect(res.voyageFuelFactor).toBe(v.expectedVoyageFuelFactor);
      expect(res.bunkerCo2SavingsPctVs20Kn).toBe(v.expectedBunkerSavingsPct);
      expect(res.imoCiiRating).toBe(v.expectedImoCiiRating);
      expect(res.effectiveSeaDistanceNm).toBe(v.expectedEffectiveDistanceNm);
    }
  });

  it("matches all statutory CBAM liability golden vectors bit-for-bit", () => {
    for (const vec of goldenVectors.statutoryLiabilityVectors) {
      const req = vec.request;
      const res = calculateCbam({
        commodityId: req.commodityId as CommodityId,
        tonnes: req.tonnes,
        reportingYear: req.reportingYear,
        dataReportingMode: req.dataReportingMode as DataReportingMode,
        euEtsQuarter: req.euEtsQuarter as EuEtsQuarterId,
        euEtsPriceEur: req.euEtsPriceEur,
        renewablePpaPct: req.renewablePpaPct,
        foreignCarbonPriceEurPerTco2: req.foreignCarbonPriceEurPerTco2,
        vesselSpeedKnots: req.vesselSpeedKnots,
        maritimeRoute: req.maritimeRoute as MaritimeRouteId,
        includeIndirectOverride: req.includeIndirectOverride
      });
      expect(res.cnCode).toBe(vec.expected.cnCode);
      expect(res.defaultMarkupFactor).toBe(vec.expected.defaultMarkupFactor);
      expect(res.cbamPhaseOutFactor).toBe(vec.expected.cbamPhaseOutFactor);
      expect(res.freeAllocationRetentionFactor).toBe(vec.expected.freeAllocationRetentionFactor);
      expect(res.indirectEmissionsApplicable).toBe(vec.expected.indirectEmissionsApplicable);
      expect(res.directEmissionsTotal).toBe(vec.expected.directEmissionsTotal);
      expect(res.applicableIndirectTotal).toBe(vec.expected.applicableIndirectTotal);
      expect(res.markedUpEmissionsTotal).toBe(vec.expected.markedUpEmissionsTotal);
      expect(res.freeAllocationAdjustmentTotal).toBe(vec.expected.freeAllocationAdjustmentTotal);
      expect(res.carbonPricePaidAbroadCreditTotal).toBe(
        vec.expected.carbonPricePaidAbroadCreditTotal
      );
      expect(res.certificatesOwed).toBe(vec.expected.certificatesOwed);
      expect(res.totalCbamTaxEur).toBe(vec.expected.totalCbamTaxEur);
      expect(res.cbamTaxPerTonneEur).toBe(vec.expected.cbamTaxPerTonneEur);
      expect(res.defaultValuePenaltyCostEur).toBe(vec.expected.defaultValuePenaltyCostEur);
    }
  });

  it("matches 4-leaf FIPS 180-4 SHA-256 W3C DPP Merkle root and cross-runtime audit digests", () => {
    for (const dppVec of goldenVectors.dppMerkleVectors) {
      const c = dppVec.calculation;
      const dpp = issueDigitalProductPassport({
        calculation: {
          commodityId: c.commodityId as CommodityId,
          tonnes: c.tonnes,
          reportingYear: c.reportingYear,
          dataReportingMode: c.dataReportingMode as DataReportingMode,
          euEtsQuarter: c.euEtsQuarter as EuEtsQuarterId,
          euEtsPriceEur: c.euEtsPriceEur,
          renewablePpaPct: c.renewablePpaPct,
          foreignCarbonPriceEurPerTco2: c.foreignCarbonPriceEurPerTco2,
          vesselSpeedKnots: c.vesselSpeedKnots,
          maritimeRoute: c.maritimeRoute as MaritimeRouteId,
          includeIndirectOverride: c.includeIndirectOverride
        },
        importerEori: dppVec.importerEori,
        installationId: dppVec.installationId,
        verifierAccreditationId: dppVec.verifierAccreditationId,
        issuedAtUtc: dppVec.issuedAtUtc
      });

      expect(dpp.id).toBe(dppVec.expectedPassportUrn);
      expect(dpp.merkleProvenance.merkleRoot).toBe(dppVec.expectedMerkleRoot);
      expect(dpp.qrMatrix.size).toBe(dppVec.expectedQrSize);
      expect(dpp.merkleProvenance.leaves.map((l) => l.stage)).toEqual(dppVec.expectedLeafStages);
      expect(dpp.merkleProvenance.leaves.map((l) => l.canonicalPayload)).toEqual(
        dppVec.expectedLeafPayloads
      );
    }

    const bench = benchmarkSuppliers({
      commodityFamily: "steel",
      tonnes: 10000,
      reportingYear: 2026,
      dataReportingMode: "actual",
      euEtsPriceEur: 75.36,
      vietnamEtsPriceEurPerTco2: 18.0,
      maritimeRoute: "suez",
      vesselSpeedKnots: 18.0
    });
    expect(bench.benchmarkAuditDigest).toBe(
      goldenVectors.crossRuntimeAuditDigests.canonicalBenchmarkDigest
    );

    const qual = evaluateSupplyQuality({
      commodityFamily: "steel",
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
    });
    expect(qual.qualityAuditDigest).toBe(
      goldenVectors.crossRuntimeAuditDigests.canonicalPcafQualityDigest
    );
  });
});

describe("Wave 13 ClientPerfTelemetryGuard & DeterministicReplayCodec", () => {
  it("skips skipFirstN=5 shader-compile warmup frames and enforces Rule 14 intra-pill consistency", () => {
    const domEl = { textContent: "" as string | null };
    const guard = new ClientPerfTelemetryGuard({
      skipFirstN: 5,
      windowSize: 8,
      domUpdateStride: 1,
      tierLabel: "SW"
    });
    guard.bindElement(domEl);
    expect(domEl.textContent).toBe("WARMUP | SW");

    // 5 warmup frames with simulated 220ms shader compilation spike
    for (let i = 0; i < 5; i++) {
      guard.beginFrame(i * 300);
      expect(guard.endFrame(i * 300 + 220)).toBe(false);
    }
    expect(guard.getSnapshot().sampleCount).toBe(0);
    expect(guard.getSnapshot().warmupFramesSkipped).toBe(5);

    // Frame 6: steady 2.1ms CPU work
    guard.beginFrame(2000);
    expect(guard.endFrame(2002.1)).toBe(true);
    const snap = guard.getSnapshot();
    expect(snap.sampleCount).toBe(1);
    expect(snap.displayedFps).toBe(60);
    expect(snap.displayedMs).toBe(2.1);
    expect(assertRule14Consistency(snap.displayedFps, snap.displayedMs)).toBe(true);
    expect(domEl.textContent).toBe("60 FPS \u00B7 2.1ms | SW");

    // Reject impossible mixed clock like 51 FPS · 354.6ms
    expect(assertRule14Consistency(51, 354.6)).toBe(false);

    guard.setPaused(true);
    expect(formatTelemetryPill(guard.getSnapshot())).toBe("0 FPS \u00B7 PAUSED | SW");
    guard.dispose();
  });

  it("encodes, verifies, and tamper-rejects ?replay= DPP state tokens deterministically", async () => {
    expect(computePrngFingerprint(20260415)).toHaveLength(8);
    const encoded = await encodeReplayToken({
      appId: "carbon-trace-esg",
      seed: 20260415,
      stepCount: 1,
      params: {
        commodityId: "steel-green-eaf",
        tonnes: 10000,
        reportingYear: 2026,
        mode: "actual",
        ppaPct: 85,
        scrapPct: 65,
        speedKn: 14,
        route: "suez",
        etsEur: 82.32
      }
    });

    expect(encoded.token.length).toBeGreaterThan(40);
    const verified = await decodeAndVerifyReplayToken(encoded.token);
    expect(verified.valid).toBe(true);
    expect(verified.reason).toBe("OK");
    expect(verified.payload?.appId).toBe("carbon-trace-esg");
    expect(verified.payload?.params.speedKn).toBe(14);
    expect(verified.digestHex).toBe(encoded.digestHex);

    // Tamper 1 character in the payload section
    const mid = Math.floor(encoded.token.length / 3);
    const flippedChar = encoded.token[mid] === "A" ? "B" : "A";
    const tampered =
      encoded.token.slice(0, mid) + flippedChar + encoded.token.slice(mid + 1);
    const rejected = await decodeAndVerifyReplayToken(tampered);
    expect(rejected.valid).toBe(false);
  });
});
