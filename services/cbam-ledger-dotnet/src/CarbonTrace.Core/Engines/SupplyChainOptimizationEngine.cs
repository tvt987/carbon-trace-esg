using CarbonTrace.Core.Models;

namespace CarbonTrace.Core.Engines;

public sealed class SupplyChainOptimizationEngine(CbamCalculationEngine cbamEngine)
{
    public SupplyChainOptimizationResult Optimize(SupplyChainOptimizationRequest request)
    {
        var baseline = cbamEngine.Calculate(new CbamCalculationRequest(
            CommodityId: request.CommodityId,
            Tonnes: request.Tonnes,
            ReportingYear: request.ReportingYear,
            DataReportingMode: "actual",
            EuEtsQuarter: "CUSTOM",
            EuEtsPriceEur: request.EuEtsPriceEur,
            RenewablePpaPct: request.CurrentRenewablePpaPct,
            GridIntensityGCo2PerKwh: null,
            ForeignCarbonPriceEurPerTco2: request.ForeignCarbonPriceEurPerTco2,
            VesselSpeedKnots: request.CurrentSpeedKnots,
            MaritimeRoute: request.MaritimeRoute,
            IncludeIndirectOverride: false));

        var optimized = cbamEngine.Calculate(new CbamCalculationRequest(
            CommodityId: request.CommodityId,
            Tonnes: request.Tonnes,
            ReportingYear: request.ReportingYear,
            DataReportingMode: "actual",
            EuEtsQuarter: "CUSTOM",
            EuEtsPriceEur: request.EuEtsPriceEur,
            RenewablePpaPct: request.TargetRenewablePpaPct,
            GridIntensityGCo2PerKwh: null,
            ForeignCarbonPriceEurPerTco2: request.ForeignCarbonPriceEurPerTco2,
            VesselSpeedKnots: request.TargetSpeedKnots,
            MaritimeRoute: request.MaritimeRoute,
            IncludeIndirectOverride: false));

        var baselineSeaTotal = baseline.SeaFreightPerTonne * baseline.Tonnes;
        var optimizedSeaTotal = optimized.SeaFreightPerTonne * optimized.Tonnes;
        var seaSaved = baselineSeaTotal - optimizedSeaTotal;
        var seaReductionPct = baselineSeaTotal > 0 ? (seaSaved / baselineSeaTotal) * 100.0 : 0.0;

        var scope2Saved = baseline.Scope2Total - optimized.Scope2Total;
        var totalSaved = baseline.TotalCradleToBorderTotal - optimized.TotalCradleToBorderTotal;
        var totalReductionPct = baseline.TotalCradleToBorderTotal > 0
            ? (totalSaved / baseline.TotalCradleToBorderTotal) * 100.0
            : 0.0;

        var cbamTaxSaved = baseline.TotalCbamTaxEur - optimized.TotalCbamTaxEur;
        var transitDaysDelta = optimized.TransitDays - baseline.TransitDays;

        return new SupplyChainOptimizationResult(
            Baseline: baseline,
            Optimized: optimized,
            SeaFreightCo2SavedTonnes: Math.Round(seaSaved, 2, MidpointRounding.AwayFromZero),
            SeaFreightReductionPct: Math.Round(seaReductionPct, 2, MidpointRounding.AwayFromZero),
            TransitDaysDelta: Math.Round(transitDaysDelta, 2, MidpointRounding.AwayFromZero),
            Scope2Co2SavedTonnes: Math.Round(scope2Saved, 2, MidpointRounding.AwayFromZero),
            TotalCradleToBorderSavedTonnes: Math.Round(totalSaved, 2, MidpointRounding.AwayFromZero),
            TotalCradleToBorderReductionPct: Math.Round(totalReductionPct, 2, MidpointRounding.AwayFromZero),
            CbamTaxSavedEur: Math.Round(cbamTaxSaved, 2, MidpointRounding.AwayFromZero),
            ImoCiiBaselineRating: baseline.ImoCiiRating,
            ImoCiiOptimizedRating: optimized.ImoCiiRating);
    }
}
