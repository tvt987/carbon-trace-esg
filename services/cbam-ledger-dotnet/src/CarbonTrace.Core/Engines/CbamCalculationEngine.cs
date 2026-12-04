using CarbonTrace.Core.Catalog;
using CarbonTrace.Core.Models;

namespace CarbonTrace.Core.Engines;

public sealed class CbamCalculationEngine
{
    public CbamCalculationResult Calculate(CbamCalculationRequest request)
    {
        ValidateRequest(request);

        var profile = CommodityCatalog.GetRequired(request.CommodityId);
        var phaseOut = CommodityCatalog.GetPhaseOutForYear(request.ReportingYear);
        var normalizedMode = request.DataReportingMode.Trim().ToLowerInvariant();
        var normalizedRoute = request.MaritimeRoute.Trim().ToLowerInvariant();
        var defaultMarkupFactor = CommodityCatalog.GetDefaultMarkupFactor(request.ReportingYear, normalizedMode);
        var euEtsPriceEur = CommodityCatalog.ResolveEuEtsPrice(request.EuEtsQuarter, request.EuEtsPriceEur);

        var gridIntensity = request.GridIntensityGCo2PerKwh ?? profile.GridIntensityGCo2PerKwh;
        var directPerTonne = normalizedMode == "default"
            ? profile.DefaultValueDirect
            : profile.DirectProcessIntensity;

        var effectiveGridIntensity = gridIntensity * (1.0 - (request.RenewablePpaPct / 100.0));
        var scope2PerTonne = profile.ElectricityMwhPerTonne * effectiveGridIntensity / 1000.0;
        var indirectApplicable = profile.IndirectCoveredByCbam || request.IncludeIndirectOverride;
        var applicableIndirectPerTonne = indirectApplicable ? scope2PerTonne : 0.0;

        // Maritime Scope 3: IMO CII cubic speed-power law
        var routeMultiplier = normalizedRoute == "cape"
            ? CommodityCatalog.CapeRerouteDistanceMultiplier
            : 1.0;
        var effectiveSeaDistanceNm = profile.SeaDistanceNm * routeMultiplier;
        var speedRatio = request.VesselSpeedKnots / CommodityCatalog.ReferenceSpeedKnots;
        var voyageFuelFactor =
            (CommodityCatalog.PropulsionFractionAtReferenceSpeed * speedRatio * speedRatio) +
            (CommodityCatalog.AuxiliaryHotelFractionAtReferenceSpeed * (1.0 / speedRatio));
        var bunkerCo2SavingsPctVs20Kn = (1.0 - voyageFuelFactor) * 100.0;
        var seaFreightPerTonne =
            effectiveSeaDistanceNm *
            CommodityCatalog.ReferenceBulkEmissionFactorTco2PerTonneNm *
            voyageFuelFactor;
        var transitDays = effectiveSeaDistanceNm / (request.VesselSpeedKnots * 24.0);
        var imoCiiRating = ResolveImoCiiRating(voyageFuelFactor);

        var upstreamOrePerTonne = profile.UpstreamOreIntensity;
        var portClearancePerTonne = CommodityCatalog.PortClearanceEmissionsPerTonne;
        var totalCradleToBorderPerTonne =
            directPerTonne +
            scope2PerTonne +
            upstreamOrePerTonne +
            seaFreightPerTonne +
            portClearancePerTonne;

        // Statutory CBAM Liability Formula:
        // CertificatesOwed = max(0, (DirectEmissions + ApplicableIndirectEmissions) * DefaultMarkupFactor
        //                           - FreeAllocationAdjustment
        //                           - CarbonPricePaidAbroadCredit)
        var directEmissionsTotal = directPerTonne * request.Tonnes;
        var scope2ElectricityTotal = scope2PerTonne * request.Tonnes;
        var applicableIndirectTotal = applicableIndirectPerTonne * request.Tonnes;

        var markedUpEmissionsTotal = (directEmissionsTotal + applicableIndirectTotal) * defaultMarkupFactor;
        var freeAllocationAdjustmentTotal =
            profile.EuEtsBenchmark * phaseOut.FreeAllocationRetention * request.Tonnes;

        var preCreditChargeableCertificates = Math.Max(0.0, markedUpEmissionsTotal - freeAllocationAdjustmentTotal);
        var effectiveAbroadRatio = Math.Min(1.0, Math.Max(0.0, request.ForeignCarbonPriceEurPerTco2 / euEtsPriceEur));
        var carbonPricePaidAbroadCreditTotal = preCreditChargeableCertificates * effectiveAbroadRatio;

        var certificatesOwed = Math.Max(
            0.0,
            markedUpEmissionsTotal - freeAllocationAdjustmentTotal - carbonPricePaidAbroadCreditTotal);

        var totalCbamTaxEur = certificatesOwed * euEtsPriceEur;
        var cbamTaxPerTonneEur = totalCbamTaxEur / request.Tonnes;

        // Calculate counterfactual Verified Actuals tax to expose exact EUR cost of Default Values penalty
        var defaultValuePenaltyCostEur = 0.0;
        if (normalizedMode == "default")
        {
            var actualResult = Calculate(request with { DataReportingMode = "actual" });
            defaultValuePenaltyCostEur = Math.Max(0.0, totalCbamTaxEur - actualResult.TotalCbamTaxEur);
        }

        var scope1Total = directEmissionsTotal;
        var scope2Total = scope2ElectricityTotal;
        var scope3Total = (upstreamOrePerTonne + seaFreightPerTonne + portClearancePerTonne) * request.Tonnes;
        var totalCradleToBorderTotal = scope1Total + scope2Total + scope3Total;

        return new CbamCalculationResult(
            CommodityId: profile.Id,
            CommodityName: profile.Name,
            CnCode: profile.CnCode,
            Sector: profile.Sector,
            ProductionRoute: profile.ProductionRoute,
            OriginCountry: profile.OriginCountry,
            Tonnes: Round2(request.Tonnes),
            ReportingYear: request.ReportingYear,
            DataReportingMode: normalizedMode,
            EuEtsQuarter: request.EuEtsQuarter.ToUpperInvariant(),
            EuEtsPriceEur: Round2(euEtsPriceEur),
            DefaultMarkupFactor: Round4(defaultMarkupFactor),
            DefaultMarkupPenaltyPct: Round2((defaultMarkupFactor - 1.0) * 100.0),
            CbamPhaseOutFactor: Round4(phaseOut.CbamFactor),
            FreeAllocationRetentionFactor: Round4(phaseOut.FreeAllocationRetention),
            IndirectEmissionsApplicable: indirectApplicable,
            DirectPerTonne: Round4(directPerTonne),
            Scope2ElectricityPerTonne: Round4(scope2PerTonne),
            ApplicableIndirectPerTonne: Round4(applicableIndirectPerTonne),
            UpstreamOrePerTonne: Round4(upstreamOrePerTonne),
            SeaFreightPerTonne: Round4(seaFreightPerTonne),
            PortClearancePerTonne: Round4(portClearancePerTonne),
            TotalCradleToBorderPerTonne: Round4(totalCradleToBorderPerTonne),
            DirectEmissionsTotal: Round2(directEmissionsTotal),
            Scope2ElectricityTotal: Round2(scope2ElectricityTotal),
            ApplicableIndirectTotal: Round2(applicableIndirectTotal),
            MarkedUpEmissionsTotal: Round2(markedUpEmissionsTotal),
            FreeAllocationAdjustmentTotal: Round2(freeAllocationAdjustmentTotal),
            CarbonPricePaidAbroadCreditTotal: Round2(carbonPricePaidAbroadCreditTotal),
            CertificatesOwed: Round4(certificatesOwed),
            TotalCbamTaxEur: Round2(totalCbamTaxEur),
            CbamTaxPerTonneEur: Round2(cbamTaxPerTonneEur),
            DefaultValuePenaltyCostEur: Round2(defaultValuePenaltyCostEur),
            Scope1Total: Round2(scope1Total),
            Scope2Total: Round2(scope2Total),
            Scope3Total: Round2(scope3Total),
            TotalCradleToBorderTotal: Round2(totalCradleToBorderTotal),
            MaritimeRoute: normalizedRoute,
            EffectiveSeaDistanceNm: Round2(effectiveSeaDistanceNm),
            VesselSpeedKnots: Round2(request.VesselSpeedKnots),
            TransitDays: Round2(transitDays),
            VoyageFuelFactor: Round4(voyageFuelFactor),
            BunkerCo2SavingsPctVs20Kn: Round2(bunkerCo2SavingsPctVs20Kn),
            ImoCiiRating: imoCiiRating);
    }

