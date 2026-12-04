using CarbonTrace.Core.Engines;
using CarbonTrace.Core.Models;

namespace CarbonTrace.Tests;

public sealed class SupplierBenchmarkTests
{
    private readonly SupplierBenchmarkEngine _engine = new();

    [Fact]
    public void SteelBenchmark_ReturnsAllFiveOriginsWithDeterministicRanks()
    {
        var result = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 18.0,
            MaritimeRoute: "suez",
            VesselSpeedKnots: 18.0));

        Assert.Equal("7208", result.CnCode);
        Assert.Equal(5, result.Origins.Count);
        Assert.Equal(
            ["vietnam", "india-bf-bof", "turkey-eaf", "china-coal", "norway-hydro"],
            result.Origins.Select(o => o.OriginId).ToArray());

        // Ranks must be a strict permutation of 1..5
        Assert.Equal([1, 2, 3, 4, 5], result.Origins.Select(o => o.LandedCostRank).Order().ToArray());
        Assert.Equal(result.Origins.Single(o => o.LandedCostRank == 1).OriginId, result.LowestLandedCostOriginId);
    }

    [Fact]
    public void VietnamPilotEts_8To45Eur_TransfersRevenueDomesticallyWithZeroLandedCostIncrease()
    {
        var vnZero = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 0.0));

        var vn8 = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 8.0));

        var vn45 = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 45.0));

        // Gross chargeable = (1.92 - 1.328 * 0.975) * 10,000 = 6,252 tCO2e
        // Gross CBAM = 6,252 * 75.36 = 471,150.72 EUR
        Assert.Equal(471150.72, vnZero.VietnamGrossCbamLiabilityEur);
        Assert.Equal(0.0, vnZero.VietnamDomesticRevenueRetainedEur);
        Assert.Equal(471150.72, vnZero.VietnamNetEuCbamTariffEur);

        // At €8/t VN-ETS: Vietnam retains 50,016 EUR domestically; EU tariff drops 1-for-1
        Assert.Equal(50016.00, vn8.VietnamDomesticRevenueRetainedEur);
        Assert.Equal(50016.00, vn8.VietnamArt9CreditEur);
        Assert.Equal(421134.72, vn8.VietnamNetEuCbamTariffEur);
        Assert.False(vn8.VietnamCreditCappedAtGrossCbam);

        // At €45/t VN-ETS: Vietnam retains 281,340 EUR (59.71% of gross CBAM) domestically
        Assert.Equal(281340.00, vn45.VietnamDomesticRevenueRetainedEur);
        Assert.Equal(281340.00, vn45.VietnamArt9CreditEur);
        Assert.Equal(189810.72, vn45.VietnamNetEuCbamTariffEur);
        Assert.InRange(vn45.VietnamRetentionShareOfGrossPct, 59.7, 59.75);

        // Total landed cost in Rotterdam remains invariant while VN-ETS <= EU ETS
        var landed0 = vnZero.Origins.Single(o => o.IsVietnamOrigin).TotalLandedCostPerTonneEur;
        var landed8 = vn8.Origins.Single(o => o.IsVietnamOrigin).TotalLandedCostPerTonneEur;
        var landed45 = vn45.Origins.Single(o => o.IsVietnamOrigin).TotalLandedCostPerTonneEur;
        Assert.Equal(landed0, landed8);
        Assert.Equal(landed0, landed45);
    }

    [Fact]
    public void VietnamEtsAboveEuEts_CapsArt9CreditAtGrossCbamAndFloorsNetTariffAtZero()
    {
        var result = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 95.0));

        var vn = result.Origins.Single(o => o.IsVietnamOrigin);

        Assert.True(result.VietnamCreditCappedAtGrossCbam);
        Assert.True(vn.IsCreditCappedAtGrossCbam);
        Assert.Equal(vn.GrossCbamLiabilityEur, vn.Art9CarbonCreditEur);
        Assert.True(vn.Art9CarbonCreditEur <= vn.GrossCbamLiabilityEur);
        Assert.Equal(0.0, vn.NetEuCbamTariffEur);
        Assert.Equal(0.0, vn.NetCertificatesOwed);
        Assert.Equal(100.0, vn.DomesticRetentionShareOfGrossPct);
        Assert.True(vn.DomesticCarbonRevenueRetainedEur > vn.GrossCbamLiabilityEur);
    }

    [Theory]
    [InlineData("steel", 2026)]
    [InlineData("steel", 2030)]
    [InlineData("steel", 2034)]
    [InlineData("aluminium", 2030)]
    public void NorwayHydro_EeaLinkedEts_AlwaysPaysZeroNetEuCbamBorderTariff(string family, int year)
    {
        var result = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: family,
            Tonnes: 10000,
            ReportingYear: year,
            EuEtsPriceEur: 82.32,
            VietnamEtsPriceEurPerTco2: 20.0));

        var norway = result.Origins.Single(o => o.OriginId == "norway-hydro");
        Assert.True(norway.IsEeaLinkedEts);
        Assert.Equal(0.0, norway.NetEuCbamTariffEur);
        Assert.Equal(0.0, norway.NetCertificatesOwed);
    }

    [Fact]
    public void IndiaBfBofAndChinaCoal_CarryHigherNetCbamTariffThanVietnamWithPilotEts()
    {
        var result = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 25.0));

        var vn = result.Origins.Single(o => o.OriginId == "vietnam");
        var india = result.Origins.Single(o => o.OriginId == "india-bf-bof");
        var china = result.Origins.Single(o => o.OriginId == "china-coal");

        Assert.True(india.NetEuCbamTariffEur > vn.NetEuCbamTariffEur);
        Assert.True(china.NetEuCbamTariffEur > vn.NetEuCbamTariffEur);
        Assert.True(result.VietnamNetCbamSavingsVsIndiaEur > 400000);
        Assert.True(result.VietnamNetCbamSavingsVsChinaEur > 200000);
    }

    [Fact]
    public void AluminiumBenchmark_EvaluatesCn7601AcrossAllFiveOriginsWithVietnamEtsOffset()
    {
        var result = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "aluminium",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 82.32,
            VietnamEtsPriceEurPerTco2: 30.0));

        Assert.Equal("7601", result.CnCode);
        Assert.Equal(5, result.Origins.Count);
        Assert.True(result.VietnamGrossCbamLiabilityEur > 0);
        Assert.True(result.VietnamDomesticRevenueRetainedEur > 50000);
        Assert.True(result.VietnamNetEuCbamTariffEur < result.VietnamGrossCbamLiabilityEur);
    }

    [Fact]
    public void CapeOfGoodHopeReroute_PenalizesAsianCorridorsWithoutPenalizingTurkeyOrNorway()
    {
        var suez = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            MaritimeRoute: "suez"));

        var cape = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            MaritimeRoute: "cape"));

        var vnSuez = suez.Origins.Single(o => o.OriginId == "vietnam");
        var vnCape = cape.Origins.Single(o => o.OriginId == "vietnam");
        var trSuez = suez.Origins.Single(o => o.OriginId == "turkey-eaf");
        var trCape = cape.Origins.Single(o => o.OriginId == "turkey-eaf");
        var noSuez = suez.Origins.Single(o => o.OriginId == "norway-hydro");
        var noCape = cape.Origins.Single(o => o.OriginId == "norway-hydro");

        Assert.True(vnCape.EffectiveSeaDistanceNm > vnSuez.EffectiveSeaDistanceNm * 1.33);
        Assert.True(vnCape.SeaFreightCostPerTonneEur > vnSuez.SeaFreightCostPerTonneEur * 1.27);
        Assert.Equal(trSuez.EffectiveSeaDistanceNm, trCape.EffectiveSeaDistanceNm);
        Assert.Equal(trSuez.SeaFreightCostPerTonneEur, trCape.SeaFreightCostPerTonneEur);
        Assert.Equal(noSuez.EffectiveSeaDistanceNm, noCape.EffectiveSeaDistanceNm);
    }

    [Theory]
    [InlineData(2026, 1.10)]
    [InlineData(2027, 1.20)]
    [InlineData(2028, 1.30)]
    public void DefaultReportingMode_EscalatesGrossCbamTariffAcross2026To2028(int year, double expectedMarkup)
    {
        var actual = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: year,
            DataReportingMode: "actual",
            VietnamEtsPriceEurPerTco2: 18.0));

        var fallback = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: year,
            DataReportingMode: "default",
            VietnamEtsPriceEurPerTco2: 18.0));

        Assert.Equal(expectedMarkup, fallback.DefaultMarkupFactor);
        Assert.True(fallback.VietnamGrossCbamLiabilityEur > actual.VietnamGrossCbamLiabilityEur);
    }

    [Fact]
    public void PhaseOutCliff2030And2034_AmplifiesVietnamEtsRetentionRevenue()
    {
        var y2026 = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 45.0));

        var y2030 = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2030,
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 45.0));

        var y2034 = _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2034,
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 45.0));

        Assert.True(y2030.VietnamDomesticRevenueRetainedEur > y2026.VietnamDomesticRevenueRetainedEur * 1.9);
        Assert.True(y2034.VietnamDomesticRevenueRetainedEur > y2030.VietnamDomesticRevenueRetainedEur * 1.5);
    }

    [Fact]
    public void BenchmarkAuditDigest_IsDeterministic64CharSha256AndChangesOnAnyParameterShift()
    {
        var req = new SupplierBenchmarkRequest(
            CommodityFamily: "steel",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            VietnamEtsPriceEurPerTco2: 18.0,
            MaritimeRoute: "suez",
            VesselSpeedKnots: 18.0);

        var run1 = _engine.Benchmark(req);
        var run2 = _engine.Benchmark(req);
        var runDifferentVnEts = _engine.Benchmark(req with { VietnamEtsPriceEurPerTco2 = 45.0 });

        Assert.Equal(64, run1.BenchmarkAuditDigest.Length);
        Assert.Equal(run1.BenchmarkAuditDigest, run2.BenchmarkAuditDigest);
        Assert.NotEqual(run1.BenchmarkAuditDigest, runDifferentVnEts.BenchmarkAuditDigest);
        // Exact bit-for-bit cross-runtime SHA-256 parity with TypeScript cbamEngine.ts
        Assert.Equal("c16ecd3c8109861930e27cf5cf342d4b3e00f38be176aedce6c0a4d160aa5ec7", run1.BenchmarkAuditDigest);
    }

    [Theory]
    [InlineData("copper", 10000, 2026, 75.36, 18.0, "suez")]
    [InlineData("steel", 0, 2026, 75.36, 18.0, "suez")]
    [InlineData("steel", 10000, 2025, 75.36, 18.0, "suez")]
    [InlineData("steel", 10000, 2026, 75.36, -5.0, "suez")]
    [InlineData("steel", 10000, 2026, 75.36, 18.0, "panama")]
    public void Benchmark_RejectsInvalidSupplierBenchmarkInputs(
        string family, double tonnes, int year, double euEts, double vnEts, string route)
    {
        Assert.ThrowsAny<ArgumentException>(() => _engine.Benchmark(new SupplierBenchmarkRequest(
            CommodityFamily: family,
            Tonnes: tonnes,
            ReportingYear: year,
            EuEtsPriceEur: euEts,
            VietnamEtsPriceEurPerTco2: vnEts,
            MaritimeRoute: route)));
    }
}
