using System.Globalization;
using CarbonTrace.Core.Catalog;
using CarbonTrace.Core.Models;

namespace CarbonTrace.Core.Engines;

public sealed class SupplyQualityEngine
{
    public const double SteelPrimaryDirectActual = 1.98;
    public const double SteelPrimaryDefaultBase = 2.21;
    public const double SteelEuEtsBenchmark = 1.328;
    public const double SteelScrapReductionFactor = 0.74;
    public const double SteelMaxScrapPct = 90.0;

    public const double AluminiumPrimaryDirectActual = 1.72;
    public const double AluminiumPrimaryDefaultBase = 2.08;
    public const double AluminiumEuEtsBenchmark = 1.464;
    public const double AluminiumScrapReductionFactor = 0.92;
    public const double AluminiumMaxScrapPct = 85.0;

    public const double TargetOptimalScrapPct = 65.0;
    public const double Tier2AuditUncertaintyBuffer = 1.02;
    public const double Tier5WorstDecileUplift = 1.08;

    public SupplyQualityResult Evaluate(SupplyQualityRequest request)
    {
        var normalizedFamily = ValidateAndNormalize(request);

        var isSteel = normalizedFamily == "steel";
        var cnCode = isSteel ? "7208" : "7601";
        var primaryActual = isSteel ? SteelPrimaryDirectActual : AluminiumPrimaryDirectActual;
        var primaryDefault = isSteel ? SteelPrimaryDefaultBase : AluminiumPrimaryDefaultBase;
        var benchmark = isSteel ? SteelEuEtsBenchmark : AluminiumEuEtsBenchmark;
        var scrapReduction = isSteel ? SteelScrapReductionFactor : AluminiumScrapReductionFactor;
        var maxScrapPct = isSteel ? SteelMaxScrapPct : AluminiumMaxScrapPct;

        var phaseOut = CommodityCatalog.GetPhaseOutForYear(request.ReportingYear);
        var defaultMarkupFactor = CommodityCatalog.GetDefaultMarkupFactor(request.ReportingYear, "default");
        var abroadCreditRatio = Math.Min(1.0, Math.Max(0.0, request.ForeignCarbonPriceEurPerTco2 / request.EuEtsPriceEur));

        var scrapFraction = request.SecondaryScrapPct / 100.0;
        var scrapFactor = 1.0 - (scrapFraction * scrapReduction);
        var activeScrapBlendedDirect = primaryActual * scrapFactor;
        var scrapIntensitySavingsPct = (1.0 - scrapFactor) * 100.0;

        var tierShares = new (int Score, string Code, string Name, string Method, double SharePct, double FallbackPct, double EffectiveIntensity)[]
        {
            (1, "PCAF-1", "Accredited Direct Metering (CEMS)", "VERIFIED_ACTUAL", request.PcafTier1Pct, 0.0, activeScrapBlendedDirect),
            (2, "PCAF-2", "Audited Facility Activity Invoices", "AUDITED_ACTIVITY", request.PcafTier2Pct, 0.0, activeScrapBlendedDirect * Tier2AuditUncertaintyBuffer),
            (3, "PCAF-3", "Physical Activity Proxy (50/50 Split)", "HYBRID_50_DEFAULT", request.PcafTier3Pct, 50.0, (0.50 * activeScrapBlendedDirect) + (0.50 * primaryDefault * defaultMarkupFactor)),
            (4, "PCAF-4", "Spend-Based Sector Proxy (Unverified)", "DEFAULT_MARKUP", request.PcafTier4Pct, 100.0, primaryDefault * defaultMarkupFactor),
            (5, "PCAF-5", "Missing Telemetry Worst-Decile Proxy", "DEFAULT_WORST_DECILE", request.PcafTier5Pct, 100.0, primaryDefault * Tier5WorstDecileUplift * defaultMarkupFactor)
        };

        var tiers = new List<PcafTierEvaluation>(5);
        var weightedPcafScore = 0.0;
        var unverifiedDefaultExposurePct = 0.0;
        var currentWeightedIntensity = 0.0;
        var currentTotalCertificates = 0.0;
        var currentTotalTaxEur = 0.0;
        var totalPunitiveSurchargeEur = 0.0;

        foreach (var t in tierShares)
        {
            var weight = t.SharePct / 100.0;
            var tierTonnes = request.Tonnes * weight;
            var tierEmissions = t.EffectiveIntensity * tierTonnes;
            var tierFreeAlloc = benchmark * phaseOut.FreeAllocationRetention * tierTonnes;
            var tierGrossChargeable = Math.Max(0.0, tierEmissions - tierFreeAlloc);
            var tierCerts = tierGrossChargeable * (1.0 - abroadCreditRatio);
            var tierTax = tierCerts * request.EuEtsPriceEur;

            var tier1RefChargeable = Math.Max(0.0, (activeScrapBlendedDirect * tierTonnes) - tierFreeAlloc);
            var tier1RefTax = tier1RefChargeable * (1.0 - abroadCreditRatio) * request.EuEtsPriceEur;
            var tierSurcharge = Math.Max(0.0, tierTax - tier1RefTax);

            weightedPcafScore += t.Score * weight;
            unverifiedDefaultExposurePct += t.SharePct * (t.FallbackPct / 100.0);
            currentWeightedIntensity += t.EffectiveIntensity * weight;
            currentTotalCertificates += tierCerts;
            currentTotalTaxEur += tierTax;
            totalPunitiveSurchargeEur += tierSurcharge;

            tiers.Add(new PcafTierEvaluation(
                TierScore: t.Score,
                TierCode: t.Code,
                TierName: t.Name,
                Methodology: t.Method,
                BomSharePct: Round2(t.SharePct),
                Tonnes: Round2(tierTonnes),
                DefaultFallbackSharePct: Round2(t.FallbackPct),
                EffectiveIntensityPerTonne: Round4(t.EffectiveIntensity),
                TierEmissionsTotal: Round2(tierEmissions),
                TierFreeAllocationTotal: Round2(tierFreeAlloc),
                TierCertificatesOwed: Round4(tierCerts),
                TierCbamTaxEur: Round2(tierTax),
                TierPunitiveSurchargeEur: Round2(tierSurcharge)));
        }

        // Waterfall Benchmark States
        var worstDefaultVirginIntensity = primaryDefault * defaultMarkupFactor;
        var worstDefaultVirginTax = ComputeUniformTax(
            worstDefaultVirginIntensity,
            benchmark,
            phaseOut.FreeAllocationRetention,
            request.Tonnes,
            abroadCreditRatio,
            request.EuEtsPriceEur);

        var tier1CurrentScrapTax = ComputeUniformTax(
            activeScrapBlendedDirect,
            benchmark,
            phaseOut.FreeAllocationRetention,
            request.Tonnes,
            abroadCreditRatio,
            request.EuEtsPriceEur);

        var optimalScrapFactor = 1.0 - ((TargetOptimalScrapPct / 100.0) * scrapReduction);
        var optimalTier1Scrap65Intensity = primaryActual * optimalScrapFactor;
        var optimalTier1Scrap65Tax = ComputeUniformTax(
            optimalTier1Scrap65Intensity,
            benchmark,
            phaseOut.FreeAllocationRetention,
            request.Tonnes,
            abroadCreditRatio,
            request.EuEtsPriceEur);

        var pcafPenaltyEliminated = Math.Max(0.0, currentTotalTaxEur - tier1CurrentScrapTax);
        var scrapAdditionalSavings = Math.Max(0.0, tier1CurrentScrapTax - optimalTier1Scrap65Tax);
        var totalOptimizationSavings = Math.Max(0.0, currentTotalTaxEur - optimalTier1Scrap65Tax);

        // Exact scrap percentage at which Tier-1 verified intensity reaches <= FreeAlloc retention threshold (0 EUR CBAM)
        var freeAllocPerTonne = benchmark * phaseOut.FreeAllocationRetention;
        double? netZeroScrapThresholdPct = null;
        if (freeAllocPerTonne >= primaryActual)
        {
            netZeroScrapThresholdPct = 0.0;
        }
        else
        {
            var requiredScrapPct = ((1.0 - (freeAllocPerTonne / primaryActual)) / scrapReduction) * 100.0;
            if (requiredScrapPct <= maxScrapPct)
            {
                netZeroScrapThresholdPct = Round2(Math.Max(0.0, requiredScrapPct));
            }
        }

        var waterfall = new List<SupplyQualityWaterfallStep>
        {
            new(
                StepId: "baseline_default_virgin",
                Label: "Unverified Virgin Default (PCAF-4, 0% Scrap)",
                TaxEur: Round2(worstDefaultVirginTax),
                TaxPerTonneEur: Round2(worstDefaultVirginTax / request.Tonnes),
                DeltaFromPreviousEur: 0.0,
                EffectiveIntensityPerTonne: Round4(worstDefaultVirginIntensity)),
            new(
                StepId: "current_bom",
                Label: "Current Supplier BOM Mix",
                TaxEur: Round2(currentTotalTaxEur),
                TaxPerTonneEur: Round2(currentTotalTaxEur / request.Tonnes),
                DeltaFromPreviousEur: Round2(currentTotalTaxEur - worstDefaultVirginTax),
                EffectiveIntensityPerTonne: Round4(currentWeightedIntensity)),
            new(
                StepId: "tier1_verified",
                Label: "100% PCAF-1 Accredited Meters",
                TaxEur: Round2(tier1CurrentScrapTax),
                TaxPerTonneEur: Round2(tier1CurrentScrapTax / request.Tonnes),
                DeltaFromPreviousEur: Round2(tier1CurrentScrapTax - currentTotalTaxEur),
                EffectiveIntensityPerTonne: Round4(activeScrapBlendedDirect)),
            new(
                StepId: "optimal_tier1_scrap65",
                Label: "PCAF-1 Meters + 65% Recycled Scrap",
                TaxEur: Round2(optimalTier1Scrap65Tax),
                TaxPerTonneEur: Round2(optimalTier1Scrap65Tax / request.Tonnes),
                DeltaFromPreviousEur: Round2(optimalTier1Scrap65Tax - tier1CurrentScrapTax),
                EffectiveIntensityPerTonne: Round4(optimalTier1Scrap65Intensity))
        };

        var roundedWeightedPcaf = Round2(weightedPcafScore);
        var roundedCurrentTax = Round2(currentTotalTaxEur);
        var roundedTier1Tax = Round2(tier1CurrentScrapTax);
        var roundedOptimalTax = Round2(optimalTier1Scrap65Tax);

        var canonical = string.Create(
            CultureInfo.InvariantCulture,
            $"PCAF_SCRAP|{normalizedFamily}|{cnCode}|{request.ReportingYear}|{Round2(request.Tonnes):F2}|{Round2(request.EuEtsPriceEur):F2}|{Round2(request.ForeignCarbonPriceEurPerTco2):F2}|{Round2(request.SecondaryScrapPct):F1}|{Round2(request.PcafTier1Pct):F1}:{Round2(request.PcafTier2Pct):F1}:{Round2(request.PcafTier3Pct):F1}:{Round2(request.PcafTier4Pct):F1}:{Round2(request.PcafTier5Pct):F1}|{roundedWeightedPcaf:F2}|{roundedCurrentTax:F2}|{roundedTier1Tax:F2}|{roundedOptimalTax:F2}");

        var auditDigest = DigitalProductPassportEngine.ComputeSha256Hex(canonical);

        return new SupplyQualityResult(
            CommodityFamily: normalizedFamily,
            CnCode: cnCode,
            Tonnes: Round2(request.Tonnes),
            ReportingYear: request.ReportingYear,
            EuEtsPriceEur: Round2(request.EuEtsPriceEur),
            ForeignCarbonPriceEurPerTco2: Round2(request.ForeignCarbonPriceEurPerTco2),
            CbamPhaseOutFactor: Round4(phaseOut.CbamFactor),
            FreeAllocationRetentionFactor: Round4(phaseOut.FreeAllocationRetention),
            DefaultMarkupFactor: Round4(defaultMarkupFactor),
            DefaultMarkupPenaltyPct: Round2((defaultMarkupFactor - 1.0) * 100.0),
            SecondaryScrapPct: Round2(request.SecondaryScrapPct),
            MaxScrapPct: maxScrapPct,
            ScrapEmissionReductionFactorPct: Round2(scrapReduction * 100.0),
            PrimaryVirginDirectPerTonne: Round4(primaryActual),
            ActiveScrapBlendedDirectPerTonne: Round4(activeScrapBlendedDirect),
            ScrapIntensitySavingsPct: Round2(scrapIntensitySavingsPct),
            WeightedPcafScore: roundedWeightedPcaf,
            PcafQualityGrade: ResolvePcafGrade(weightedPcafScore),
            UnverifiedDefaultExposurePct: Round2(unverifiedDefaultExposurePct),
            CurrentWeightedIntensityPerTonne: Round4(currentWeightedIntensity),
            CurrentTotalCertificatesOwed: Round4(currentTotalCertificates),
            CurrentTotalCbamTaxEur: roundedCurrentTax,
            CurrentCbamTaxPerTonneEur: Round2(currentTotalTaxEur / request.Tonnes),
            TotalPcafPunitiveSurchargeEur: Round2(totalPunitiveSurchargeEur),
            WorstCaseDefaultVirginTaxEur: Round2(worstDefaultVirginTax),
            Tier1VerifiedCurrentScrapTaxEur: roundedTier1Tax,
            PcafAuditPenaltyEliminatedEur: Round2(pcafPenaltyEliminated),
            OptimalTier1Scrap65TaxEur: roundedOptimalTax,
            ScrapDecarbAdditionalSavingsEur: Round2(scrapAdditionalSavings),
            TotalOptimizationSavingsEur: Round2(totalOptimizationSavings),
            NetZeroScrapThresholdPct: netZeroScrapThresholdPct,
            Tiers: tiers,
            Waterfall: waterfall,
            QualityAuditDigest: auditDigest);
    }

