using CarbonTrace.Core.Models;

namespace CarbonTrace.Core.Catalog;

public static class CommodityCatalog
{
    public const double PortClearanceEmissionsPerTonne = 0.012;
    public const double ReferenceSpeedKnots = 20.0;
    public const double ReferenceBulkEmissionFactorTco2PerTonneNm = 0.0000092;
    public const double PropulsionFractionAtReferenceSpeed = 0.968;
    public const double AuxiliaryHotelFractionAtReferenceSpeed = 0.032;
    public const double CapeRerouteDistanceMultiplier = 1.34;

    public static readonly IReadOnlyList<EuEtsReferencePrice> EuEtsReferencePrices =
    [
        new("Q1_2026", "Q1 2026 EU ETS Reference", 75.36),
        new("Q2_2026", "Q2 2026 EU ETS Reference", 75.28),
        new("Q3_2026", "Q3 2026 EU ETS Reference", 82.32),
        new("CUSTOM", "Custom Stress Scenario", 110.00)
    ];

    public static readonly IReadOnlyList<PhaseOutYearFactor> PhaseOutSchedule =
    [
        new(2026, 0.025, 0.975, 1.10),
        new(2027, 0.050, 0.950, 1.20),
        new(2028, 0.100, 0.900, 1.30),
        new(2029, 0.225, 0.775, 1.30),
        new(2030, 0.485, 0.515, 1.30),
        new(2031, 0.610, 0.390, 1.30),
        new(2032, 0.735, 0.265, 1.30),
        new(2033, 0.860, 0.140, 1.30),
        new(2034, 1.000, 0.000, 1.30)
    ];

    public static readonly IReadOnlyList<CommodityProfile> Commodities =
    [
        new(
            Id: "steel-bf-bof",
            Name: "Hot-Rolled Steel Coil (BF-BOF)",
            CnCode: "7208",
            Sector: "Iron & Steel",
            ProductionRoute: "BF-BOF Coal Blast Furnace",
            OriginCountry: "Vietnam / India Integrated Corridor",
            SmelterHubName: "Ha Tinh / Odisha Integrated Mill",
            OreOriginName: "Port Hedland, Australia",
            OreLat: -20.31,
            OreLon: 118.58,
            SmelterLat: 18.08,
            SmelterLon: 106.42,
            DirectProcessIntensity: 1.98,
            DefaultValueDirect: 2.21,
            ElectricityMwhPerTonne: 0.42,
            GridIntensityGCo2PerKwh: 680,
            UpstreamOreIntensity: 0.24,
            EuEtsBenchmark: 1.328,
            IndirectCoveredByCbam: false,
            DefaultRenewablePpaPct: 10,
            DefaultForeignCarbonPriceEur: 0,
            SeaDistanceNm: 9850,
            CapexGreenUpgradeEurPerTonneYear: 185,
            GreenCounterpartId: "steel-green-eaf"),

        new(
            Id: "steel-green-eaf",
            Name: "Green Hydrogen DRI-EAF Steel Coil",
            CnCode: "7208",
            Sector: "Iron & Steel",
            ProductionRoute: "Green H2-DRI + Electric Arc Furnace",
            OriginCountry: "Vietnam / Nordic Green Steel Corridor",
            SmelterHubName: "Green H2-EAF Mill Complex",
            OreOriginName: "Port Hedland, Australia",
            OreLat: -20.31,
            OreLon: 118.58,
            SmelterLat: 18.08,
            SmelterLon: 106.42,
            DirectProcessIntensity: 0.34,
            DefaultValueDirect: 2.21,
            ElectricityMwhPerTonne: 0.78,
            GridIntensityGCo2PerKwh: 420,
            UpstreamOreIntensity: 0.16,
            EuEtsBenchmark: 1.328,
            IndirectCoveredByCbam: false,
            DefaultRenewablePpaPct: 85,
            DefaultForeignCarbonPriceEur: 12,
            SeaDistanceNm: 9850,
            CapexGreenUpgradeEurPerTonneYear: 185,
            GreenCounterpartId: "steel-green-eaf"),

        new(
            Id: "aluminium-coal",
            Name: "Unwrought Aluminium Ingot (Coal Smelter)",
            CnCode: "7601",
            Sector: "Aluminium",
            ProductionRoute: "Captive Coal Electrolysis Smelter",
            OriginCountry: "India (Odisha Smelter Hub)",
            SmelterHubName: "Jharsuguda Electrolysis Smelter",
            OreOriginName: "Weipa Bauxite, Australia",
            OreLat: -12.66,
            OreLon: 141.88,
            SmelterLat: 20.29,
            SmelterLon: 85.82,
            DirectProcessIntensity: 1.68,
            DefaultValueDirect: 2.05,
            ElectricityMwhPerTonne: 14.20,
            GridIntensityGCo2PerKwh: 820,
            UpstreamOreIntensity: 1.45,
            EuEtsBenchmark: 1.464,
            IndirectCoveredByCbam: false,
            DefaultRenewablePpaPct: 5,
            DefaultForeignCarbonPriceEur: 8,
            SeaDistanceNm: 7920,
            CapexGreenUpgradeEurPerTonneYear: 260,
            GreenCounterpartId: "aluminium-hydro"),

        new(
            Id: "aluminium-hydro",
            Name: "Unwrought Aluminium Ingot (Hydro Smelter)",
            CnCode: "7601",
            Sector: "Aluminium",
            ProductionRoute: "Low-Carbon Hydro Electrolysis Smelter",
            OriginCountry: "Hydro-Powered Export Corridor",
            SmelterHubName: "Hydro Smelter Terminal",
            OreOriginName: "Weipa Bauxite, Australia",
            OreLat: -12.66,
            OreLon: 141.88,
            SmelterLat: 20.29,
            SmelterLon: 85.82,
            DirectProcessIntensity: 1.38,
            DefaultValueDirect: 2.05,
            ElectricityMwhPerTonne: 13.40,
            GridIntensityGCo2PerKwh: 95,
            UpstreamOreIntensity: 0.85,
            EuEtsBenchmark: 1.464,
            IndirectCoveredByCbam: false,
            DefaultRenewablePpaPct: 92,
            DefaultForeignCarbonPriceEur: 22,
            SeaDistanceNm: 7920,
            CapexGreenUpgradeEurPerTonneYear: 260,
            GreenCounterpartId: "aluminium-hydro"),

        new(
            Id: "cement-clinker",
            Name: "Grey Portland Cement Clinker",
            CnCode: "2523",
            Sector: "Cement",
            ProductionRoute: "Dry-Process Rotary Kiln Calcination",
            OriginCountry: "Vietnam (Hai Phong Clinker Belt)",
            SmelterHubName: "Hai Phong Rotary Kiln Plant",
            OreOriginName: "Quang Ninh Limestone Quarry",
            OreLat: 21.02,
            OreLon: 107.18,
            SmelterLat: 20.84,
            SmelterLon: 106.68,
            DirectProcessIntensity: 0.83,
            DefaultValueDirect: 0.94,
            ElectricityMwhPerTonne: 0.14,
            GridIntensityGCo2PerKwh: 620,
            UpstreamOreIntensity: 0.07,
            EuEtsBenchmark: 0.693,
            IndirectCoveredByCbam: true,
            DefaultRenewablePpaPct: 15,
            DefaultForeignCarbonPriceEur: 0,
            SeaDistanceNm: 9980,
            CapexGreenUpgradeEurPerTonneYear: 92,
            GreenCounterpartId: "cement-clinker"),

        new(
            Id: "ammonia-fertilizer",
            Name: "Anhydrous Ammonia Fertilizer",
            CnCode: "2814",
            Sector: "Fertilizers",
            ProductionRoute: "Steam Methane Reforming (SMR)",
            OriginCountry: "North Africa / Gulf Corridor",
            SmelterHubName: "Jorf Lasfar Ammonia Complex",
            OreOriginName: "Ras Laffan Feedstock Hub",
            OreLat: 25.92,
            OreLon: 51.54,
            SmelterLat: 33.15,
            SmelterLon: -8.50,
            DirectProcessIntensity: 2.08,
            DefaultValueDirect: 2.46,
            ElectricityMwhPerTonne: 0.65,
            GridIntensityGCo2PerKwh: 540,
            UpstreamOreIntensity: 0.38,
            EuEtsBenchmark: 1.570,
            IndirectCoveredByCbam: true,
            DefaultRenewablePpaPct: 20,
            DefaultForeignCarbonPriceEur: 5,
            SeaDistanceNm: 1480,
            CapexGreenUpgradeEurPerTonneYear: 215,
            GreenCounterpartId: "ammonia-fertilizer")
    ];

