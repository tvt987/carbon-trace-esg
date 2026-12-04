using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CarbonTrace.Core.Models;
using Microsoft.AspNetCore.Mvc.Testing;

namespace CarbonTrace.Tests;

public sealed class ApiIntegrationTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task HealthEndpoint_ReturnsOkWithRegulationMetadata()
    {
        var response = await _client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("ok", doc.RootElement.GetProperty("status").GetString());
        Assert.Equal("cbam-ledger-dotnet", doc.RootElement.GetProperty("service").GetString());
        Assert.Contains("EU-CBAM-2026", doc.RootElement.GetProperty("regulation").GetString());
    }

    [Fact]
    public async Task CommoditiesEndpoint_ReturnsAllSixProfilesAndPhaseOutSchedule()
    {
        var response = await _client.GetAsync("/api/v1/cbam/commodities");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(6, doc.RootElement.GetProperty("commodities").GetArrayLength());
        Assert.Equal(9, doc.RootElement.GetProperty("phaseOutSchedule").GetArrayLength());
    }

    [Fact]
    public async Task CalculateEndpoint_ReturnsDeterministic2026Liability()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/cbam/calculate", new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "default",
            EuEtsQuarter: "Q1_2026",
            EuEtsPriceEur: 75.36));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<CbamCalculationResult>();
        Assert.NotNull(result);
        Assert.Equal("7208", result!.CnCode);
        Assert.Equal(1.10, result.DefaultMarkupFactor);
        Assert.True(result.TotalCbamTaxEur > 800000);
    }

    [Fact]
    public async Task PhaseOutForecastEndpoint_ReturnsNineYearCapexRoiProjection()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/cbam/phaseout-forecast", new PhaseOutForecastRequest(
            CommodityId: "steel-bf-bof",
            AnnualTonnes: 50000,
            BaseEuEtsPriceEur: 75.36,
            EtsAnnualEscalationPct: 5.5));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<PhaseOutForecastResult>();
        Assert.NotNull(result);
        Assert.Equal(9, result!.Years.Count);
        Assert.True(result.TotalNineYearSavingsVsVerifiedEur > 0);
    }

    [Fact]
    public async Task SupplyChainOptimizeEndpoint_ReturnsSlowSteamingSavings()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/supplychain/optimize", new SupplyChainOptimizationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            CurrentSpeedKnots: 20,
            TargetSpeedKnots: 14,
            CurrentRenewablePpaPct: 10,
            TargetRenewablePpaPct: 80));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<SupplyChainOptimizationResult>();
        Assert.NotNull(result);
        Assert.InRange(result!.SeaFreightReductionPct, 47.5, 48.5);
        Assert.Equal("A", result.ImoCiiOptimizedRating);
    }

    [Fact]
    public async Task DppIssueEndpoint_ReturnsSignedW3CJsonLdPassportWithQrMatrix()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/dpp/issue", new DppIssueRequest(
            Calculation: new CbamCalculationRequest(
                CommodityId: "steel-bf-bof",
                Tonnes: 10000,
                ReportingYear: 2026,
                DataReportingMode: "actual",
                EuEtsQuarter: "Q1_2026",
                EuEtsPriceEur: 75.36)));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.True(doc.RootElement.TryGetProperty("@context", out var contextProp));
        Assert.Equal(2, contextProp.GetArrayLength());
        Assert.Equal(64, doc.RootElement.GetProperty("merkleProvenance").GetProperty("merkleRoot").GetString()!.Length);
        Assert.Equal(25, doc.RootElement.GetProperty("qrMatrix").GetProperty("rows").GetArrayLength());
    }

    [Fact]
    public async Task CalculateEndpoint_Returns400OnInvalidCommodityId()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/cbam/calculate", new CbamCalculationRequest(
            CommodityId: "invalid-material",
            Tonnes: 10000));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task OriginsEndpoint_ReturnsAllTenProfilesAndFiltersByCommodityFamily()
    {
        var allResp = await _client.GetAsync("/api/v1/cbam/origins");
        Assert.Equal(HttpStatusCode.OK, allResp.StatusCode);
        using var allDoc = JsonDocument.Parse(await allResp.Content.ReadAsStringAsync());
        Assert.Equal(10, allDoc.RootElement.GetProperty("origins").GetArrayLength());

        var steelResp = await _client.GetAsync("/api/v1/cbam/origins?family=steel");
        Assert.Equal(HttpStatusCode.OK, steelResp.StatusCode);
        using var steelDoc = JsonDocument.Parse(await steelResp.Content.ReadAsStringAsync());
        Assert.Equal(5, steelDoc.RootElement.GetProperty("origins").GetArrayLength());
    }

    [Fact]
    public async Task SupplierBenchmarkEndpoint_ReturnsFiveOriginMatrixAndVietnamEtsRetention()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/cbam/supplier-benchmark", new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 45.0,
            MaritimeRoute: "suez",
            VesselSpeedKnots: 18.0));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<SupplierBenchmarkResult>();
        Assert.NotNull(result);
        Assert.Equal(5, result!.Origins.Count);
        Assert.Equal(281340.00, result.VietnamDomesticRevenueRetainedEur);
        Assert.Equal(189810.72, result.VietnamNetEuCbamTariffEur);
        Assert.Equal(64, result.BenchmarkAuditDigest.Length);
    }

    [Fact]
    public async Task SupplierBenchmarkEndpoint_CapsForeignCarbonCreditAtGrossCbamLiability()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/cbam/supplier-benchmark", new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 110.0));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<SupplierBenchmarkResult>();
        Assert.NotNull(result);
        Assert.True(result!.VietnamCreditCappedAtGrossCbam);
        Assert.Equal(result.VietnamGrossCbamLiabilityEur, result.VietnamArt9CreditEur);
        Assert.Equal(0.0, result.VietnamNetEuCbamTariffEur);
    }

    [Fact]
    public async Task SupplierBenchmarkEndpoint_Returns400OnInvalidCommodityFamily()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/cbam/supplier-benchmark", new SupplierBenchmarkRequest(
            CommodityFamily: "plastics",
            Tonnes: 10000));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task SupplyQualityEndpoint_ReturnsFivePcafTiersAndWaterfallDecomposition()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/cbam/supply-quality", new SupplyQualityRequest(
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

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<SupplyQualityResult>();
        Assert.NotNull(result);
        Assert.Equal(5, result!.Tiers.Count);
        Assert.Equal(4, result.Waterfall.Count);
        Assert.Equal(64, result.QualityAuditDigest.Length);
        Assert.True(result.TotalOptimizationSavingsEur > 500000);
    }

    [Fact]
    public async Task SupplyQualityEndpoint_VerifyTier1And65ScrapReturnsZero2026CbamLiability()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/cbam/supply-quality", new SupplyQualityRequest(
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

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<SupplyQualityResult>();
        Assert.NotNull(result);
        Assert.Equal(0.0, result!.CurrentTotalCbamTaxEur);
        Assert.Equal("A", result.PcafQualityGrade);
    }

    [Fact]
    public async Task SupplyQualityEndpoint_Returns400WhenPcafTiersDoNotSumTo100()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/cbam/supply-quality", new SupplyQualityRequest(
            CommodityFamily: "steel",
            PcafTier1Pct: 50,
            PcafTier2Pct: 20,
            PcafTier3Pct: 0,
            PcafTier4Pct: 0,
            PcafTier5Pct: 0));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
