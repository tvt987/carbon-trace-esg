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
}
