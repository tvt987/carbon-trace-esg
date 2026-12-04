using System.Globalization;
using System.Text;
using CarbonTrace.Core.Catalog;
using CarbonTrace.Core.Models;

namespace CarbonTrace.Core.Engines;

public sealed class SupplierBenchmarkEngine
{
    public const double CapeFreightCostMultiplier = 1.28;

    public SupplierBenchmarkResult Benchmark(SupplierBenchmarkRequest request)
    {
        ValidateRequest(request);

        var normalizedFamily = request.CommodityFamily.Trim().ToLowerInvariant();
        var normalizedMode = request.DataReportingMode.Trim().ToLowerInvariant();
        var normalizedRoute = request.MaritimeRoute.Trim().ToLowerInvariant();

        var origins = CommodityCatalog.GetSupplierOriginsForFamily(normalizedFamily);
        var phaseOut = CommodityCatalog.GetPhaseOutForYear(request.ReportingYear);
        var defaultMarkupFactor = CommodityCatalog.GetDefaultMarkupFactor(request.ReportingYear, normalizedMode);

        var speedRatio = request.VesselSpeedKnots / CommodityCatalog.ReferenceSpeedKnots;
        var voyageFuelFactor =
            (CommodityCatalog.PropulsionFractionAtReferenceSpeed * speedRatio * speedRatio) +
            (CommodityCatalog.AuxiliaryHotelFractionAtReferenceSpeed * (1.0 / speedRatio));

        var rawEvaluations = new List<SupplierOriginEvaluation>(origins.Count);

        foreach (var origin in origins)
        {
            var routeDistanceMult = (normalizedRoute == "cape" && origin.UsesSuezCorridor)
                ? CommodityCatalog.CapeRerouteDistanceMultiplier
                : 1.0;
            var routeFreightCostMult = (normalizedRoute == "cape" && origin.UsesSuezCorridor)
                ? CapeFreightCostMultiplier
                : 1.0;

            var effectiveSeaDistanceNm = origin.SeaDistanceNm * routeDistanceMult;
            var seaFreightCostPerTonne = origin.BaseSeaFreightCostEurPerTonne * routeFreightCostMult;
            var seaFreightCo2PerTonne =
                effectiveSeaDistanceNm *
                CommodityCatalog.ReferenceBulkEmissionFactorTco2PerTonneNm *
                voyageFuelFactor;

            var directPerTonne = normalizedMode == "default"
                ? origin.DefaultValueDirect
                : origin.DirectProcessIntensity;

            var effectiveGrid = origin.GridIntensityGCo2PerKwh * (1.0 - (origin.RenewablePpaPct / 100.0));
            var scope2PerTonne = origin.ElectricityMwhPerTonne * effectiveGrid / 1000.0;

            var markedUpDirectTotal = directPerTonne * defaultMarkupFactor * request.Tonnes;
            var freeAllocationAdjustmentTotal =
                origin.EuEtsBenchmark * phaseOut.FreeAllocationRetention * request.Tonnes;

            var grossChargeableEmissions = Math.Max(0.0, markedUpDirectTotal - freeAllocationAdjustmentTotal);
            var grossCbamLiabilityEur = grossChargeableEmissions * request.EuEtsPriceEur;
            var grossCbamPerTonneEur = grossCbamLiabilityEur / request.Tonnes;

            // Resolve domestic carbon price effectively paid in origin jurisdiction (CBAM Art. 9)
            var domesticCarbonPriceEur = origin.IsVietnamOrigin
                ? request.VietnamEtsPriceEurPerTco2
                : origin.IsEeaLinkedEts
                    ? request.EuEtsPriceEur
                    : origin.BaselineDomesticCarbonPriceEur;

            var rawDomesticCarbonPaidEur = grossChargeableEmissions * domesticCarbonPriceEur;
            // Statutory Art. 9 cap: foreign carbon credit deduction cannot exceed gross EU CBAM liability
            var art9CarbonCreditEur = Math.Min(grossCbamLiabilityEur, rawDomesticCarbonPaidEur);
            var isCreditCapped = rawDomesticCarbonPaidEur > grossCbamLiabilityEur && grossCbamLiabilityEur > 0.0;

            var netEuCbamTariffEur = Math.Max(0.0, grossCbamLiabilityEur - art9CarbonCreditEur);
            var netEuCbamPerTonneEur = netEuCbamTariffEur / request.Tonnes;
            var art9CreditPerTonneEur = art9CarbonCreditEur / request.Tonnes;
            var netCertificatesOwed = request.EuEtsPriceEur > 0.0
                ? netEuCbamTariffEur / request.EuEtsPriceEur
                : 0.0;

            var domesticRetentionSharePct = grossCbamLiabilityEur > 0.0
                ? Math.Min(100.0, (art9CarbonCreditEur / grossCbamLiabilityEur) * 100.0)
                : 0.0;

            var cifBaseCostPerTonne = origin.FobPriceEurPerTonne + seaFreightCostPerTonne;
            var totalCarbonBurdenPerTonne = (rawDomesticCarbonPaidEur + netEuCbamTariffEur) / request.Tonnes;
            var totalLandedCostPerTonne = cifBaseCostPerTonne + totalCarbonBurdenPerTonne;
            var totalLandedCostShipment = totalLandedCostPerTonne * request.Tonnes;

            rawEvaluations.Add(new SupplierOriginEvaluation(
                OriginId: origin.OriginId,
                OriginName: origin.OriginName,
                CountryCode: origin.CountryCode,
                CnCode: origin.CnCode,
                ProductionRoute: origin.ProductionRoute,
                PortHub: origin.PortHub,
                IsVietnamOrigin: origin.IsVietnamOrigin,
                IsEeaLinkedEts: origin.IsEeaLinkedEts,
                LandedCostRank: 0,
                DirectPerTonne: Round4(directPerTonne),
                Scope2PerTonne: Round4(scope2PerTonne),
                SeaFreightCo2PerTonne: Round4(seaFreightCo2PerTonne),
                EffectiveSeaDistanceNm: Round2(effectiveSeaDistanceNm),
                FobPriceEurPerTonne: Round2(origin.FobPriceEurPerTonne),
                SeaFreightCostPerTonneEur: Round2(seaFreightCostPerTonne),
                CifBaseCostPerTonneEur: Round2(cifBaseCostPerTonne),
                DomesticCarbonPriceEurPerTco2: Round2(domesticCarbonPriceEur),
                GrossChargeableEmissionsTotal: Round2(grossChargeableEmissions),
                GrossCbamLiabilityEur: Round2(grossCbamLiabilityEur),
                GrossCbamPerTonneEur: Round2(grossCbamPerTonneEur),
                Art9CarbonCreditEur: Round2(art9CarbonCreditEur),
                Art9CreditPerTonneEur: Round2(art9CreditPerTonneEur),
                IsCreditCappedAtGrossCbam: isCreditCapped,
                DomesticCarbonRevenueRetainedEur: Round2(rawDomesticCarbonPaidEur),
                DomesticRetentionShareOfGrossPct: Round2(domesticRetentionSharePct),
                NetCertificatesOwed: Round4(netCertificatesOwed),
                NetEuCbamTariffEur: Round2(netEuCbamTariffEur),
                NetEuCbamPerTonneEur: Round2(netEuCbamPerTonneEur),
                TotalCarbonBurdenPerTonneEur: Round2(totalCarbonBurdenPerTonne),
                TotalLandedCostPerTonneEur: Round2(totalLandedCostPerTonne),
                TotalLandedCostShipmentEur: Round2(totalLandedCostShipment)));
        }

        // Assign deterministic landed-cost rank (1 = cheapest CIF + carbon in Rotterdam)
        var rankMap = rawEvaluations
            .OrderBy(e => e.TotalLandedCostPerTonneEur)
            .ThenBy(e => e.OriginId, StringComparer.Ordinal)
            .Select((e, idx) => (e.OriginId, Rank: idx + 1))
            .ToDictionary(x => x.OriginId, x => x.Rank);

        var rankedEvaluations = rawEvaluations
            .Select(e => e with { LandedCostRank = rankMap[e.OriginId] })
            .ToList();

        var lowestLanded = rankedEvaluations
            .OrderBy(e => e.TotalLandedCostPerTonneEur)
            .ThenBy(e => e.OriginId, StringComparer.Ordinal)
            .First();

        var lowestNetCbam = rankedEvaluations
            .OrderBy(e => e.NetEuCbamPerTonneEur)
            .ThenBy(e => e.OriginId, StringComparer.Ordinal)
            .First();

        var vietnam = rankedEvaluations.Single(e => e.IsVietnamOrigin);
        var india = rankedEvaluations.Single(e => e.OriginId == "india-bf-bof");
        var china = rankedEvaluations.Single(e => e.OriginId == "china-coal");

        var cnCode = origins[0].CnCode;
        var canonicalDigestBuilder = new StringBuilder();
        canonicalDigestBuilder.Append(string.Create(
            CultureInfo.InvariantCulture,
            $"BENCHMARK|{normalizedFamily}|{cnCode}|{request.ReportingYear}|{normalizedMode}|{Round2(request.Tonnes):F2}|{Round2(request.EuEtsPriceEur):F2}|{Round2(request.VietnamEtsPriceEurPerTco2):F2}|{normalizedRoute}|{Round2(request.VesselSpeedKnots):F1}"));

        foreach (var item in rankedEvaluations)
        {
            canonicalDigestBuilder.Append(string.Create(
                CultureInfo.InvariantCulture,
                $"|{item.OriginId}:{item.GrossCbamLiabilityEur:F2}:{item.Art9CarbonCreditEur:F2}:{item.NetEuCbamTariffEur:F2}:{item.TotalLandedCostPerTonneEur:F2}"));
        }

        var auditDigest = DigitalProductPassportEngine.ComputeSha256Hex(canonicalDigestBuilder.ToString());

        return new SupplierBenchmarkResult(
            CommodityFamily: normalizedFamily,
            CnCode: cnCode,
            Tonnes: Round2(request.Tonnes),
            ReportingYear: request.ReportingYear,
            DataReportingMode: normalizedMode,
            EuEtsPriceEur: Round2(request.EuEtsPriceEur),
            VietnamEtsPriceEurPerTco2: Round2(request.VietnamEtsPriceEurPerTco2),
            CbamPhaseOutFactor: Round4(phaseOut.CbamFactor),
            FreeAllocationRetentionFactor: Round4(phaseOut.FreeAllocationRetention),
            DefaultMarkupFactor: Round4(defaultMarkupFactor),
            MaritimeRoute: normalizedRoute,
            VesselSpeedKnots: Round2(request.VesselSpeedKnots),
            Origins: rankedEvaluations,
            LowestLandedCostOriginId: lowestLanded.OriginId,
            LowestLandedCostOriginName: lowestLanded.OriginName,
            LowestLandedCostPerTonneEur: lowestLanded.TotalLandedCostPerTonneEur,
            LowestNetCbamOriginId: lowestNetCbam.OriginId,
            LowestNetCbamOriginName: lowestNetCbam.OriginName,
            LowestNetCbamPerTonneEur: lowestNetCbam.NetEuCbamPerTonneEur,
            VietnamGrossCbamLiabilityEur: vietnam.GrossCbamLiabilityEur,
            VietnamArt9CreditEur: vietnam.Art9CarbonCreditEur,
            VietnamDomesticRevenueRetainedEur: vietnam.DomesticCarbonRevenueRetainedEur,
            VietnamNetEuCbamTariffEur: vietnam.NetEuCbamTariffEur,
            VietnamRetentionShareOfGrossPct: vietnam.DomesticRetentionShareOfGrossPct,
            VietnamCreditCappedAtGrossCbam: vietnam.IsCreditCappedAtGrossCbam,
            VietnamLandedCostRank: vietnam.LandedCostRank,
            VietnamNetCbamSavingsVsIndiaEur: Round2(india.NetEuCbamTariffEur - vietnam.NetEuCbamTariffEur),
            VietnamNetCbamSavingsVsChinaEur: Round2(china.NetEuCbamTariffEur - vietnam.NetEuCbamTariffEur),
            BenchmarkAuditDigest: auditDigest);
    }

    private static void ValidateRequest(SupplierBenchmarkRequest request)
    {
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

        if (request.VietnamEtsPriceEurPerTco2 < 0 || request.VietnamEtsPriceEurPerTco2 > 200)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "vietnamEtsPriceEurPerTco2 must be between 0 and 200 EUR/tCO2e.");
        }

        if (request.VesselSpeedKnots < 10 || request.VesselSpeedKnots > 24)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "vesselSpeedKnots must be between 10 and 24 knots.");
        }

        var normalizedRoute = (request.MaritimeRoute ?? string.Empty).Trim().ToLowerInvariant();
        if (normalizedRoute is not ("suez" or "cape"))
        {
            throw new ArgumentException("maritimeRoute must be 'suez' or 'cape'.", nameof(request));
        }
    }

    private static double Round2(double value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
    private static double Round4(double value) => Math.Round(value, 4, MidpointRounding.AwayFromZero);
}
