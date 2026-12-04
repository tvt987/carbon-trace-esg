using CarbonTrace.Core.Catalog;
using CarbonTrace.Core.Engines;
using CarbonTrace.Core.Models;

namespace CarbonTrace.Tests;

public sealed class CbamCalculationEngineTests
{
    private readonly CbamCalculationEngine _engine = new();

    [Theory]
    [InlineData(2026, 1.10, 10.0)]
    [InlineData(2027, 1.20, 20.0)]
    [InlineData(2028, 1.30, 30.0)]
    [InlineData(2030, 1.30, 30.0)]
    [InlineData(2034, 1.30, 30.0)]
    public void DefaultValues_AppliesPunitiveStatutoryMarkupPerIr20261740(
        int year, double expectedMarkup, double expectedPenaltyPct)
    {
        var result = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: year,
            DataReportingMode: "default",
            EuEtsQuarter: "Q1_2026",
            EuEtsPriceEur: 75.36));

        Assert.Equal(expectedMarkup, result.DefaultMarkupFactor);
        Assert.Equal(expectedPenaltyPct, result.DefaultMarkupPenaltyPct);
        Assert.True(result.DefaultValuePenaltyCostEur > 0);
    }

    [Fact]
    public void ActualVerifiedData_HasZeroDefaultMarkupAndLowerTaxThanDefault()
    {
        var actual = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36));

        var fallbackDefault = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "default",
            EuEtsPriceEur: 75.36));

        Assert.Equal(1.00, actual.DefaultMarkupFactor);
        Assert.Equal(0.0, actual.DefaultValuePenaltyCostEur);
        Assert.True(fallbackDefault.TotalCbamTaxEur > actual.TotalCbamTaxEur);
        Assert.Equal(
            Math.Round(fallbackDefault.TotalCbamTaxEur - actual.TotalCbamTaxEur, 2),
            fallbackDefault.DefaultValuePenaltyCostEur);
    }

    [Fact]
    public void BfBofSteel_2026Q1_MatchesExactStatutoryFormula()
    {
        // Direct = 1.98 tCO2e/t * 10,000 = 19,800
        // Free Allocation Retention 2026 = 0.975 -> 1.328 * 0.975 * 10,000 = 12,948
        // Certificates = 19,800 - 12,948 = 6,852
        // Tax @ Q1 2026 (75.36 EUR) = 6,852 * 75.36 = 516,366.72 EUR
        var result = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsQuarter: "Q1_2026",
            EuEtsPriceEur: 75.36,
            ForeignCarbonPriceEurPerTco2: 0));

        Assert.Equal(19800.0, result.DirectEmissionsTotal);
        Assert.Equal(12948.0, result.FreeAllocationAdjustmentTotal);
        Assert.Equal(6852.0, result.CertificatesOwed);
        Assert.Equal(516366.72, result.TotalCbamTaxEur);
        Assert.Equal(51.64, result.CbamTaxPerTonneEur);
    }

    [Fact]
    public void GreenHydrogenEafSteel_Eliminates2026BorderTaxVsBfBof()
    {
        var bfBof = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 82.32));

        var greenEaf = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-green-eaf",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 82.32,
            RenewablePpaPct: 85));

        // 0.34 tCO2e/t is well below 2026 benchmark retention (1.2948 tCO2e/t)
        Assert.Equal(0.0, greenEaf.CertificatesOwed);
        Assert.Equal(0.0, greenEaf.TotalCbamTaxEur);
        Assert.True(bfBof.TotalCbamTaxEur > 550000);
        Assert.True(greenEaf.TotalCradleToBorderPerTonne < bfBof.TotalCradleToBorderPerTonne * 0.45);
    }

    [Fact]
    public void ForeignCarbonPricePaidAbroad_DeductsCertificatesProportionallyAndCapsAtZero()
    {
        var noCredit = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 80.00,
            ForeignCarbonPriceEurPerTco2: 0));

        var partialCredit = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 80.00,
            ForeignCarbonPriceEurPerTco2: 20.00));

        var fullCredit = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 80.00,
            ForeignCarbonPriceEurPerTco2: 100.00));

        // 20 / 80 = 25% certificate deduction
        Assert.Equal(Math.Round(noCredit.CertificatesOwed * 0.25, 2), partialCredit.CarbonPricePaidAbroadCreditTotal);
        Assert.Equal(Math.Round(noCredit.TotalCbamTaxEur * 0.75, 2), partialCredit.TotalCbamTaxEur);
        Assert.Equal(0.0, fullCredit.CertificatesOwed);
        Assert.Equal(0.0, fullCredit.TotalCbamTaxEur);
    }

    [Fact]
    public void CementAndAmmonia_IncludeIndirectElectricityInCbamLiabilityAndRespondToRenewablePpa()
    {
        var cementCoalGrid = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "cement-clinker",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            RenewablePpaPct: 0));

        var cementFullPpa = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "cement-clinker",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            RenewablePpaPct: 100));

        var ammonia = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "ammonia-fertilizer",
            Tonnes: 5000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            RenewablePpaPct: 0));

        Assert.True(cementCoalGrid.IndirectEmissionsApplicable);
        Assert.True(ammonia.IndirectEmissionsApplicable);
        Assert.True(cementCoalGrid.ApplicableIndirectTotal > 0);
        Assert.Equal(0.0, cementFullPpa.ApplicableIndirectTotal);
        Assert.True(cementFullPpa.TotalCbamTaxEur < cementCoalGrid.TotalCbamTaxEur);
    }

    [Fact]
    public void AluminiumCoalVsHydro_DemonstratesMassiveScope2DeltaAndAnnex2DirectTreatment()
    {
        var coalAl = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "aluminium-coal",
            Tonnes: 1000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            RenewablePpaPct: 5));

        var hydroAl = _engine.Calculate(new CbamCalculationRequest(
            CommodityId: "aluminium-hydro",
            Tonnes: 1000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            RenewablePpaPct: 92));

        Assert.False(coalAl.IndirectEmissionsApplicable);
        Assert.Equal(0.0, coalAl.ApplicableIndirectTotal);
        // Coal aluminium has > 10 tCO2e/t Scope 2 electricity emissions vs < 0.2 for Hydro
        Assert.True(coalAl.Scope2ElectricityPerTonne > 10.0);
        Assert.True(hydroAl.Scope2ElectricityPerTonne < 0.25);
        Assert.True(hydroAl.TotalCbamTaxEur < coalAl.TotalCbamTaxEur);
    }

    [Fact]
    public void PhaseOutSchedule_2026To2034_IsStrictlyMonotonicFrom2Point5PctTo100Pct()
    {
        var forecast = _engine.ForecastPhaseOut(new PhaseOutForecastRequest(
            CommodityId: "steel-bf-bof",
            AnnualTonnes: 50000,
            BaseEuEtsPriceEur: 75.36,
            EtsAnnualEscalationPct: 5.0));

        Assert.Equal(9, forecast.Years.Count);
        Assert.Equal(2026, forecast.Years[0].Year);
        Assert.Equal(0.025, forecast.Years[0].CbamFactor);
        Assert.Equal(0.975, forecast.Years[0].FreeAllocationRetention);

        Assert.Equal(2030, forecast.Years[4].Year);
        Assert.Equal(0.485, forecast.Years[4].CbamFactor);

        Assert.Equal(2034, forecast.Years[^1].Year);
        Assert.Equal(1.000, forecast.Years[^1].CbamFactor);
        Assert.Equal(0.000, forecast.Years[^1].FreeAllocationRetention);

        for (var i = 1; i < forecast.Years.Count; i++)
        {
            Assert.True(forecast.Years[i].CbamFactor > forecast.Years[i - 1].CbamFactor);
            Assert.True(forecast.Years[i].BauVerifiedTaxEur > forecast.Years[i - 1].BauVerifiedTaxEur);
            Assert.True(forecast.Years[i].BauDefaultTaxEur > forecast.Years[i].BauVerifiedTaxEur);
        }
    }

    [Fact]
    public void PhaseOutForecast_GreenEafCapexAchievesPaybackBefore2034()
    {
        var forecast = _engine.ForecastPhaseOut(new PhaseOutForecastRequest(
            CommodityId: "steel-bf-bof",
            AnnualTonnes: 50000,
            BaseEuEtsPriceEur: 82.32,
            EtsAnnualEscalationPct: 6.0,
            RenewablePpaPct: 10,
            GreenRenewablePpaPct: 85));

        Assert.Equal("steel-green-eaf", forecast.GreenComparisonCommodityId);
        Assert.True(forecast.TotalNineYearSavingsVsVerifiedEur > forecast.EstimatedGreenCapexEur);
        Assert.True(forecast.TotalNineYearSavingsVsDefaultEur > forecast.TotalNineYearSavingsVsVerifiedEur);
        Assert.NotNull(forecast.PaybackYearVsVerified);
        Assert.NotNull(forecast.PaybackYearVsDefault);
        Assert.InRange(forecast.PaybackYearVsVerified!.Value, 2026, 2034);
        Assert.True(forecast.PaybackYearVsDefault!.Value <= forecast.PaybackYearVsVerified.Value);
        Assert.True(forecast.NineYearRoiPctVsVerified > 100.0);
    }

    [Fact]
    public void EuEtsReferencePrices_MatchExact2026QuarterlyValues()
    {
        var q1 = CommodityCatalog.EuEtsReferencePrices.Single(q => q.QuarterId == "Q1_2026");
        var q2 = CommodityCatalog.EuEtsReferencePrices.Single(q => q.QuarterId == "Q2_2026");
        var q3 = CommodityCatalog.EuEtsReferencePrices.Single(q => q.QuarterId == "Q3_2026");

        Assert.Equal(75.36, q1.PriceEur);
        Assert.Equal(75.28, q2.PriceEur);
        Assert.Equal(82.32, q3.PriceEur);
    }

    [Theory]
    [InlineData("unknown-commodity", 1000, 2026, 75.36, 18, "suez")]
    [InlineData("steel-bf-bof", 0, 2026, 75.36, 18, "suez")]
    [InlineData("steel-bf-bof", 1000, 2025, 75.36, 18, "suez")]
    [InlineData("steel-bf-bof", 1000, 2026, 25.00, 18, "suez")]
    [InlineData("steel-bf-bof", 1000, 2026, 75.36, 30, "suez")]
    [InlineData("steel-bf-bof", 1000, 2026, 75.36, 18, "panama")]
    public void Calculate_RejectsInvalidDomainInputs(
        string commodityId, double tonnes, int year, double etsPrice, double speed, string route)
    {
        Assert.ThrowsAny<ArgumentException>(() => _engine.Calculate(new CbamCalculationRequest(
            CommodityId: commodityId,
            Tonnes: tonnes,
            ReportingYear: year,
            EuEtsPriceEur: etsPrice,
            VesselSpeedKnots: speed,
            MaritimeRoute: route)));
    }
}
