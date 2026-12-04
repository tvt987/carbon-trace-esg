using System.Text.Json.Serialization;

namespace CarbonTrace.Core.Models;

public sealed record CommodityProfile(
    string Id,
    string Name,
    string CnCode,
    string Sector,
    string ProductionRoute,
    string OriginCountry,
    string SmelterHubName,
    string OreOriginName,
    double OreLat,
    double OreLon,
    double SmelterLat,
    double SmelterLon,
    double DirectProcessIntensity,
    double DefaultValueDirect,
    double ElectricityMwhPerTonne,
    double GridIntensityGCo2PerKwh,
    double UpstreamOreIntensity,
    double EuEtsBenchmark,
    bool IndirectCoveredByCbam,
    double DefaultRenewablePpaPct,
    double DefaultForeignCarbonPriceEur,
    double SeaDistanceNm,
    double CapexGreenUpgradeEurPerTonneYear,
    string GreenCounterpartId);

public sealed record EuEtsReferencePrice(
    string QuarterId,
    string Label,
    double PriceEur);

public sealed record PhaseOutYearFactor(
    int Year,
    double CbamFactor,
    double FreeAllocationRetention,
    double DefaultMarkupFactor);

public sealed record CbamCalculationRequest(
    string CommodityId,
    double Tonnes = 10000,
    int ReportingYear = 2026,
    string DataReportingMode = "actual",
    string EuEtsQuarter = "Q1_2026",
    double EuEtsPriceEur = 75.36,
    double RenewablePpaPct = 10,
    double? GridIntensityGCo2PerKwh = null,
    double ForeignCarbonPriceEurPerTco2 = 0,
    double VesselSpeedKnots = 20,
    string MaritimeRoute = "suez",
    bool IncludeIndirectOverride = false);

public sealed record CbamCalculationResult(
    string CommodityId,
    string CommodityName,
    string CnCode,
    string Sector,
    string ProductionRoute,
    string OriginCountry,
    double Tonnes,
    int ReportingYear,
    string DataReportingMode,
    string EuEtsQuarter,
    double EuEtsPriceEur,
    double DefaultMarkupFactor,
    double DefaultMarkupPenaltyPct,
    double CbamPhaseOutFactor,
    double FreeAllocationRetentionFactor,
    bool IndirectEmissionsApplicable,
    double DirectPerTonne,
    double Scope2ElectricityPerTonne,
    double ApplicableIndirectPerTonne,
    double UpstreamOrePerTonne,
    double SeaFreightPerTonne,
    double PortClearancePerTonne,
    double TotalCradleToBorderPerTonne,
    double DirectEmissionsTotal,
    double Scope2ElectricityTotal,
    double ApplicableIndirectTotal,
    double MarkedUpEmissionsTotal,
    double FreeAllocationAdjustmentTotal,
    double CarbonPricePaidAbroadCreditTotal,
    double CertificatesOwed,
    double TotalCbamTaxEur,
    double CbamTaxPerTonneEur,
    double DefaultValuePenaltyCostEur,
    double Scope1Total,
    double Scope2Total,
    double Scope3Total,
    double TotalCradleToBorderTotal,
    string MaritimeRoute,
    double EffectiveSeaDistanceNm,
    double VesselSpeedKnots,
    double TransitDays,
    double VoyageFuelFactor,
    double BunkerCo2SavingsPctVs20Kn,
    string ImoCiiRating);

public sealed record PhaseOutForecastRequest(
    string CommodityId,
    double AnnualTonnes = 50000,
    double BaseEuEtsPriceEur = 75.36,
    double EtsAnnualEscalationPct = 5.5,
    double RenewablePpaPct = 10,
    double GreenRenewablePpaPct = 85,
    double ForeignCarbonPriceEurPerTco2 = 0,
    double? CapexEurPerAnnualTonne = null);

public sealed record PhaseOutYearProjection(
    int Year,
    double CbamFactor,
    double FreeAllocationRetention,
    double DefaultMarkupFactor,
    double ProjectedEuEtsPriceEur,
    double BauDefaultTaxEur,
    double BauVerifiedTaxEur,
    double GreenRouteTaxEur,
    double AnnualSavingsVsVerifiedEur,
    double AnnualSavingsVsDefaultEur,
    double CumulativeSavingsVsVerifiedEur,
    double CumulativeSavingsVsDefaultEur);

public sealed record PhaseOutForecastResult(
    string CommodityId,
    string CommodityName,
    string GreenComparisonCommodityId,
    string GreenComparisonName,
    double AnnualTonnes,
    IReadOnlyList<PhaseOutYearProjection> Years,
    double TotalBauDefaultTaxEur,
    double TotalBauVerifiedTaxEur,
    double TotalGreenRouteTaxEur,
    double TotalNineYearSavingsVsVerifiedEur,
    double TotalNineYearSavingsVsDefaultEur,
    double EstimatedGreenCapexEur,
    int? PaybackYearVsVerified,
    int? PaybackYearVsDefault,
    double NineYearRoiPctVsVerified,
    double NineYearRoiPctVsDefault);

public sealed record SupplyChainOptimizationRequest(
    string CommodityId,
    double Tonnes = 10000,
    int ReportingYear = 2026,
    double EuEtsPriceEur = 75.36,
    double CurrentSpeedKnots = 20,
    double TargetSpeedKnots = 14,
    double CurrentRenewablePpaPct = 10,
    double TargetRenewablePpaPct = 80,
    string MaritimeRoute = "suez",
    double ForeignCarbonPriceEurPerTco2 = 0);