    public static CommodityProfile GetRequired(string commodityId)
    {
        var match = Commodities.FirstOrDefault(
            c => string.Equals(c.Id, commodityId, StringComparison.OrdinalIgnoreCase));

        return match ?? throw new ArgumentException(
            $"Unknown CBAM commodityId '{commodityId}'. Supported values: {string.Join(", ", Commodities.Select(c => c.Id))}.",
            nameof(commodityId));
    }

    public static PhaseOutYearFactor GetPhaseOutForYear(int year)
    {
        if (year < 2026 || year > 2034)
        {
            throw new ArgumentOutOfRangeException(
                nameof(year),
                year,
                "EU CBAM Definitive Period reportingYear must be between 2026 and 2034.");
        }

        return PhaseOutSchedule.First(p => p.Year == year);
    }

    public static double GetDefaultMarkupFactor(int reportingYear, string dataReportingMode)
    {
        if (string.Equals(dataReportingMode, "actual", StringComparison.OrdinalIgnoreCase))
        {
            return 1.00;
        }

        if (!string.Equals(dataReportingMode, "default", StringComparison.OrdinalIgnoreCase))
        {
            throw new ArgumentException(
                $"Invalid dataReportingMode '{dataReportingMode}'. Expected 'actual' or 'default'.",
                nameof(dataReportingMode));
        }

        return reportingYear switch
        {
            <= 2026 => 1.10,
            2027 => 1.20,
            _ => 1.30
        };
    }

    public static double ResolveEuEtsPrice(string euEtsQuarter, double providedPriceEur)
    {
        if (string.Equals(euEtsQuarter, "CUSTOM", StringComparison.OrdinalIgnoreCase))
        {
            return providedPriceEur;
        }

        var reference = EuEtsReferencePrices.FirstOrDefault(
            r => string.Equals(r.QuarterId, euEtsQuarter, StringComparison.OrdinalIgnoreCase));

        return reference is not null && providedPriceEur <= 0
            ? reference.PriceEur
            : providedPriceEur;
    }
}
