using CarbonTrace.Core.Engines;
using CarbonTrace.Core.Models;

namespace CarbonTrace.Tests;

public sealed class SupplyQualityTests
{
    private readonly SupplyQualityEngine _engine = new();

    [Fact]
    public void PcafTiers1To5_ExhibitStrictlyMonotonicEffectiveIntensityAndPunitiveSurcharge()
    {
        var result = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            SecondaryScrapPct: 15.0,
            PcafTier1Pct: 20,
            PcafTier2Pct: 20,
            PcafTier3Pct: 20,
            PcafTier4Pct: 20,
            PcafTier5Pct: 20));

        Assert.Equal(5, result.Tiers.Count);
        Assert.Equal(3.0, result.WeightedPcafScore);
        Assert.Equal("C", result.PcafQualityGrade);
        Assert.Equal(50.0, result.UnverifiedDefaultExposurePct); // 50%*20 + 20 + 20 = 50%

        for (var i = 1; i < result.Tiers.Count; i++)
        {
            Assert.True(result.Tiers[i].EffectiveIntensityPerTonne > result.Tiers[i - 1].EffectiveIntensityPerTonne);
            Assert.True(result.Tiers[i].TierCbamTaxEur > result.Tiers[i - 1].TierCbamTaxEur);
            Assert.True(result.Tiers[i].TierPunitiveSurchargeEur > result.Tiers[i - 1].TierPunitiveSurchargeEur);
        }

        Assert.Equal(0.0, result.Tiers[0].TierPunitiveSurchargeEur);
        Assert.True(result.TotalPcafPunitiveSurchargeEur > 200000);
    }

    [Theory]
    [InlineData(2026, 1.10, 10.0)]
    [InlineData(2027, 1.20, 20.0)]
    [InlineData(2028, 1.30, 30.0)]
    public void DefaultMarkupPenaltyEscalation_Applies10_20_30PercentAcross2026To2028(
        int year, double expectedMarkup, double expectedPenaltyPct)
    {
        var result = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: year,
            EuEtsPriceEur: 75.36,
            SecondaryScrapPct: 10,
            PcafTier1Pct: 0,
            PcafTier2Pct: 0,
            PcafTier3Pct: 0,
            PcafTier4Pct: 100,
            PcafTier5Pct: 0));

        Assert.Equal(expectedMarkup, result.DefaultMarkupFactor);
        Assert.Equal(expectedPenaltyPct, result.DefaultMarkupPenaltyPct);
        Assert.Equal(100.0, result.UnverifiedDefaultExposurePct);
        Assert.True(result.PcafAuditPenaltyEliminatedEur > 300000);
    }

    [Fact]
    public void RecycledSteelScrap_0To90Percent_SlashesDirectIntensityMonotonicallyBy74PercentFactor()
    {
        var scrapLevels = new[] { 0.0, 20.0, 45.0, 65.0, 90.0 };
        var results = scrapLevels.Select(scrap => _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2030,
            EuEtsPriceEur: 82.32,
            SecondaryScrapPct: scrap,
            PcafTier1Pct: 100,
            PcafTier2Pct: 0,
            PcafTier3Pct: 0,
            PcafTier4Pct: 0,
            PcafTier5Pct: 0))).ToList();

        Assert.Equal(74.0, results[0].ScrapEmissionReductionFactorPct);
        Assert.Equal(1.98, results[0].ActiveScrapBlendedDirectPerTonne);
        Assert.InRange(results[^1].ScrapIntensitySavingsPct, 66.5, 66.7);

        for (var i = 1; i < results.Count; i++)
        {
            Assert.True(results[i].ActiveScrapBlendedDirectPerTonne < results[i - 1].ActiveScrapBlendedDirectPerTonne);
            Assert.True(results[i].CurrentTotalCbamTaxEur <= results[i - 1].CurrentTotalCbamTaxEur);
        }
    }

    [Fact]
    public void RecycledAluminiumScrap_0To85Percent_SlashesDirectIntensityMonotonicallyBy92PercentFactor()
    {
        var virgin = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "aluminium",
            Tonnes: 10000,
            ReportingYear: 2034,
            EuEtsPriceEur: 82.32,
            SecondaryScrapPct: 0.0,
            PcafTier1Pct: 100,
            PcafTier2Pct: 0,
            PcafTier3Pct: 0,
            PcafTier4Pct: 0,
            PcafTier5Pct: 0));

        var maxScrap = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "aluminium",
            Tonnes: 10000,
            ReportingYear: 2034,
            EuEtsPriceEur: 82.32,
            SecondaryScrapPct: 85.0,
            PcafTier1Pct: 100,
            PcafTier2Pct: 0,
            PcafTier3Pct: 0,
            PcafTier4Pct: 0,
            PcafTier5Pct: 0));

        Assert.Equal("7601", virgin.CnCode);
        Assert.Equal(92.0, virgin.ScrapEmissionReductionFactorPct);
        Assert.InRange(maxScrap.ScrapIntensitySavingsPct, 78.1, 78.3);
        Assert.True(maxScrap.ActiveScrapBlendedDirectPerTonne < 0.40);
        Assert.True(maxScrap.CurrentTotalCbamTaxEur < virgin.CurrentTotalCbamTaxEur * 0.23);
    }

    [Fact]
    public void VerifyTier1MetersAndBoost65Scrap_Eliminates2026CbamTaxCompletely()
    {
        var unverified = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            SecondaryScrapPct: 15.0,
            PcafTier1Pct: 15,
            PcafTier2Pct: 20,
            PcafTier3Pct: 25,
            PcafTier4Pct: 25,
            PcafTier5Pct: 15));

        var optimized = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            SecondaryScrapPct: 65.0,
            PcafTier1Pct: 100,
            PcafTier2Pct: 0,
            PcafTier3Pct: 0,
            PcafTier4Pct: 0,
            PcafTier5Pct: 0));

        Assert.True(unverified.CurrentTotalCbamTaxEur > 550000);
        Assert.Equal(0.0, unverified.OptimalTier1Scrap65TaxEur);
        Assert.Equal(0.0, optimized.CurrentTotalCbamTaxEur);
        Assert.Equal(1.0, optimized.WeightedPcafScore);
        Assert.Equal("A", optimized.PcafQualityGrade);
        Assert.Equal(0.0, optimized.UnverifiedDefaultExposurePct);
        Assert.Equal(unverified.CurrentTotalCbamTaxEur, unverified.TotalOptimizationSavingsEur);
    }

    [Fact]
    public void UnverifiedTier4And5Suppliers_CannotClaimRecycledScrapCreditUntilMeterVerified()
    {
        var tier4ZeroScrap = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            SecondaryScrapPct: 0,
            PcafTier1Pct: 0,
            PcafTier2Pct: 0,
            PcafTier3Pct: 0,
            PcafTier4Pct: 100,
            PcafTier5Pct: 0));

        var tier4HighScrap = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            SecondaryScrapPct: 65,
            PcafTier1Pct: 0,
            PcafTier2Pct: 0,
            PcafTier3Pct: 0,
            PcafTier4Pct: 100,
            PcafTier5Pct: 0));

        // Unverified PCAF-4 falls back to EU default benchmark regardless of unverified scrap claim
        Assert.Equal(tier4ZeroScrap.CurrentTotalCbamTaxEur, tier4HighScrap.CurrentTotalCbamTaxEur);
        // But Tier-1 counterfactual drops to zero when scrap=65%
        Assert.Equal(0.0, tier4HighScrap.Tier1VerifiedCurrentScrapTaxEur);
    }

    [Fact]
    public void WaterfallDecomposition_MatchesExactStepSavingsFromCurrentToOptimal()
    {
        var result = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2030,
            EuEtsPriceEur: 82.32,
            SecondaryScrapPct: 20,
            PcafTier1Pct: 15,
            PcafTier2Pct: 20,
            PcafTier3Pct: 25,
            PcafTier4Pct: 25,
            PcafTier5Pct: 15));

        Assert.Equal(4, result.Waterfall.Count);
        Assert.Equal(
            Math.Round(result.PcafAuditPenaltyEliminatedEur + result.ScrapDecarbAdditionalSavingsEur, 2),
            result.TotalOptimizationSavingsEur);
    }

    [Fact]
    public void NetZeroScrapThreshold_ComputesExactCutoffIn2026AndNullIn2034()
    {
        var y2026 = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            ReportingYear: 2026));
        var y2034 = _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: "steel",
            ReportingYear: 2034));

        Assert.NotNull(y2026.NetZeroScrapThresholdPct);
        Assert.InRange(y2026.NetZeroScrapThresholdPct!.Value, 46.5, 47.0);
        Assert.Null(y2034.NetZeroScrapThresholdPct);
    }

    [Theory]
    [InlineData(1.00, "A")]
    [InlineData(1.85, "B")]
    [InlineData(2.75, "C")]
    [InlineData(3.55, "D")]
    [InlineData(4.40, "E")]
    public void PcafQualityGrade_MapsWeightedScoreAcrossGradesAToE(double score, string expectedGrade)
    {
        Assert.Equal(expectedGrade, SupplyQualityEngine.ResolvePcafGrade(score));
    }

    [Fact]
    public void QualityAuditDigest_IsDeterministic64CharSha256AndChangesOnShift()
    {
        var req = new SupplyQualityRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            ForeignCarbonPriceEurPerTco2: 0.0,
            SecondaryScrapPct: 15.0,
            PcafTier1Pct: 15,
            PcafTier2Pct: 20,
            PcafTier3Pct: 25,
            PcafTier4Pct: 25,
            PcafTier5Pct: 15);

        var run1 = _engine.Evaluate(req);
        var run2 = _engine.Evaluate(req);
        var runBoosted = _engine.Evaluate(req with { SecondaryScrapPct = 65.0 });

        Assert.Equal(64, run1.QualityAuditDigest.Length);
        Assert.Equal(run1.QualityAuditDigest, run2.QualityAuditDigest);
        Assert.NotEqual(run1.QualityAuditDigest, runBoosted.QualityAuditDigest);
        // Exact bit-for-bit cross-runtime SHA-256 parity with TypeScript cbamEngine.ts
        Assert.Equal("fe4829f42af16d8bf933c1049accd164af3f4982fccb91b2c6e20ac86afca146", run1.QualityAuditDigest);
    }

    [Theory]
    [InlineData("steel", 95.0, 20, 20, 20, 20, 20)]
    [InlineData("aluminium", 90.0, 20, 20, 20, 20, 20)]
    [InlineData("steel", 20.0, 10, 10, 10, 10, 10)]
    [InlineData("steel", 20.0, -5, 25, 25, 25, 30)]
    [InlineData("copper", 20.0, 20, 20, 20, 20, 20)]
    public void Evaluate_RejectsInvalidScrapAndPcafSumInputs(
        string family, double scrap, double t1, double t2, double t3, double t4, double t5)
    {
        Assert.ThrowsAny<ArgumentException>(() => _engine.Evaluate(new SupplyQualityRequest(
            CommodityFamily: family,
            SecondaryScrapPct: scrap,
            PcafTier1Pct: t1,
            PcafTier2Pct: t2,
            PcafTier3Pct: t3,
            PcafTier4Pct: t4,
            PcafTier5Pct: t5)));
    }
}
