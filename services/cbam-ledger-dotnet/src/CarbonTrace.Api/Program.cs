using CarbonTrace.Core.Catalog;
using CarbonTrace.Core.Engines;
using CarbonTrace.Core.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSingleton<CbamCalculationEngine>();
builder.Services.AddSingleton<SupplyChainOptimizationEngine>();
builder.Services.AddSingleton<DigitalProductPassportEngine>();
builder.Services.AddSingleton<SupplierBenchmarkEngine>();
builder.Services.AddSingleton<SupplyQualityEngine>();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();

app.UseCors();

app.MapGet("/health", () => Results.Ok(new
{
    status = "ok",
    version = "3.0.0",
    service = "cbam-ledger-dotnet",
    regulation = "EU-CBAM-2026-DEFINITIVE-IR-2026-1740",
    timestampUtc = DateTimeOffset.UtcNow
}));

app.MapGet("/api/v1/cbam/commodities", () => Results.Ok(new
{
    commodities = CommodityCatalog.Commodities,
    euEtsReferencePrices = CommodityCatalog.EuEtsReferencePrices,
    phaseOutSchedule = CommodityCatalog.PhaseOutSchedule
}));

app.MapGet("/api/v1/cbam/origins", (string? family) =>
{
    try
    {
        var origins = string.IsNullOrWhiteSpace(family)
            ? CommodityCatalog.SupplierOrigins
            : CommodityCatalog.GetSupplierOriginsForFamily(family);
        return Results.Ok(new { origins });
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapPost("/api/v1/cbam/supplier-benchmark", (SupplierBenchmarkRequest request, SupplierBenchmarkEngine engine) =>
{
    try
    {
        return Results.Ok(engine.Benchmark(request));
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapPost("/api/v1/cbam/supply-quality", (SupplyQualityRequest request, SupplyQualityEngine engine) =>
{
    try
    {
        return Results.Ok(engine.Evaluate(request));
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapPost("/api/v1/cbam/calculate", (CbamCalculationRequest request, CbamCalculationEngine engine) =>
{
    try
    {
        return Results.Ok(engine.Calculate(request));
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapPost("/api/v1/cbam/phaseout-forecast", (PhaseOutForecastRequest request, CbamCalculationEngine engine) =>
{
    try
    {
        return Results.Ok(engine.ForecastPhaseOut(request));
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapPost("/api/v1/supplychain/optimize", (SupplyChainOptimizationRequest request, SupplyChainOptimizationEngine engine) =>
{
    try
    {
        return Results.Ok(engine.Optimize(request));
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapPost("/api/v1/dpp/issue", (DppIssueRequest request, DigitalProductPassportEngine engine) =>
{
    try
    {
        return Results.Ok(engine.Issue(request));
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.Run();

public partial class Program;