public sealed record SupplyChainOptimizationResult(
    CbamCalculationResult Baseline,
    CbamCalculationResult Optimized,
    double SeaFreightCo2SavedTonnes,
    double SeaFreightReductionPct,
    double TransitDaysDelta,
    double Scope2Co2SavedTonnes,
    double TotalCradleToBorderSavedTonnes,
    double TotalCradleToBorderReductionPct,
    double CbamTaxSavedEur,
    string ImoCiiBaselineRating,
    string ImoCiiOptimizedRating);

public sealed record DppIssueRequest(
    CbamCalculationRequest Calculation,
    string ImporterEori = "NL821495023B01",
    string InstallationId = "INST-VN-HT-0042",
    string VerifierAccreditationId = "EU-CBAM-VER-2026-DE-091",
    string? IssuedAtUtc = null);

public sealed record MerkleLeaf(
    string Stage,
    string CanonicalPayload,
    string Sha256);

public sealed record MerkleProvenance(
    string Algorithm,
    IReadOnlyList<MerkleLeaf> Leaves,
    string BranchLeft,
    string BranchRight,
    string MerkleRoot);

public sealed record QrMatrix(
    int Size,
    string Payload,
    IReadOnlyList<string> Rows);

public sealed record DigitalProductPassport(
    [property: JsonPropertyName("@context")] IReadOnlyList<string> Context,
    IReadOnlyList<string> Type,
    string Id,
    string Issuer,
    string IssuanceDate,
    string ImporterEori,
    string InstallationId,
    string VerifierAccreditationId,
    CbamCalculationResult Calculation,
    MerkleProvenance MerkleProvenance,
    QrMatrix QrMatrix,
    string CbamQuarterlyXmlPreview);

public sealed record SupplierOriginProfile(
    string OriginId,
    string OriginName,
    string CountryCode,
    string CommodityFamily,
    string CnCode,
    string ProductionRoute,
    string PortHub,
    bool IsVietnamOrigin,
    bool IsEeaLinkedEts,
    bool UsesSuezCorridor,
    double FobPriceEurPerTonne,
    double BaseSeaFreightCostEurPerTonne,
    double SeaDistanceNm,
    double DirectProcessIntensity,
    double DefaultValueDirect,
    double ElectricityMwhPerTonne,
    double GridIntensityGCo2PerKwh,
    double RenewablePpaPct,
    double BaselineDomesticCarbonPriceEur,
    double EuEtsBenchmark);

public sealed record SupplierBenchmarkRequest(
    string CommodityFamily = "steel",
    double Tonnes = 10000,
    int ReportingYear = 2026,
    string DataReportingMode = "actual",
    double EuEtsPriceEur = 75.36,
    double VietnamEtsPriceEurPerTco2 = 18.0,
    string MaritimeRoute = "suez",
    double VesselSpeedKnots = 18.0);

public sealed record SupplierOriginEvaluation(
    string OriginId,
    string OriginName,
    string CountryCode,
    string CnCode,
    string ProductionRoute,
    string PortHub,
    bool IsVietnamOrigin,
    bool IsEeaLinkedEts,
    int LandedCostRank,
    double DirectPerTonne,
    double Scope2PerTonne,
    double SeaFreightCo2PerTonne,
    double EffectiveSeaDistanceNm,
    double FobPriceEurPerTonne,
    double SeaFreightCostPerTonneEur,
    double CifBaseCostPerTonneEur,
    double DomesticCarbonPriceEurPerTco2,
    double GrossChargeableEmissionsTotal,
    double GrossCbamLiabilityEur,
    double GrossCbamPerTonneEur,
    double Art9CarbonCreditEur,
    double Art9CreditPerTonneEur,
    bool IsCreditCappedAtGrossCbam,
    double DomesticCarbonRevenueRetainedEur,
    double DomesticRetentionShareOfGrossPct,
    double NetCertificatesOwed,
    double NetEuCbamTariffEur,
    double NetEuCbamPerTonneEur,
    double TotalCarbonBurdenPerTonneEur,
    double TotalLandedCostPerTonneEur,
    double TotalLandedCostShipmentEur);

public sealed record SupplierBenchmarkResult(
    string CommodityFamily,
    string CnCode,
    double Tonnes,
    int ReportingYear,
    string DataReportingMode,
    double EuEtsPriceEur,
    double VietnamEtsPriceEurPerTco2,
    double CbamPhaseOutFactor,
    double FreeAllocationRetentionFactor,
    double DefaultMarkupFactor,
    string MaritimeRoute,
    double VesselSpeedKnots,
    IReadOnlyList<SupplierOriginEvaluation> Origins,
    string LowestLandedCostOriginId,
    string LowestLandedCostOriginName,
    double LowestLandedCostPerTonneEur,
    string LowestNetCbamOriginId,
    string LowestNetCbamOriginName,
    double LowestNetCbamPerTonneEur,
    double VietnamGrossCbamLiabilityEur,
    double VietnamArt9CreditEur,
    double VietnamDomesticRevenueRetainedEur,
    double VietnamNetEuCbamTariffEur,
    double VietnamRetentionShareOfGrossPct,
    bool VietnamCreditCappedAtGrossCbam,
    int VietnamLandedCostRank,
    double VietnamNetCbamSavingsVsIndiaEur,
    double VietnamNetCbamSavingsVsChinaEur,
    string BenchmarkAuditDigest);