    public PhaseOutForecastResult ForecastPhaseOut(PhaseOutForecastRequest request)
    {
        if (request.AnnualTonnes <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "annualTonnes must be greater than zero.");
        }

        if (request.BaseEuEtsPriceEur < 50 || request.BaseEuEtsPriceEur > 160)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "baseEuEtsPriceEur must be between 50 and 160 EUR/tCO2e.");
        }

        if (request.EtsAnnualEscalationPct < 0 || request.EtsAnnualEscalationPct > 25)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "etsAnnualEscalationPct must be between 0 and 25%.");
        }

        var baselineProfile = CommodityCatalog.GetRequired(request.CommodityId);
        var greenProfile = CommodityCatalog.GetRequired(baselineProfile.GreenCounterpartId);
        var greenComparisonName = baselineProfile.Id switch
        {
            "cement-clinker" => "Low-Carbon CCUS + Calcined Clay Clinker",
            "ammonia-fertilizer" => "Green Electrolytic H2 Ammonia",
            _ => greenProfile.Name
        };

        var capexPerTonne = request.CapexEurPerAnnualTonne ?? baselineProfile.CapexGreenUpgradeEurPerTonneYear;
        var estimatedCapex = capexPerTonne * request.AnnualTonnes;

        var projections = new List<PhaseOutYearProjection>(CommodityCatalog.PhaseOutSchedule.Count);
        var cumulativeSavingsVsVerified = 0.0;
        var cumulativeSavingsVsDefault = 0.0;
        var totalBauDefault = 0.0;
        var totalBauVerified = 0.0;
        var totalGreen = 0.0;
        int? paybackYearVsVerified = null;
        int? paybackYearVsDefault = null;

        for (var i = 0; i < CommodityCatalog.PhaseOutSchedule.Count; i++)
        {
            var entry = CommodityCatalog.PhaseOutSchedule[i];
            var projectedEtsPrice = request.BaseEuEtsPriceEur * Math.Pow(1.0 + (request.EtsAnnualEscalationPct / 100.0), i);

            var bauDefault = CalculateTaxForYear(
                baselineProfile,
                baselineProfile.DefaultValueDirect,
                entry,
                entry.DefaultMarkupFactor,
                request.AnnualTonnes,
                projectedEtsPrice,
                request.RenewablePpaPct,
                request.ForeignCarbonPriceEurPerTco2);

            var bauVerified = CalculateTaxForYear(
                baselineProfile,
                baselineProfile.DirectProcessIntensity,
                entry,
                1.00,
                request.AnnualTonnes,
                projectedEtsPrice,
                request.RenewablePpaPct,
                request.ForeignCarbonPriceEurPerTco2);

            var greenDirectIntensity = GetGreenDecarbonizedDirectIntensity(baselineProfile, greenProfile);
            var greenTax = CalculateTaxForYear(
                greenProfile,
                greenDirectIntensity,
                entry,
                1.00,
                request.AnnualTonnes,
                projectedEtsPrice,
                request.GreenRenewablePpaPct,
                request.ForeignCarbonPriceEurPerTco2);

            var annualSavingsVsVerified = Math.Max(0.0, bauVerified - greenTax);
            var annualSavingsVsDefault = Math.Max(0.0, bauDefault - greenTax);

            cumulativeSavingsVsVerified += annualSavingsVsVerified;
            cumulativeSavingsVsDefault += annualSavingsVsDefault;

            if (paybackYearVsVerified is null && estimatedCapex > 0 && cumulativeSavingsVsVerified >= estimatedCapex)
            {
                paybackYearVsVerified = entry.Year;
            }

            if (paybackYearVsDefault is null && estimatedCapex > 0 && cumulativeSavingsVsDefault >= estimatedCapex)
            {
                paybackYearVsDefault = entry.Year;
            }

            totalBauDefault += bauDefault;
            totalBauVerified += bauVerified;
            totalGreen += greenTax;

            projections.Add(new PhaseOutYearProjection(
                Year: entry.Year,
                CbamFactor: Round4(entry.CbamFactor),
                FreeAllocationRetention: Round4(entry.FreeAllocationRetention),
                DefaultMarkupFactor: Round4(entry.DefaultMarkupFactor),
                ProjectedEuEtsPriceEur: Round2(projectedEtsPrice),
                BauDefaultTaxEur: Round2(bauDefault),
                BauVerifiedTaxEur: Round2(bauVerified),
                GreenRouteTaxEur: Round2(greenTax),
                AnnualSavingsVsVerifiedEur: Round2(annualSavingsVsVerified),
                AnnualSavingsVsDefaultEur: Round2(annualSavingsVsDefault),
                CumulativeSavingsVsVerifiedEur: Round2(cumulativeSavingsVsVerified),
                CumulativeSavingsVsDefaultEur: Round2(cumulativeSavingsVsDefault)));
        }

        var roiVsVerified = estimatedCapex > 0
            ? ((cumulativeSavingsVsVerified - estimatedCapex) / estimatedCapex) * 100.0
            : 0.0;
        var roiVsDefault = estimatedCapex > 0
            ? ((cumulativeSavingsVsDefault - estimatedCapex) / estimatedCapex) * 100.0
            : 0.0;

        return new PhaseOutForecastResult(
            CommodityId: baselineProfile.Id,
            CommodityName: baselineProfile.Name,
            GreenComparisonCommodityId: greenProfile.Id,
            GreenComparisonName: greenComparisonName,
            AnnualTonnes: Round2(request.AnnualTonnes),
            Years: projections,
            TotalBauDefaultTaxEur: Round2(totalBauDefault),
            TotalBauVerifiedTaxEur: Round2(totalBauVerified),
            TotalGreenRouteTaxEur: Round2(totalGreen),
            TotalNineYearSavingsVsVerifiedEur: Round2(cumulativeSavingsVsVerified),
            TotalNineYearSavingsVsDefaultEur: Round2(cumulativeSavingsVsDefault),
            EstimatedGreenCapexEur: Round2(estimatedCapex),
            PaybackYearVsVerified: paybackYearVsVerified,
            PaybackYearVsDefault: paybackYearVsDefault,
            NineYearRoiPctVsVerified: Round2(roiVsVerified),
            NineYearRoiPctVsDefault: Round2(roiVsDefault));
    }

    private static double GetGreenDecarbonizedDirectIntensity(CommodityProfile baseline, CommodityProfile greenProfile)
    {
        return baseline.Id switch
        {
            "cement-clinker" => 0.48,
            "ammonia-fertilizer" => 0.28,
            _ => greenProfile.DirectProcessIntensity
        };
    }

    private static double CalculateTaxForYear(
        CommodityProfile profile,
        double directPerTonne,
        PhaseOutYearFactor phaseOut,
        double markupFactor,
        double tonnes,
        double euEtsPriceEur,
        double renewablePpaPct,
        double foreignCarbonPriceEur)
    {
        var effectiveGrid = profile.GridIntensityGCo2PerKwh * (1.0 - (renewablePpaPct / 100.0));
        var scope2PerTonne = profile.ElectricityMwhPerTonne * effectiveGrid / 1000.0;
        var applicableIndirect = profile.IndirectCoveredByCbam ? scope2PerTonne : 0.0;

        var markedUpTotal = (directPerTonne + applicableIndirect) * markupFactor * tonnes;
        var freeAllocTotal = profile.EuEtsBenchmark * phaseOut.FreeAllocationRetention * tonnes;
        var preCredit = Math.Max(0.0, markedUpTotal - freeAllocTotal);
        var abroadRatio = Math.Min(1.0, Math.Max(0.0, foreignCarbonPriceEur / euEtsPriceEur));
        var creditTotal = preCredit * abroadRatio;
        var certificatesOwed = Math.Max(0.0, markedUpTotal - freeAllocTotal - creditTotal);

        return certificatesOwed * euEtsPriceEur;
    }

    public static string ResolveImoCiiRating(double voyageFuelFactor)
    {
        return voyageFuelFactor switch
        {
            <= 0.62 => "A",
            <= 0.78 => "B",
            <= 0.96 => "C",
            <= 1.12 => "D",
            _ => "E"
        };
    }

    private static void ValidateRequest(CbamCalculationRequest request)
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

        if (request.RenewablePpaPct < 0 || request.RenewablePpaPct > 100)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "renewablePpaPct must be between 0 and 100.");
        }

        if (request.ForeignCarbonPriceEurPerTco2 < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "foreignCarbonPriceEurPerTco2 cannot be negative.");
        }

        if (request.VesselSpeedKnots < 10 || request.VesselSpeedKnots > 24)
        {
            throw new ArgumentOutOfRangeException(nameof(request), "vesselSpeedKnots must be between 10 and 24 knots.");
        }

        var normalizedRoute = request.MaritimeRoute.Trim().ToLowerInvariant();
        if (normalizedRoute is not ("suez" or "cape"))
        {
            throw new ArgumentException("maritimeRoute must be 'suez' or 'cape'.", nameof(request));
        }
    }

    private static double Round2(double value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
    private static double Round4(double value) => Math.Round(value, 4, MidpointRounding.AwayFromZero);
}
