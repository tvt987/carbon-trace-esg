using System.Text.Json;
using System.Text.Json.Serialization;
using CarbonTrace.Core.Catalog;
using CarbonTrace.Core.Engines;
using CarbonTrace.Core.Models;

namespace CarbonTrace.Tests;

public sealed class GoldenVectorsParityTests
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly CbamCalculationEngine _cbamEngine = new();
    private readonly DigitalProductPassportEngine _dppEngine;
    private readonly SupplierBenchmarkEngine _benchmarkEngine = new();
    private readonly SupplyQualityEngine _qualityEngine = new();
    private readonly GoldenVectorManifest _manifest;

    public GoldenVectorsParityTests()
    {
        _dppEngine = new DigitalProductPassportEngine(_cbamEngine);
        _manifest = LoadManifest();
    }

    private static GoldenVectorManifest LoadManifest()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            var candidate = Path.Combine(dir.FullName, "tests", "golden_vectors.json");
            if (File.Exists(candidate))
            {
                var json = File.ReadAllText(candidate);
                var parsed = JsonSerializer.Deserialize<GoldenVectorManifest>(json, JsonOptions);
                return parsed ?? throw new InvalidOperationException("Failed to deserialize golden_vectors.json.");
            }
            dir = dir.Parent;
        }
        throw new FileNotFoundException("Could not locate shared tests/golden_vectors.json from test output directory.");
    }

    [Fact]
    public void GoldenManifest_HasCanonicalWave11SchemaAndAllVectorFamilies()
    {
        Assert.Equal("urn:tvt:wave11:golden-vectors:carbon-trace-esg:v1", _manifest.Schema);
        Assert.Equal(3, _manifest.EuEts2026QuarterlyReferences.Count);
        Assert.Equal(6, _manifest.DefaultMarkupVectors.Count);
        Assert.Equal(9, _manifest.PhaseOutSchedule.Count);
        Assert.Equal(6, _manifest.Annex2ScopeRules.Count);
        Assert.Equal(3, _manifest.AdmiraltyMaritimeVectors.Count);
        Assert.Equal(6, _manifest.StatutoryLiabilityVectors.Count);
        Assert.Single(_manifest.DppMerkleVectors);
    }

    [Fact]
    public void EuEts2026QuarterlyReferences_MatchSharedGoldenVectors()
    {
        foreach (var expected in _manifest.EuEts2026QuarterlyReferences)
        {
            var actual = CommodityCatalog.EuEtsReferencePrices.Single(q => q.QuarterId == expected.QuarterId);
            Assert.Equal(expected.PriceEur, actual.PriceEur);
        }
    }

    [Fact]
    public void DefaultMarkups_MatchSharedGoldenVectors()
    {
        foreach (var v in _manifest.DefaultMarkupVectors)
        {
            var factor = CommodityCatalog.GetDefaultMarkupFactor(v.Year, v.Mode);
            Assert.Equal(v.ExpectedFactor, factor, 4);

            var res = _cbamEngine.Calculate(new CbamCalculationRequest(
                CommodityId: "steel-bf-bof",
                Tonnes: 10000,
                ReportingYear: v.Year,
                DataReportingMode: v.Mode,
                EuEtsQuarter: "Q1_2026",
                EuEtsPriceEur: 75.36));

            Assert.Equal(v.ExpectedFactor, res.DefaultMarkupFactor);
            Assert.Equal(v.ExpectedPenaltyPct, res.DefaultMarkupPenaltyPct);
        }
    }

    [Fact]
    public void PhaseOutSchedule_2026To2034_MatchesSharedGoldenVectors()
    {
        Assert.Equal(_manifest.PhaseOutSchedule.Count, CommodityCatalog.PhaseOutSchedule.Count);
        for (var i = 0; i < _manifest.PhaseOutSchedule.Count; i++)
        {
            var expected = _manifest.PhaseOutSchedule[i];
            var actual = CommodityCatalog.PhaseOutSchedule[i];
            Assert.Equal(expected.Year, actual.Year);
            Assert.Equal(expected.CbamFactor, actual.CbamFactor, 4);
            Assert.Equal(expected.FreeAllocationRetention, actual.FreeAllocationRetention, 4);
            Assert.Equal(expected.DefaultMarkupFactor, actual.DefaultMarkupFactor, 4);
            Assert.Equal(1.0, actual.CbamFactor + actual.FreeAllocationRetention, 6);
        }
    }

    [Fact]
    public void Annex2ScopeRules_MatchSharedGoldenVectors()
    {
        foreach (var rule in _manifest.Annex2ScopeRules)
        {
            var profile = CommodityCatalog.GetRequired(rule.CommodityId);
            Assert.Equal(rule.CnCode, profile.CnCode);
            Assert.Equal(rule.IndirectCoveredByCbam, profile.IndirectCoveredByCbam);

            var calc = _cbamEngine.Calculate(new CbamCalculationRequest(
                CommodityId: rule.CommodityId,
                Tonnes: 5000,
                ReportingYear: 2026,
                DataReportingMode: "actual",
                EuEtsQuarter: "Q1_2026",
                EuEtsPriceEur: 75.36,
                RenewablePpaPct: 0));

            Assert.Equal(rule.IndirectCoveredByCbam, calc.IndirectEmissionsApplicable);
            if (rule.IndirectCoveredByCbam)
            {
                Assert.True(calc.ApplicableIndirectTotal > 0.0);
            }
            else
            {
                Assert.Equal(0.0, calc.ApplicableIndirectTotal);
            }
        }
    }

    [Fact]
    public void AdmiraltyCubicSpeedPowerLaw_MatchesSharedGoldenVectors()
    {
        foreach (var v in _manifest.AdmiraltyMaritimeVectors)
        {
            var res = _cbamEngine.Calculate(new CbamCalculationRequest(
                CommodityId: v.CommodityId,
                Tonnes: 10000,
                ReportingYear: 2026,
                DataReportingMode: "actual",
                EuEtsQuarter: "Q1_2026",
                EuEtsPriceEur: 75.36,
                VesselSpeedKnots: v.VesselSpeedKnots,
                MaritimeRoute: v.MaritimeRoute));

            Assert.Equal(v.ExpectedVoyageFuelFactor, res.VoyageFuelFactor);
            Assert.Equal(v.ExpectedBunkerSavingsPct, res.BunkerCo2SavingsPctVs20Kn);
            Assert.Equal(v.ExpectedImoCiiRating, res.ImoCiiRating);
            Assert.Equal(v.ExpectedEffectiveDistanceNm, res.EffectiveSeaDistanceNm);
        }
    }

    [Fact]
    public void StatutoryLiabilityVectors_MatchExactCrossLanguageGoldenOutputs()
    {
        foreach (var vec in _manifest.StatutoryLiabilityVectors)
        {
            var req = vec.Request;
            var res = _cbamEngine.Calculate(new CbamCalculationRequest(
                CommodityId: req.CommodityId,
                Tonnes: req.Tonnes,
                ReportingYear: req.ReportingYear,
                DataReportingMode: req.DataReportingMode,
                EuEtsQuarter: req.EuEtsQuarter,
                EuEtsPriceEur: req.EuEtsPriceEur,
                RenewablePpaPct: req.RenewablePpaPct,
                ForeignCarbonPriceEurPerTco2: req.ForeignCarbonPriceEurPerTco2,
                VesselSpeedKnots: req.VesselSpeedKnots,
                MaritimeRoute: req.MaritimeRoute,
                IncludeIndirectOverride: req.IncludeIndirectOverride));

            var exp = vec.Expected;
            Assert.Equal(exp.CnCode, res.CnCode);
            Assert.Equal(exp.DefaultMarkupFactor, res.DefaultMarkupFactor);
            Assert.Equal(exp.CbamPhaseOutFactor, res.CbamPhaseOutFactor);
            Assert.Equal(exp.FreeAllocationRetentionFactor, res.FreeAllocationRetentionFactor);
            Assert.Equal(exp.IndirectEmissionsApplicable, res.IndirectEmissionsApplicable);
            Assert.Equal(exp.DirectEmissionsTotal, res.DirectEmissionsTotal);
            Assert.Equal(exp.ApplicableIndirectTotal, res.ApplicableIndirectTotal);
            Assert.Equal(exp.MarkedUpEmissionsTotal, res.MarkedUpEmissionsTotal);
            Assert.Equal(exp.FreeAllocationAdjustmentTotal, res.FreeAllocationAdjustmentTotal);
            Assert.Equal(exp.CarbonPricePaidAbroadCreditTotal, res.CarbonPricePaidAbroadCreditTotal);
            Assert.Equal(exp.CertificatesOwed, res.CertificatesOwed);
            Assert.Equal(exp.TotalCbamTaxEur, res.TotalCbamTaxEur);
            Assert.Equal(exp.CbamTaxPerTonneEur, res.CbamTaxPerTonneEur);
            Assert.Equal(exp.DefaultValuePenaltyCostEur, res.DefaultValuePenaltyCostEur);
        }
    }

    [Fact]
    public void W3cDppMerkleRootAndAuditDigests_MatchByteForByteGoldenVectors()
    {
        foreach (var dppVec in _manifest.DppMerkleVectors)
        {
            var c = dppVec.Calculation;
            var dpp = _dppEngine.Issue(new DppIssueRequest(
                Calculation: new CbamCalculationRequest(
                    CommodityId: c.CommodityId,
                    Tonnes: c.Tonnes,
                    ReportingYear: c.ReportingYear,
                    DataReportingMode: c.DataReportingMode,
                    EuEtsQuarter: c.EuEtsQuarter,
                    EuEtsPriceEur: c.EuEtsPriceEur,
                    RenewablePpaPct: c.RenewablePpaPct,
                    ForeignCarbonPriceEurPerTco2: c.ForeignCarbonPriceEurPerTco2,
                    VesselSpeedKnots: c.VesselSpeedKnots,
                    MaritimeRoute: c.MaritimeRoute,
                    IncludeIndirectOverride: c.IncludeIndirectOverride),
                ImporterEori: dppVec.ImporterEori,
                InstallationId: dppVec.InstallationId,
                VerifierAccreditationId: dppVec.VerifierAccreditationId,
                IssuedAtUtc: dppVec.IssuedAtUtc));

            Assert.Equal(dppVec.ExpectedPassportUrn, dpp.Id);
            Assert.Equal(dppVec.ExpectedMerkleRoot, dpp.MerkleProvenance.MerkleRoot);
            Assert.Equal(dppVec.ExpectedQrSize, dpp.QrMatrix.Size);
            Assert.Equal(dppVec.ExpectedLeafStages, dpp.MerkleProvenance.Leaves.Select(l => l.Stage).ToList());
            Assert.Equal(dppVec.ExpectedLeafPayloads, dpp.MerkleProvenance.Leaves.Select(l => l.CanonicalPayload).ToList());
        }

        var bench = _benchmarkEngine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 18.0,
            MaritimeRoute: "suez",
            VesselSpeedKnots: 18.0));

        Assert.Equal(_manifest.CrossRuntimeAuditDigests.CanonicalBenchmarkDigest, bench.BenchmarkAuditDigest);

        var qual = _qualityEngine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            ForeignCarbonPriceEurPerTco2: 0,
            SecondaryScrapPct: 15,
            PcafTier1Pct: 15,
            PcafTier2Pct: 20,
            PcafTier3Pct: 25,
            PcafTier4Pct: 25,
            PcafTier5Pct: 15));

        Assert.Equal(_manifest.CrossRuntimeAuditDigests.CanonicalPcafQualityDigest, qual.QualityAuditDigest);
    }

    private sealed record GoldenVectorManifest(
        [property: JsonPropertyName("schema")] string Schema,
        [property: JsonPropertyName("euEts2026QuarterlyReferences")] IReadOnlyList<QuarterRefItem> EuEts2026QuarterlyReferences,
        [property: JsonPropertyName("defaultMarkupVectors")] IReadOnlyList<MarkupVectorItem> DefaultMarkupVectors,
        [property: JsonPropertyName("phaseOutSchedule")] IReadOnlyList<PhaseOutVectorItem> PhaseOutSchedule,
        [property: JsonPropertyName("annex2ScopeRules")] IReadOnlyList<Annex2RuleItem> Annex2ScopeRules,
        [property: JsonPropertyName("admiraltyMaritimeVectors")] IReadOnlyList<AdmiraltyVectorItem> AdmiraltyMaritimeVectors,
        [property: JsonPropertyName("statutoryLiabilityVectors")] IReadOnlyList<LiabilityVectorItem> StatutoryLiabilityVectors,
        [property: JsonPropertyName("dppMerkleVectors")] IReadOnlyList<DppVectorItem> DppMerkleVectors,
        [property: JsonPropertyName("crossRuntimeAuditDigests")] AuditDigestsItem CrossRuntimeAuditDigests);

    private sealed record QuarterRefItem(string QuarterId, double PriceEur);
    private sealed record MarkupVectorItem(int Year, string Mode, double ExpectedFactor, double ExpectedPenaltyPct);
    private sealed record PhaseOutVectorItem(int Year, double CbamFactor, double FreeAllocationRetention, double DefaultMarkupFactor);
    private sealed record Annex2RuleItem(string CommodityId, string CnCode, bool IndirectCoveredByCbam);
    private sealed record AdmiraltyVectorItem(
        double VesselSpeedKnots,
        string MaritimeRoute,
        string CommodityId,
        double ExpectedVoyageFuelFactor,
        double ExpectedBunkerSavingsPct,
        string ExpectedImoCiiRating,
        double ExpectedEffectiveDistanceNm);

    private sealed record LiabilityRequestDto(
        string CommodityId,
        double Tonnes,
        int ReportingYear,
        string DataReportingMode,
        string EuEtsQuarter,
        double EuEtsPriceEur,
        double RenewablePpaPct,
        double ForeignCarbonPriceEurPerTco2,
        double VesselSpeedKnots,
        string MaritimeRoute,
        bool IncludeIndirectOverride);

    private sealed record LiabilityExpectedDto(
        string CnCode,
        double DefaultMarkupFactor,
        double CbamPhaseOutFactor,
        double FreeAllocationRetentionFactor,
        bool IndirectEmissionsApplicable,
        double DirectEmissionsTotal,
        double ApplicableIndirectTotal,
        double MarkedUpEmissionsTotal,
        double FreeAllocationAdjustmentTotal,
        double CarbonPricePaidAbroadCreditTotal,
        double CertificatesOwed,
        double TotalCbamTaxEur,
        double CbamTaxPerTonneEur,
        double DefaultValuePenaltyCostEur);

    private sealed record LiabilityVectorItem(string Id, LiabilityRequestDto Request, LiabilityExpectedDto Expected);

    private sealed record DppVectorItem(
        string Id,
        string ImporterEori,
        string InstallationId,
        string VerifierAccreditationId,
        string IssuedAtUtc,
        LiabilityRequestDto Calculation,
        IReadOnlyList<string> ExpectedLeafStages,
        IReadOnlyList<string> ExpectedLeafPayloads,
        string ExpectedMerkleRoot,
        string ExpectedPassportUrn,
        int ExpectedQrSize);

    private sealed record AuditDigestsItem(string CanonicalBenchmarkDigest, string CanonicalPcafQualityDigest);
}