    public static string ResolvePcafGrade(double weightedPcafScore)
    {
        return weightedPcafScore switch
        {
            <= 1.40 => "A",
            <= 2.20 => "B",
            <= 3.00 => "C",
            <= 3.80 => "D",
            _ => "E"
        };
    }

    private static double ComputeUniformTax(
        double intensityPerTonne,
        double benchmark,
        double freeAllocRetention,
        double tonnes,
        double abroadCreditRatio,
        double euEtsPriceEur)
    {
        var emissions = intensityPerTonne * tonnes;
        var freeAlloc = benchmark * freeAllocRetention * tonnes;
        var chargeable = Math.Max(0.0, emissions - freeAlloc);
        var certs = chargeable * (1.0 - abroadCreditRatio);
        return certs * euEtsPriceEur;
    }

    private static string ValidateAndNormalize(SupplyQualityRequest request)
    {
        var family = (request.CommodityFamily ?? string.Empty).Trim().ToLowerInvariant();
        if (family is not ("steel" or "aluminium"))
        {
            throw new ArgumentException("commodityFamily must be 'steel' or 'aluminium'.", nameof(request));
        }

        if (request.Tonnes <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "tonnes must be greater than zero.");
        }

        if (request.ReportingYear < 2026 || request.ReportingYear > 2034)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "reportingYear must be between 2026 and 2034.");
        }

        if (request.EuEtsPriceEur < 50 || request.EuEtsPriceEur > 160)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "euEtsPriceEur must be between 50 and 160 EUR/tCO2e.");
        }

        if (request.ForeignCarbonPriceEurPerTco2 < 0 || request.ForeignCarbonPriceEurPerTco2 > 200)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "foreignCarbonPriceEurPerTco2 must be between 0 and 200 EUR/tCO2e.");
        }

        var maxScrap = family == "steel" ? SteelMaxScrapPct : AluminiumMaxScrapPct;
        if (request.SecondaryScrapPct < 0 || request.SecondaryScrapPct > maxScrap)
        {
            throw new ArgumentOutOfRangeException(
                nameof(request),
                $"secondaryScrapPct must be between 0 and {maxScrap}% for {family}.");
        }

        var tiers = new[]
        {
            request.PcafTier1Pct,
            request.PcafTier2Pct,
            request.PcafTier3Pct,
            request.PcafTier4Pct,
            request.PcafTier5Pct
        };

        if (tiers.Any(v => v < 0 || v > 100))
        {
            throw new ArgumentOutOfRangeException(nameof(request), "Each PCAF tier share must be between 0 and 100%.");
        }

        var sum = tiers.Sum();
        if (Math.Abs(sum - 100.0) > 0.05)
        {
            throw new ArgumentException(
                $"PCAF tier shares must sum to 100.0% (received {sum:F2}%).",
                nameof(request));
        }

        return family;
    }

    private static double Round2(double value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
    private static double Round4(double value) => Math.Round(value, 4, MidpointRounding.AwayFromZero);
}
