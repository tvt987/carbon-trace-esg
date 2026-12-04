using CarbonTrace.Core.Engines;
using CarbonTrace.Core.Models;

namespace CarbonTrace.Tests;

public sealed class SupplyChainAndDppTests
{
    private readonly CbamCalculationEngine _cbamEngine = new();
    private readonly SupplyChainOptimizationEngine _supplyChainEngine;
    private readonly DigitalProductPassportEngine _dppEngine;

    public SupplyChainAndDppTests()
    {
        _supplyChainEngine = new SupplyChainOptimizationEngine(_cbamEngine);
        _dppEngine = new DigitalProductPassportEngine(_cbamEngine);
    }

    [Fact]
    public void ImoSlowSteaming_20KnotsTo14Knots_CutsBunkerCo2ByApproximately48Percent()
    {
        var result = _supplyChainEngine.Optimize(new SupplyChainOptimizationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            EuEtsPriceEur: 75.36,
            CurrentSpeedKnots: 20.0,
            TargetSpeedKnots: 14.0,
            CurrentRenewablePpaPct: 10,
            TargetRenewablePpaPct: 10,
            MaritimeRoute: "suez"));

        Assert.InRange(result.SeaFreightReductionPct, 47.5, 48.5);
        Assert.InRange(result.Optimized.BunkerCo2SavingsPctVs20Kn, 47.5, 48.5);
        Assert.True(result.SeaFreightCo2SavedTonnes > 400);
        Assert.True(result.TransitDaysDelta > 8.0);
        Assert.Equal("D", result.ImoCiiBaselineRating);
        Assert.Equal("A", result.ImoCiiOptimizedRating);
    }

    [Fact]
    public void CapeOfGoodHopeReroute_IncreasesSeaDistanceAndMaritimeEmissionsBy34Percent()
    {
        var suez = _cbamEngine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            VesselSpeedKnots: 18,
            MaritimeRoute: "suez"));

        var cape = _cbamEngine.Calculate(new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            VesselSpeedKnots: 18,
            MaritimeRoute: "cape"));

        var distanceRatio = cape.EffectiveSeaDistanceNm / suez.EffectiveSeaDistanceNm;
        Assert.InRange(distanceRatio, 1.339, 1.341);
        Assert.True(cape.SeaFreightPerTonne > suez.SeaFreightPerTonne * 1.33);
        Assert.True(cape.TransitDays > suez.TransitDays * 1.33);
    }

    [Fact]
    public void SupplyChainOptimization_RenewablePpaCutsScope2AndLowersCementCbamTax()
    {
        var result = _supplyChainEngine.Optimize(new SupplyChainOptimizationRequest(
            CommodityId: "cement-clinker",
            Tonnes: 20000,
            ReportingYear: 2026,
            EuEtsPriceEur: 82.32,
            CurrentSpeedKnots: 20,
            TargetSpeedKnots: 14,
            CurrentRenewablePpaPct: 10,
            TargetRenewablePpaPct: 90,
            MaritimeRoute: "suez"));

        Assert.True(result.Scope2Co2SavedTonnes > 1300);
        Assert.True(result.CbamTaxSavedEur > 100000);
        Assert.True(result.TotalCradleToBorderSavedTonnes > 2000);
    }

    [Fact]
    public void Sha256_MatchesNistStandardTestVectors()
    {
        Assert.Equal(
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
            DigitalProductPassportEngine.ComputeSha256Hex(string.Empty));
        Assert.Equal(
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
            DigitalProductPassportEngine.ComputeSha256Hex("abc"));
    }

    [Fact]
    public void DigitalProductPassport_IsDeterministicAndVerifiesMerkleTree()
    {
        var request = new DppIssueRequest(
            Calculation: new CbamCalculationRequest(
                CommodityId: "steel-bf-bof",
                Tonnes: 10000,
                ReportingYear: 2026,
                DataReportingMode: "actual",
                EuEtsQuarter: "Q1_2026",
                EuEtsPriceEur: 75.36,
                RenewablePpaPct: 10,
                VesselSpeedKnots: 20,
                MaritimeRoute: "suez"),
            ImporterEori: "NL821495023B01",
            InstallationId: "INST-VN-HT-0042",
            VerifierAccreditationId: "EU-CBAM-VER-2026-DE-091");

        var dpp1 = _dppEngine.Issue(request);
        var dpp2 = _dppEngine.Issue(request);

        Assert.Equal(dpp1.Id, dpp2.Id);
        Assert.Equal(dpp1.MerkleProvenance.MerkleRoot, dpp2.MerkleProvenance.MerkleRoot);
        Assert.Equal(64, dpp1.MerkleProvenance.MerkleRoot.Length);
        Assert.Equal(4, dpp1.MerkleProvenance.Leaves.Count);

        // Recompute Merkle tree independently
        var h0 = DigitalProductPassportEngine.ComputeSha256Hex(dpp1.MerkleProvenance.Leaves[0].CanonicalPayload);
        var h1 = DigitalProductPassportEngine.ComputeSha256Hex(dpp1.MerkleProvenance.Leaves[1].CanonicalPayload);
        var h2 = DigitalProductPassportEngine.ComputeSha256Hex(dpp1.MerkleProvenance.Leaves[2].CanonicalPayload);
        var h3 = DigitalProductPassportEngine.ComputeSha256Hex(dpp1.MerkleProvenance.Leaves[3].CanonicalPayload);
        var left = DigitalProductPassportEngine.ComputeSha256Hex($"{h0}:{h1}");
        var right = DigitalProductPassportEngine.ComputeSha256Hex($"{h2}:{h3}");
        var expectedRoot = DigitalProductPassportEngine.ComputeSha256Hex($"{left}:{right}");

        Assert.Equal(left, dpp1.MerkleProvenance.BranchLeft);
        Assert.Equal(right, dpp1.MerkleProvenance.BranchRight);
        Assert.Equal(expectedRoot, dpp1.MerkleProvenance.MerkleRoot);
        Assert.Equal("3cfd4575a480af263965324ee5552ab46f3b9fc82b26489a539696b3ac4d256c", dpp1.MerkleProvenance.MerkleRoot);
        Assert.StartsWith("urn:eu:cbam:dpp:2026:7208:3CFD4575A480", dpp1.Id);
    }

    [Fact]
    public void DigitalProductPassport_MerkleRootChangesOnAnyEmissionTamper()
    {
        var baseReq = new CbamCalculationRequest(
            CommodityId: "steel-bf-bof",
            Tonnes: 10000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 75.36,
            VesselSpeedKnots: 20);

        var dppOriginal = _dppEngine.Issue(new DppIssueRequest(baseReq));
        var dppModifiedSpeed = _dppEngine.Issue(new DppIssueRequest(baseReq with { VesselSpeedKnots = 14 }));
        var dppDefaultMode = _dppEngine.Issue(new DppIssueRequest(baseReq with { DataReportingMode = "default" }));

        Assert.NotEqual(dppOriginal.MerkleProvenance.MerkleRoot, dppModifiedSpeed.MerkleProvenance.MerkleRoot);
        Assert.NotEqual(dppOriginal.MerkleProvenance.MerkleRoot, dppDefaultMode.MerkleProvenance.MerkleRoot);
    }

    [Fact]
    public void DigitalProductPassport_QrMatrixHasValid25x25GeometryAndFinderPatterns()
    {
        var dpp = _dppEngine.Issue(new DppIssueRequest(new CbamCalculationRequest(
            CommodityId: "steel-green-eaf",
            Tonnes: 12000,
            ReportingYear: 2026,
            DataReportingMode: "actual",
            EuEtsPriceEur: 82.32,
            RenewablePpaPct: 85,
            VesselSpeedKnots: 14)));

        Assert.Equal(25, dpp.QrMatrix.Size);
        Assert.Equal(25, dpp.QrMatrix.Rows.Count);
        Assert.All(dpp.QrMatrix.Rows, row => Assert.Equal(25, row.Length));

        // Top-left 7x7 finder pattern border must be solid '1111111'
        Assert.StartsWith("11111110", dpp.QrMatrix.Rows[0]);
        Assert.StartsWith("10000010", dpp.QrMatrix.Rows[1]);
        Assert.StartsWith("10111010", dpp.QrMatrix.Rows[2]);
        // Top-right 7x7 finder pattern border
        Assert.EndsWith("01111111", dpp.QrMatrix.Rows[0]);
        // Bottom-left 7x7 finder pattern border
        Assert.StartsWith("11111110", dpp.QrMatrix.Rows[24]);
    }

    [Fact]
    public void DigitalProductPassport_GeneratesValidEuCbamXmlPreview()
    {
        var dpp = _dppEngine.Issue(new DppIssueRequest(new CbamCalculationRequest(
            CommodityId: "cement-clinker",
            Tonnes: 8500,
            ReportingYear: 2026,
            DataReportingMode: "default",
            EuEtsQuarter: "Q3_2026",
            EuEtsPriceEur: 82.32)));

        Assert.Contains("<CBAMDefinitiveDeclaration xmlns=\"urn:eu:ec:taxud:cbam:2026:v1\">", dpp.CbamQuarterlyXmlPreview);
        Assert.Contains("<CNCode>2523</CNCode>", dpp.CbamQuarterlyXmlPreview);
        Assert.Contains("<ReportingMethodology>DEFAULT</ReportingMethodology>", dpp.CbamQuarterlyXmlPreview);
        Assert.Contains(dpp.MerkleProvenance.MerkleRoot, dpp.CbamQuarterlyXmlPreview);
    }
}
