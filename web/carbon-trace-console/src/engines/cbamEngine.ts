import { sha256Hex } from "./sha256";

export type CommodityId =
  | "steel-bf-bof"
  | "steel-green-eaf"
  | "aluminium-coal"
  | "aluminium-hydro"
  | "cement-clinker"
  | "ammonia-fertilizer";

export type DataReportingMode = "actual" | "default";
export type EuEtsQuarterId = "Q1_2026" | "Q2_2026" | "Q3_2026" | "CUSTOM";
export type MaritimeRouteId = "suez" | "cape";

export interface CommodityProfile {
  id: CommodityId;
  name: string;
  cnCode: string;
  sector: string;
  productionRoute: string;
  originCountry: string;
  smelterHubName: string;
  oreOriginName: string;
  oreLat: number;
  oreLon: number;
  smelterLat: number;
  smelterLon: number;
  directProcessIntensity: number;
  defaultValueDirect: number;
  electricityMwhPerTonne: number;
  gridIntensityGCo2PerKwh: number;
  upstreamOreIntensity: number;
  euEtsBenchmark: number;
  indirectCoveredByCbam: boolean;
  defaultRenewablePpaPct: number;
  defaultForeignCarbonPriceEur: number;
  seaDistanceNm: number;
  capexGreenUpgradeEurPerTonneYear: number;
  greenCounterpartId: CommodityId;
}

export interface EuEtsReferencePrice {
  quarterId: EuEtsQuarterId;
  label: string;
  priceEur: number;
}

export interface PhaseOutYearFactor {
  year: number;
  cbamFactor: number;
  freeAllocationRetention: number;
  defaultMarkupFactor: number;
}

export interface CbamCalculationRequest {
  commodityId: CommodityId;
  tonnes: number;
  reportingYear: number;
  dataReportingMode: DataReportingMode;
  euEtsQuarter: EuEtsQuarterId;
  euEtsPriceEur: number;
  renewablePpaPct: number;
  gridIntensityGCo2PerKwh?: number | null;
  foreignCarbonPriceEurPerTco2: number;
  vesselSpeedKnots: number;
  maritimeRoute: MaritimeRouteId;
  includeIndirectOverride?: boolean;
}

export interface CbamCalculationResult {
  commodityId: CommodityId;
  commodityName: string;
  cnCode: string;
  sector: string;
  productionRoute: string;
  originCountry: string;
  tonnes: number;
  reportingYear: number;
  dataReportingMode: DataReportingMode;
  euEtsQuarter: EuEtsQuarterId;
  euEtsPriceEur: number;
  defaultMarkupFactor: number;
  defaultMarkupPenaltyPct: number;
  cbamPhaseOutFactor: number;
  freeAllocationRetentionFactor: number;
  indirectEmissionsApplicable: boolean;
  directPerTonne: number;
  scope2ElectricityPerTonne: number;
  applicableIndirectPerTonne: number;
  upstreamOrePerTonne: number;
  seaFreightPerTonne: number;
  portClearancePerTonne: number;
  totalCradleToBorderPerTonne: number;
  directEmissionsTotal: number;
  scope2ElectricityTotal: number;
  applicableIndirectTotal: number;
  markedUpEmissionsTotal: number;
  freeAllocationAdjustmentTotal: number;
  carbonPricePaidAbroadCreditTotal: number;
  certificatesOwed: number;
  totalCbamTaxEur: number;
  cbamTaxPerTonneEur: number;
  defaultValuePenaltyCostEur: number;
  scope1Total: number;
  scope2Total: number;
  scope3Total: number;
  totalCradleToBorderTotal: number;
  maritimeRoute: MaritimeRouteId;
  effectiveSeaDistanceNm: number;
  vesselSpeedKnots: number;
  transitDays: number;
  voyageFuelFactor: number;
  bunkerCo2SavingsPctVs20Kn: number;
  imoCiiRating: "A" | "B" | "C" | "D" | "E";
}

export interface PhaseOutForecastRequest {
  commodityId: CommodityId;
  annualTonnes: number;
  baseEuEtsPriceEur: number;
  etsAnnualEscalationPct: number;
  renewablePpaPct: number;
  greenRenewablePpaPct: number;
  foreignCarbonPriceEurPerTco2: number;
  capexEurPerAnnualTonne?: number | null;
}

export interface PhaseOutYearProjection {
  year: number;
  cbamFactor: number;
  freeAllocationRetention: number;
  defaultMarkupFactor: number;
  projectedEuEtsPriceEur: number;
  bauDefaultTaxEur: number;
  bauVerifiedTaxEur: number;
  greenRouteTaxEur: number;
  annualSavingsVsVerifiedEur: number;
  annualSavingsVsDefaultEur: number;
  cumulativeSavingsVsVerifiedEur: number;
  cumulativeSavingsVsDefaultEur: number;
}

export interface PhaseOutForecastResult {
  commodityId: CommodityId;
  commodityName: string;
  greenComparisonCommodityId: CommodityId;
  greenComparisonName: string;
  annualTonnes: number;
  years: PhaseOutYearProjection[];
  totalBauDefaultTaxEur: number;
  totalBauVerifiedTaxEur: number;
  totalGreenRouteTaxEur: number;
  totalNineYearSavingsVsVerifiedEur: number;
  totalNineYearSavingsVsDefaultEur: number;
  estimatedGreenCapexEur: number;
  paybackYearVsVerified: number | null;
  paybackYearVsDefault: number | null;
  nineYearRoiPctVsVerified: number;
  nineYearRoiPctVsDefault: number;
}

export interface SupplyChainOptimizationRequest {
  commodityId: CommodityId;
  tonnes: number;
  reportingYear: number;
  euEtsPriceEur: number;
  currentSpeedKnots: number;
  targetSpeedKnots: number;
  currentRenewablePpaPct: number;
  targetRenewablePpaPct: number;
  maritimeRoute: MaritimeRouteId;
  foreignCarbonPriceEurPerTco2: number;
}

export interface SupplyChainOptimizationResult {
  baseline: CbamCalculationResult;
  optimized: CbamCalculationResult;
  seaFreightCo2SavedTonnes: number;
  seaFreightReductionPct: number;
  transitDaysDelta: number;
  scope2Co2SavedTonnes: number;
  totalCradleToBorderSavedTonnes: number;
  totalCradleToBorderReductionPct: number;
  cbamTaxSavedEur: number;
  imoCiiBaselineRating: "A" | "B" | "C" | "D" | "E";
  imoCiiOptimizedRating: "A" | "B" | "C" | "D" | "E";
}

export interface DppIssueRequest {
  calculation: CbamCalculationRequest;
  importerEori: string;
  installationId: string;
  verifierAccreditationId: string;
  issuedAtUtc?: string | null;
}

export interface MerkleLeaf {
  stage: string;
  canonicalPayload: string;
  sha256: string;
}

export interface MerkleProvenance {
  algorithm: "SHA-256";
  leaves: MerkleLeaf[];
  branchLeft: string;
  branchRight: string;
  merkleRoot: string;
}

export interface QrMatrix {
  size: number;
  payload: string;
  rows: string[];
}

export interface DigitalProductPassport {
  "@context": string[];
  type: string[];
  id: string;
  issuer: string;
  issuanceDate: string;
  importerEori: string;
  installationId: string;
  verifierAccreditationId: string;
  calculation: CbamCalculationResult;
  merkleProvenance: MerkleProvenance;
  qrMatrix: QrMatrix;
  cbamQuarterlyXmlPreview: string;
}

export const PORT_CLEARANCE_EMISSIONS_PER_TONNE = 0.012;
export const REFERENCE_SPEED_KNOTS = 20.0;
export const REFERENCE_BULK_EMISSION_FACTOR = 0.0000092;
export const PROPULSION_FRACTION_AT_REF_SPEED = 0.968;
export const AUXILIARY_HOTEL_FRACTION_AT_REF_SPEED = 0.032;
export const CAPE_REROUTE_MULTIPLIER = 1.34;
export const DEFAULT_DPP_ISSUED_AT_UTC = "2026-04-15T09:00:00Z";
export const ISSUER_DID = "did:web:registry.carbontrace.eu:cbam-2026";
export const QR_SIZE = 25;

export const EU_ETS_REFERENCE_PRICES: readonly EuEtsReferencePrice[] = [
  { quarterId: "Q1_2026", label: "Q1 2026 EU ETS Reference", priceEur: 75.36 },
  { quarterId: "Q2_2026", label: "Q2 2026 EU ETS Reference", priceEur: 75.28 },
  { quarterId: "Q3_2026", label: "Q3 2026 EU ETS Reference", priceEur: 82.32 },
  { quarterId: "CUSTOM", label: "Custom Stress Scenario", priceEur: 110.0 }
];

export const PHASE_OUT_SCHEDULE: readonly PhaseOutYearFactor[] = [
  { year: 2026, cbamFactor: 0.025, freeAllocationRetention: 0.975, defaultMarkupFactor: 1.1 },
  { year: 2027, cbamFactor: 0.05, freeAllocationRetention: 0.95, defaultMarkupFactor: 1.2 },
  { year: 2028, cbamFactor: 0.1, freeAllocationRetention: 0.9, defaultMarkupFactor: 1.3 },
  { year: 2029, cbamFactor: 0.225, freeAllocationRetention: 0.775, defaultMarkupFactor: 1.3 },
  { year: 2030, cbamFactor: 0.485, freeAllocationRetention: 0.515, defaultMarkupFactor: 1.3 },
  { year: 2031, cbamFactor: 0.61, freeAllocationRetention: 0.39, defaultMarkupFactor: 1.3 },
  { year: 2032, cbamFactor: 0.735, freeAllocationRetention: 0.265, defaultMarkupFactor: 1.3 },
  { year: 2033, cbamFactor: 0.86, freeAllocationRetention: 0.14, defaultMarkupFactor: 1.3 },
  { year: 2034, cbamFactor: 1.0, freeAllocationRetention: 0.0, defaultMarkupFactor: 1.3 }
];

export const COMMODITY_CATALOG: readonly CommodityProfile[] = [
  {
    id: "steel-bf-bof",
    name: "Hot-Rolled Steel Coil (BF-BOF)",
    cnCode: "7208",
    sector: "Iron & Steel",
    productionRoute: "BF-BOF Coal Blast Furnace",
    originCountry: "Vietnam / India Integrated Corridor",
    smelterHubName: "Ha Tinh / Odisha Integrated Mill",
    oreOriginName: "Port Hedland, Australia",
    oreLat: -20.31,
    oreLon: 118.58,
    smelterLat: 18.08,
    smelterLon: 106.42,
    directProcessIntensity: 1.98,
    defaultValueDirect: 2.21,
    electricityMwhPerTonne: 0.42,
    gridIntensityGCo2PerKwh: 680,
    upstreamOreIntensity: 0.24,
    euEtsBenchmark: 1.328,
    indirectCoveredByCbam: false,
    defaultRenewablePpaPct: 10,
    defaultForeignCarbonPriceEur: 0,
    seaDistanceNm: 9850,
    capexGreenUpgradeEurPerTonneYear: 185,
    greenCounterpartId: "steel-green-eaf"
  },
  {
    id: "steel-green-eaf",
    name: "Green Hydrogen DRI-EAF Steel Coil",
    cnCode: "7208",
    sector: "Iron & Steel",
    productionRoute: "Green H2-DRI + Electric Arc Furnace",
    originCountry: "Vietnam / Nordic Green Steel Corridor",
    smelterHubName: "Green H2-EAF Mill Complex",
    oreOriginName: "Port Hedland, Australia",
    oreLat: -20.31,
    oreLon: 118.58,
    smelterLat: 18.08,
    smelterLon: 106.42,
    directProcessIntensity: 0.34,
    defaultValueDirect: 2.21,
    electricityMwhPerTonne: 0.78,
    gridIntensityGCo2PerKwh: 420,
    upstreamOreIntensity: 0.16,
    euEtsBenchmark: 1.328,
    indirectCoveredByCbam: false,
    defaultRenewablePpaPct: 85,
    defaultForeignCarbonPriceEur: 12,
    seaDistanceNm: 9850,
    capexGreenUpgradeEurPerTonneYear: 185,
    greenCounterpartId: "steel-green-eaf"
  },
  {
    id: "aluminium-coal",
    name: "Unwrought Aluminium Ingot (Coal Smelter)",
    cnCode: "7601",
    sector: "Aluminium",
    productionRoute: "Captive Coal Electrolysis Smelter",
    originCountry: "India (Odisha Smelter Hub)",
    smelterHubName: "Jharsuguda Electrolysis Smelter",
    oreOriginName: "Weipa Bauxite, Australia",
    oreLat: -12.66,
    oreLon: 141.88,
    smelterLat: 20.29,
    smelterLon: 85.82,
    directProcessIntensity: 1.68,
    defaultValueDirect: 2.05,
    electricityMwhPerTonne: 14.2,
    gridIntensityGCo2PerKwh: 820,
    upstreamOreIntensity: 1.45,
    euEtsBenchmark: 1.464,
    indirectCoveredByCbam: false,
    defaultRenewablePpaPct: 5,
    defaultForeignCarbonPriceEur: 8,
    seaDistanceNm: 7920,
    capexGreenUpgradeEurPerTonneYear: 260,
    greenCounterpartId: "aluminium-hydro"
  },
  {
    id: "aluminium-hydro",
    name: "Unwrought Aluminium Ingot (Hydro Smelter)",
    cnCode: "7601",
    sector: "Aluminium",
    productionRoute: "Low-Carbon Hydro Electrolysis Smelter",
    originCountry: "Hydro-Powered Export Corridor",
    smelterHubName: "Hydro Smelter Terminal",
    oreOriginName: "Weipa Bauxite, Australia",
    oreLat: -12.66,
    oreLon: 141.88,
    smelterLat: 20.29,
    smelterLon: 85.82,
    directProcessIntensity: 1.38,
    defaultValueDirect: 2.05,
    electricityMwhPerTonne: 13.4,
    gridIntensityGCo2PerKwh: 95,
    upstreamOreIntensity: 0.85,
    euEtsBenchmark: 1.464,
    indirectCoveredByCbam: false,
    defaultRenewablePpaPct: 92,
    defaultForeignCarbonPriceEur: 22,
    seaDistanceNm: 7920,
    capexGreenUpgradeEurPerTonneYear: 260,
    greenCounterpartId: "aluminium-hydro"
  },
  {
    id: "cement-clinker",
    name: "Grey Portland Cement Clinker",
    cnCode: "2523",
    sector: "Cement",
    productionRoute: "Dry-Process Rotary Kiln Calcination",
    originCountry: "Vietnam (Hai Phong Clinker Belt)",
    smelterHubName: "Hai Phong Rotary Kiln Plant",
    oreOriginName: "Quang Ninh Limestone Quarry",
    oreLat: 21.02,
    oreLon: 107.18,
    smelterLat: 20.84,
    smelterLon: 106.68,
    directProcessIntensity: 0.83,
    defaultValueDirect: 0.94,
    electricityMwhPerTonne: 0.14,
    gridIntensityGCo2PerKwh: 620,
    upstreamOreIntensity: 0.07,
    euEtsBenchmark: 0.693,
    indirectCoveredByCbam: true,
    defaultRenewablePpaPct: 15,
    defaultForeignCarbonPriceEur: 0,
    seaDistanceNm: 9980,
    capexGreenUpgradeEurPerTonneYear: 92,
    greenCounterpartId: "cement-clinker"
  },
  {
    id: "ammonia-fertilizer",
    name: "Anhydrous Ammonia Fertilizer",
    cnCode: "2814",
    sector: "Fertilizers",
    productionRoute: "Steam Methane Reforming (SMR)",
    originCountry: "North Africa / Gulf Corridor",
    smelterHubName: "Jorf Lasfar Ammonia Complex",
    oreOriginName: "Ras Laffan Feedstock Hub",
    oreLat: 25.92,
    oreLon: 51.54,
    smelterLat: 33.15,
    smelterLon: -8.5,
    directProcessIntensity: 2.08,
    defaultValueDirect: 2.46,
    electricityMwhPerTonne: 0.65,
    gridIntensityGCo2PerKwh: 540,
    upstreamOreIntensity: 0.38,
    euEtsBenchmark: 1.57,
    indirectCoveredByCbam: true,
    defaultRenewablePpaPct: 20,
    defaultForeignCarbonPriceEur: 5,
    seaDistanceNm: 1480,
    capexGreenUpgradeEurPerTonneYear: 215,
    greenCounterpartId: "ammonia-fertilizer"
  }
];

function roundAwayFromZero(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(value) * factor + Number.EPSILON)) / factor;
}

const round2 = (v: number): number => roundAwayFromZero(v, 2);
const round4 = (v: number): number => roundAwayFromZero(v, 4);

export function getCommodityProfile(commodityId: string): CommodityProfile {
  const found = COMMODITY_CATALOG.find(
    (c) => c.id.toLowerCase() === commodityId.toLowerCase()
  );
  if (!found) {
    throw new Error(`Unknown CBAM commodityId '${commodityId}'.`);
  }
  return found;
}

export function getPhaseOutForYear(year: number): PhaseOutYearFactor {
  const entry = PHASE_OUT_SCHEDULE.find((p) => p.year === year);
  if (!entry) {
    throw new Error(`EU CBAM reportingYear must be between 2026 and 2034 (received ${year}).`);
  }
  return entry;
}

export function getDefaultMarkupFactor(year: number, mode: DataReportingMode): number {
  if (mode === "actual") return 1.0;
  if (year <= 2026) return 1.1;
  if (year === 2027) return 1.2;
  return 1.3;
}

export function resolveImoCiiRating(voyageFuelFactor: number): "A" | "B" | "C" | "D" | "E" {
  if (voyageFuelFactor <= 0.62) return "A";
  if (voyageFuelFactor <= 0.78) return "B";
  if (voyageFuelFactor <= 0.96) return "C";
  if (voyageFuelFactor <= 1.12) return "D";
  return "E";
}

export function calculateCbam(request: CbamCalculationRequest): CbamCalculationResult {
  if (request.tonnes <= 0) throw new Error("tonnes must be greater than zero.");
  if (request.reportingYear < 2026 || request.reportingYear > 2034) {
    throw new Error("reportingYear must be between 2026 and 2034.");
  }
  if (request.euEtsPriceEur < 50 || request.euEtsPriceEur > 160) {
    throw new Error("euEtsPriceEur must be between 50 and 160 EUR/tCO2e.");
  }
  if (request.renewablePpaPct < 0 || request.renewablePpaPct > 100) {
    throw new Error("renewablePpaPct must be between 0 and 100.");
  }
  if (request.foreignCarbonPriceEurPerTco2 < 0) {
    throw new Error("foreignCarbonPriceEurPerTco2 cannot be negative.");
  }
  if (request.vesselSpeedKnots < 10 || request.vesselSpeedKnots > 24) {
    throw new Error("vesselSpeedKnots must be between 10 and 24 knots.");
  }

  const profile = getCommodityProfile(request.commodityId);
  const phaseOut = getPhaseOutForYear(request.reportingYear);
  const defaultMarkupFactor = getDefaultMarkupFactor(request.reportingYear, request.dataReportingMode);
  const euEtsPriceEur = request.euEtsPriceEur;
  const gridIntensity = request.gridIntensityGCo2PerKwh ?? profile.gridIntensityGCo2PerKwh;

  const directPerTonne =
    request.dataReportingMode === "default"
      ? profile.defaultValueDirect
      : profile.directProcessIntensity;

  const effectiveGrid = gridIntensity * (1 - request.renewablePpaPct / 100);
  const scope2PerTonne = (profile.electricityMwhPerTonne * effectiveGrid) / 1000;
  const indirectApplicable = profile.indirectCoveredByCbam || Boolean(request.includeIndirectOverride);
  const applicableIndirectPerTonne = indirectApplicable ? scope2PerTonne : 0;

  // Maritime Scope 3: IMO CII cubic speed-power law
  const routeMultiplier = request.maritimeRoute === "cape" ? CAPE_REROUTE_MULTIPLIER : 1.0;
  const effectiveSeaDistanceNm = profile.seaDistanceNm * routeMultiplier;
  const speedRatio = request.vesselSpeedKnots / REFERENCE_SPEED_KNOTS;
  const voyageFuelFactor =
    PROPULSION_FRACTION_AT_REF_SPEED * speedRatio * speedRatio +
    AUXILIARY_HOTEL_FRACTION_AT_REF_SPEED * (1 / speedRatio);
  const bunkerCo2SavingsPctVs20Kn = (1 - voyageFuelFactor) * 100;
  const seaFreightPerTonne =
    effectiveSeaDistanceNm * REFERENCE_BULK_EMISSION_FACTOR * voyageFuelFactor;
  const transitDays = effectiveSeaDistanceNm / (request.vesselSpeedKnots * 24);
  const imoCiiRating = resolveImoCiiRating(voyageFuelFactor);

  const upstreamOrePerTonne = profile.upstreamOreIntensity;
  const portClearancePerTonne = PORT_CLEARANCE_EMISSIONS_PER_TONNE;
  const totalCradleToBorderPerTonne =
    directPerTonne +
    scope2PerTonne +
    upstreamOrePerTonne +
    seaFreightPerTonne +
    portClearancePerTonne;

  const directEmissionsTotal = directPerTonne * request.tonnes;
  const scope2ElectricityTotal = scope2PerTonne * request.tonnes;
  const applicableIndirectTotal = applicableIndirectPerTonne * request.tonnes;

  const markedUpEmissionsTotal =
    (directEmissionsTotal + applicableIndirectTotal) * defaultMarkupFactor;
  const freeAllocationAdjustmentTotal =
    profile.euEtsBenchmark * phaseOut.freeAllocationRetention * request.tonnes;

  const preCreditChargeable = Math.max(0, markedUpEmissionsTotal - freeAllocationAdjustmentTotal);
  const effectiveAbroadRatio = Math.min(
    1,
    Math.max(0, request.foreignCarbonPriceEurPerTco2 / euEtsPriceEur)
  );
  const carbonPricePaidAbroadCreditTotal = preCreditChargeable * effectiveAbroadRatio;

  const certificatesOwed = Math.max(
    0,
    markedUpEmissionsTotal - freeAllocationAdjustmentTotal - carbonPricePaidAbroadCreditTotal
  );
  const totalCbamTaxEur = certificatesOwed * euEtsPriceEur;
  const cbamTaxPerTonneEur = totalCbamTaxEur / request.tonnes;

  let defaultValuePenaltyCostEur = 0;
  if (request.dataReportingMode === "default") {
    const actualCounterfactual = calculateCbam({
      ...request,
      dataReportingMode: "actual"
    });
    defaultValuePenaltyCostEur = Math.max(0, totalCbamTaxEur - actualCounterfactual.totalCbamTaxEur);
  }

  const scope1Total = directEmissionsTotal;
  const scope2Total = scope2ElectricityTotal;
  const scope3Total =
    (upstreamOrePerTonne + seaFreightPerTonne + portClearancePerTonne) * request.tonnes;
  const totalCradleToBorderTotal = scope1Total + scope2Total + scope3Total;

  return {
    commodityId: profile.id,
    commodityName: profile.name,
    cnCode: profile.cnCode,
    sector: profile.sector,
    productionRoute: profile.productionRoute,
    originCountry: profile.originCountry,
    tonnes: round2(request.tonnes),
    reportingYear: request.reportingYear,
    dataReportingMode: request.dataReportingMode,
    euEtsQuarter: request.euEtsQuarter,
    euEtsPriceEur: round2(euEtsPriceEur),
    defaultMarkupFactor: round4(defaultMarkupFactor),
    defaultMarkupPenaltyPct: round2((defaultMarkupFactor - 1) * 100),
    cbamPhaseOutFactor: round4(phaseOut.cbamFactor),
    freeAllocationRetentionFactor: round4(phaseOut.freeAllocationRetention),
    indirectEmissionsApplicable: indirectApplicable,
    directPerTonne: round4(directPerTonne),
    scope2ElectricityPerTonne: round4(scope2PerTonne),
    applicableIndirectPerTonne: round4(applicableIndirectPerTonne),
    upstreamOrePerTonne: round4(upstreamOrePerTonne),
    seaFreightPerTonne: round4(seaFreightPerTonne),
    portClearancePerTonne: round4(portClearancePerTonne),
    totalCradleToBorderPerTonne: round4(totalCradleToBorderPerTonne),
    directEmissionsTotal: round2(directEmissionsTotal),
    scope2ElectricityTotal: round2(scope2ElectricityTotal),
    applicableIndirectTotal: round2(applicableIndirectTotal),
    markedUpEmissionsTotal: round2(markedUpEmissionsTotal),
    freeAllocationAdjustmentTotal: round2(freeAllocationAdjustmentTotal),
    carbonPricePaidAbroadCreditTotal: round2(carbonPricePaidAbroadCreditTotal),
    certificatesOwed: round4(certificatesOwed),
    totalCbamTaxEur: round2(totalCbamTaxEur),
    cbamTaxPerTonneEur: round2(cbamTaxPerTonneEur),
    defaultValuePenaltyCostEur: round2(defaultValuePenaltyCostEur),
    scope1Total: round2(scope1Total),
    scope2Total: round2(scope2Total),
    scope3Total: round2(scope3Total),
    totalCradleToBorderTotal: round2(totalCradleToBorderTotal),
    maritimeRoute: request.maritimeRoute,
    effectiveSeaDistanceNm: round2(effectiveSeaDistanceNm),
    vesselSpeedKnots: round2(request.vesselSpeedKnots),
    transitDays: round2(transitDays),
    voyageFuelFactor: round4(voyageFuelFactor),
    bunkerCo2SavingsPctVs20Kn: round2(bunkerCo2SavingsPctVs20Kn),
    imoCiiRating
  };
}

function getGreenDecarbonizedDirectIntensity(
  baseline: CommodityProfile,
  greenProfile: CommodityProfile
): number {
  if (baseline.id === "cement-clinker") return 0.48;
  if (baseline.id === "ammonia-fertilizer") return 0.28;
  return greenProfile.directProcessIntensity;
}

function calculateTaxForYear(
  profile: CommodityProfile,
  directPerTonne: number,
  phaseOut: PhaseOutYearFactor,
  markupFactor: number,
  tonnes: number,
  euEtsPriceEur: number,
  renewablePpaPct: number,
  foreignCarbonPriceEur: number
): number {
  const effectiveGrid = profile.gridIntensityGCo2PerKwh * (1 - renewablePpaPct / 100);
  const scope2PerTonne = (profile.electricityMwhPerTonne * effectiveGrid) / 1000;
  const applicableIndirect = profile.indirectCoveredByCbam ? scope2PerTonne : 0;

  const markedUpTotal = (directPerTonne + applicableIndirect) * markupFactor * tonnes;
  const freeAllocTotal = profile.euEtsBenchmark * phaseOut.freeAllocationRetention * tonnes;
  const preCredit = Math.max(0, markedUpTotal - freeAllocTotal);
  const abroadRatio = Math.min(1, Math.max(0, foreignCarbonPriceEur / euEtsPriceEur));
  const creditTotal = preCredit * abroadRatio;
  const certificatesOwed = Math.max(0, markedUpTotal - freeAllocTotal - creditTotal);

  return certificatesOwed * euEtsPriceEur;
}

export function forecastPhaseOut(request: PhaseOutForecastRequest): PhaseOutForecastResult {
  if (request.annualTonnes <= 0) throw new Error("annualTonnes must be greater than zero.");
  if (request.baseEuEtsPriceEur < 50 || request.baseEuEtsPriceEur > 160) {
    throw new Error("baseEuEtsPriceEur must be between 50 and 160.");
  }
  if (request.etsAnnualEscalationPct < 0 || request.etsAnnualEscalationPct > 25) {
    throw new Error("etsAnnualEscalationPct must be between 0 and 25.");
  }

  const baselineProfile = getCommodityProfile(request.commodityId);
  const greenProfile = getCommodityProfile(baselineProfile.greenCounterpartId);
  const greenComparisonName =
    baselineProfile.id === "cement-clinker"
      ? "Low-Carbon CCUS + Calcined Clay Clinker"
      : baselineProfile.id === "ammonia-fertilizer"
        ? "Green Electrolytic H2 Ammonia"
        : greenProfile.name;

  const capexPerTonne =
    request.capexEurPerAnnualTonne ?? baselineProfile.capexGreenUpgradeEurPerTonneYear;
  const estimatedCapex = capexPerTonne * request.annualTonnes;

  const years: PhaseOutYearProjection[] = [];
  let cumulativeSavingsVsVerified = 0;
  let cumulativeSavingsVsDefault = 0;
  let totalBauDefault = 0;
  let totalBauVerified = 0;
  let totalGreen = 0;
  let paybackYearVsVerified: number | null = null;
  let paybackYearVsDefault: number | null = null;

  for (let i = 0; i < PHASE_OUT_SCHEDULE.length; i++) {
    const entry = PHASE_OUT_SCHEDULE[i];
    const projectedEtsPrice =
      request.baseEuEtsPriceEur * Math.pow(1 + request.etsAnnualEscalationPct / 100, i);

    const bauDefault = calculateTaxForYear(
      baselineProfile,
      baselineProfile.defaultValueDirect,
      entry,
      entry.defaultMarkupFactor,
      request.annualTonnes,
      projectedEtsPrice,
      request.renewablePpaPct,
      request.foreignCarbonPriceEurPerTco2
    );

    const bauVerified = calculateTaxForYear(
      baselineProfile,
      baselineProfile.directProcessIntensity,
      entry,
      1.0,
      request.annualTonnes,
      projectedEtsPrice,
      request.renewablePpaPct,
      request.foreignCarbonPriceEurPerTco2
    );

    const greenDirect = getGreenDecarbonizedDirectIntensity(baselineProfile, greenProfile);
    const greenTax = calculateTaxForYear(
      greenProfile,
      greenDirect,
      entry,
      1.0,
      request.annualTonnes,
      projectedEtsPrice,
      request.greenRenewablePpaPct,
      request.foreignCarbonPriceEurPerTco2
    );

    const annualSavingsVsVerified = Math.max(0, bauVerified - greenTax);
    const annualSavingsVsDefault = Math.max(0, bauDefault - greenTax);

    cumulativeSavingsVsVerified += annualSavingsVsVerified;
    cumulativeSavingsVsDefault += annualSavingsVsDefault;

    if (
      paybackYearVsVerified === null &&
      estimatedCapex > 0 &&
      cumulativeSavingsVsVerified >= estimatedCapex
    ) {
      paybackYearVsVerified = entry.year;
    }

    if (
      paybackYearVsDefault === null &&
      estimatedCapex > 0 &&
      cumulativeSavingsVsDefault >= estimatedCapex
    ) {
      paybackYearVsDefault = entry.year;
    }

    totalBauDefault += bauDefault;
    totalBauVerified += bauVerified;
    totalGreen += greenTax;

    years.push({
      year: entry.year,
      cbamFactor: round4(entry.cbamFactor),
      freeAllocationRetention: round4(entry.freeAllocationRetention),
      defaultMarkupFactor: round4(entry.defaultMarkupFactor),
      projectedEuEtsPriceEur: round2(projectedEtsPrice),
      bauDefaultTaxEur: round2(bauDefault),
      bauVerifiedTaxEur: round2(bauVerified),
      greenRouteTaxEur: round2(greenTax),
      annualSavingsVsVerifiedEur: round2(annualSavingsVsVerified),
      annualSavingsVsDefaultEur: round2(annualSavingsVsDefault),
      cumulativeSavingsVsVerifiedEur: round2(cumulativeSavingsVsVerified),
      cumulativeSavingsVsDefaultEur: round2(cumulativeSavingsVsDefault)
    });
  }

  const roiVsVerified =
    estimatedCapex > 0
      ? ((cumulativeSavingsVsVerified - estimatedCapex) / estimatedCapex) * 100
      : 0;
  const roiVsDefault =
    estimatedCapex > 0
      ? ((cumulativeSavingsVsDefault - estimatedCapex) / estimatedCapex) * 100
      : 0;

  return {
    commodityId: baselineProfile.id,
    commodityName: baselineProfile.name,
    greenComparisonCommodityId: greenProfile.id,
    greenComparisonName,
    annualTonnes: round2(request.annualTonnes),
    years,
    totalBauDefaultTaxEur: round2(totalBauDefault),
    totalBauVerifiedTaxEur: round2(totalBauVerified),
    totalGreenRouteTaxEur: round2(totalGreen),
    totalNineYearSavingsVsVerifiedEur: round2(cumulativeSavingsVsVerified),
    totalNineYearSavingsVsDefaultEur: round2(cumulativeSavingsVsDefault),
    estimatedGreenCapexEur: round2(estimatedCapex),
    paybackYearVsVerified,
    paybackYearVsDefault,
    nineYearRoiPctVsVerified: round2(roiVsVerified),
    nineYearRoiPctVsDefault: round2(roiVsDefault)
  };
}

export function optimizeSupplyChain(
  request: SupplyChainOptimizationRequest
): SupplyChainOptimizationResult {
  const baseline = calculateCbam({
    commodityId: request.commodityId,
    tonnes: request.tonnes,
    reportingYear: request.reportingYear,
    dataReportingMode: "actual",
    euEtsQuarter: "CUSTOM",
    euEtsPriceEur: request.euEtsPriceEur,
    renewablePpaPct: request.currentRenewablePpaPct,
    foreignCarbonPriceEurPerTco2: request.foreignCarbonPriceEurPerTco2,
    vesselSpeedKnots: request.currentSpeedKnots,
    maritimeRoute: request.maritimeRoute
  });

  const optimized = calculateCbam({
    commodityId: request.commodityId,
    tonnes: request.tonnes,
    reportingYear: request.reportingYear,
    dataReportingMode: "actual",
    euEtsQuarter: "CUSTOM",
    euEtsPriceEur: request.euEtsPriceEur,
    renewablePpaPct: request.targetRenewablePpaPct,
    foreignCarbonPriceEurPerTco2: request.foreignCarbonPriceEurPerTco2,
    vesselSpeedKnots: request.targetSpeedKnots,
    maritimeRoute: request.maritimeRoute
  });

  const baselineSeaTotal = baseline.seaFreightPerTonne * baseline.tonnes;
  const optimizedSeaTotal = optimized.seaFreightPerTonne * optimized.tonnes;
  const seaSaved = baselineSeaTotal - optimizedSeaTotal;
  const seaReductionPct = baselineSeaTotal > 0 ? (seaSaved / baselineSeaTotal) * 100 : 0;

  const scope2Saved = baseline.scope2Total - optimized.scope2Total;
  const totalSaved = baseline.totalCradleToBorderTotal - optimized.totalCradleToBorderTotal;
  const totalReductionPct =
    baseline.totalCradleToBorderTotal > 0
      ? (totalSaved / baseline.totalCradleToBorderTotal) * 100
      : 0;

  return {
    baseline,
    optimized,
    seaFreightCo2SavedTonnes: round2(seaSaved),
    seaFreightReductionPct: round2(seaReductionPct),
    transitDaysDelta: round2(optimized.transitDays - baseline.transitDays),
    scope2Co2SavedTonnes: round2(scope2Saved),
    totalCradleToBorderSavedTonnes: round2(totalSaved),
    totalCradleToBorderReductionPct: round2(totalReductionPct),
    cbamTaxSavedEur: round2(baseline.totalCbamTaxEur - optimized.totalCbamTaxEur),
    imoCiiBaselineRating: baseline.imoCiiRating,
    imoCiiOptimizedRating: optimized.imoCiiRating
  };
}

export function buildDeterministicQrMatrix(payload: string, merkleRoot: string): QrMatrix {
  const grid: boolean[][] = Array.from({ length: QR_SIZE }, () =>
    Array.from({ length: QR_SIZE }, () => false)
  );
  const reserved: boolean[][] = Array.from({ length: QR_SIZE }, () =>
    Array.from({ length: QR_SIZE }, () => false)
  );

  const placeFinder = (top: number, left: number): void => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= QR_SIZE || cc < 0 || cc >= QR_SIZE) continue;
        reserved[rr][cc] = true;
        if (r < 0 || r > 6 || c < 0 || c > 6) {
          grid[rr][cc] = false;
          continue;
        }
        const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[rr][cc] = isOuter || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, QR_SIZE - 7);
  placeFinder(QR_SIZE - 7, 0);

  for (let r = 16; r <= 20; r++) {
    for (let c = 16; c <= 20; c++) {
      reserved[r][c] = true;
      const isEdge = r === 16 || r === 20 || c === 16 || c === 20;
      const isDot = r === 18 && c === 18;
      grid[r][c] = isEdge || isDot;
    }
  }

  for (let i = 8; i < QR_SIZE - 8; i++) {
    reserved[6][i] = true;
    grid[6][i] = i % 2 === 0;
    reserved[i][6] = true;
    grid[i][6] = i % 2 === 0;
  }

  const bitStream: boolean[] = [];
  for (let block = 0; block < 4; block++) {
    const hex = sha256Hex(`${payload}|${merkleRoot}|QRB${block}`);
    for (let i = 0; i < hex.length; i++) {
      const nibble = parseInt(hex[i], 16);
      bitStream.push((nibble & 8) !== 0);
      bitStream.push((nibble & 4) !== 0);
      bitStream.push((nibble & 2) !== 0);
      bitStream.push((nibble & 1) !== 0);
    }
  }

  let bitIdx = 0;
  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) {
      if (reserved[r][c]) continue;
      const rawBit = bitStream[bitIdx % bitStream.length];
      grid[r][c] = (r + c) % 2 === 0 ? !rawBit : rawBit;
      bitIdx++;
    }
  }

  const rows = grid.map((row) => row.map((cell) => (cell ? "1" : "0")).join(""));
  return { size: QR_SIZE, payload, rows };
}

export type CommodityFamily = "steel" | "aluminium";
export type SupplierOriginId =
  | "vietnam"
  | "india-bf-bof"
  | "turkey-eaf"
  | "china-coal"
  | "norway-hydro";

export interface SupplierOriginProfile {
  originId: SupplierOriginId;
  originName: string;
  countryCode: string;
  commodityFamily: CommodityFamily;
  cnCode: string;
  productionRoute: string;
  portHub: string;
  isVietnamOrigin: boolean;
  isEeaLinkedEts: boolean;
  usesSuezCorridor: boolean;
  fobPriceEurPerTonne: number;
  baseSeaFreightCostEurPerTonne: number;
  seaDistanceNm: number;
  directProcessIntensity: number;
  defaultValueDirect: number;
  electricityMwhPerTonne: number;
  gridIntensityGCo2PerKwh: number;
  renewablePpaPct: number;
  baselineDomesticCarbonPriceEur: number;
  euEtsBenchmark: number;
}

export interface SupplierBenchmarkRequest {
  commodityFamily: CommodityFamily;
  tonnes: number;
  reportingYear: number;
  dataReportingMode: DataReportingMode;
  euEtsPriceEur: number;
  vietnamEtsPriceEurPerTco2: number;
  maritimeRoute: MaritimeRouteId;
  vesselSpeedKnots: number;
}

export interface SupplierOriginEvaluation {
  originId: SupplierOriginId;
  originName: string;
  countryCode: string;
  cnCode: string;
  productionRoute: string;
  portHub: string;
  isVietnamOrigin: boolean;
  isEeaLinkedEts: boolean;
  landedCostRank: number;
  directPerTonne: number;
  scope2PerTonne: number;
  seaFreightCo2PerTonne: number;
  effectiveSeaDistanceNm: number;
  fobPriceEurPerTonne: number;
  seaFreightCostPerTonneEur: number;
  cifBaseCostPerTonneEur: number;
  domesticCarbonPriceEurPerTco2: number;
  grossChargeableEmissionsTotal: number;
  grossCbamLiabilityEur: number;
  grossCbamPerTonneEur: number;
  art9CarbonCreditEur: number;
  art9CreditPerTonneEur: number;
  isCreditCappedAtGrossCbam: boolean;
  domesticCarbonRevenueRetainedEur: number;
  domesticRetentionShareOfGrossPct: number;
  netCertificatesOwed: number;
  netEuCbamTariffEur: number;
  netEuCbamPerTonneEur: number;
  totalCarbonBurdenPerTonneEur: number;
  totalLandedCostPerTonneEur: number;
  totalLandedCostShipmentEur: number;
}

export interface SupplierBenchmarkResult {
  commodityFamily: CommodityFamily;
  cnCode: string;
  tonnes: number;
  reportingYear: number;
  dataReportingMode: DataReportingMode;
  euEtsPriceEur: number;
  vietnamEtsPriceEurPerTco2: number;
  cbamPhaseOutFactor: number;
  freeAllocationRetentionFactor: number;
  defaultMarkupFactor: number;
  maritimeRoute: MaritimeRouteId;
  vesselSpeedKnots: number;
  origins: SupplierOriginEvaluation[];
  lowestLandedCostOriginId: SupplierOriginId;
  lowestLandedCostOriginName: string;
  lowestLandedCostPerTonneEur: number;
  lowestNetCbamOriginId: SupplierOriginId;
  lowestNetCbamOriginName: string;
  lowestNetCbamPerTonneEur: number;
  vietnamGrossCbamLiabilityEur: number;
  vietnamArt9CreditEur: number;
  vietnamDomesticRevenueRetainedEur: number;
  vietnamNetEuCbamTariffEur: number;
  vietnamRetentionShareOfGrossPct: number;
  vietnamCreditCappedAtGrossCbam: boolean;
  vietnamLandedCostRank: number;
  vietnamNetCbamSavingsVsIndiaEur: number;
  vietnamNetCbamSavingsVsChinaEur: number;
  benchmarkAuditDigest: string;
}

export const CAPE_FREIGHT_COST_MULTIPLIER = 1.28;

export const SUPPLIER_ORIGIN_CATALOG: readonly SupplierOriginProfile[] = [
  {
    originId: "vietnam",
    originName: "Vietnam Steel (Ha Tinh)",
    countryCode: "VN",
    commodityFamily: "steel",
    cnCode: "7208",
    productionRoute: "BF-BOF + EAF Blended (VN-ETS Pilot)",
    portHub: "Vung Ang Port -> Rotterdam",
    isVietnamOrigin: true,
    isEeaLinkedEts: false,
    usesSuezCorridor: true,
    fobPriceEurPerTonne: 585.0,
    baseSeaFreightCostEurPerTonne: 44.0,
    seaDistanceNm: 9850,
    directProcessIntensity: 1.92,
    defaultValueDirect: 2.21,
    electricityMwhPerTonne: 0.45,
    gridIntensityGCo2PerKwh: 650,
    renewablePpaPct: 20,
    baselineDomesticCarbonPriceEur: 18.0,
    euEtsBenchmark: 1.328
  },
  {
    originId: "india-bf-bof",
    originName: "India BF-BOF (Odisha)",
    countryCode: "IN",
    commodityFamily: "steel",
    cnCode: "7208",
    productionRoute: "Captive Coal BF-BOF Integrated Mill",
    portHub: "Paradip Port -> Rotterdam",
    isVietnamOrigin: false,
    isEeaLinkedEts: false,
    usesSuezCorridor: true,
    fobPriceEurPerTonne: 562.0,
    baseSeaFreightCostEurPerTonne: 39.0,
    seaDistanceNm: 7920,
    directProcessIntensity: 2.38,
    defaultValueDirect: 2.58,
    electricityMwhPerTonne: 0.48,
    gridIntensityGCo2PerKwh: 820,
    renewablePpaPct: 8,
    baselineDomesticCarbonPriceEur: 4.0,
    euEtsBenchmark: 1.328
  },
  {
    originId: "turkey-eaf",
    originName: "Turkey EAF (Iskenderun)",
    countryCode: "TR",
    commodityFamily: "steel",
    cnCode: "7208",
    productionRoute: "Scrap Electric Arc Furnace (EAF)",
    portHub: "Iskenderun Port -> Rotterdam",
    isVietnamOrigin: false,
    isEeaLinkedEts: false,
    usesSuezCorridor: false,
    fobPriceEurPerTonne: 618.0,
    baseSeaFreightCostEurPerTonne: 22.0,
    seaDistanceNm: 3150,
    directProcessIntensity: 0.62,
    defaultValueDirect: 1.05,
    electricityMwhPerTonne: 0.66,
    gridIntensityGCo2PerKwh: 440,
    renewablePpaPct: 35,
    baselineDomesticCarbonPriceEur: 12.0,
    euEtsBenchmark: 1.328
  },
  {
    originId: "china-coal",
    originName: "China Coal (Tangshan)",
    countryCode: "CN",
    commodityFamily: "steel",
    cnCode: "7208",
    productionRoute: "High-Coal BF-BOF Blast Furnace",
    portHub: "Tianjin Port -> Rotterdam",
    isVietnamOrigin: false,
    isEeaLinkedEts: false,
    usesSuezCorridor: true,
    fobPriceEurPerTonne: 548.0,
    baseSeaFreightCostEurPerTonne: 48.0,
    seaDistanceNm: 11200,
    directProcessIntensity: 2.18,
    defaultValueDirect: 2.42,
    electricityMwhPerTonne: 0.46,
    gridIntensityGCo2PerKwh: 610,
    renewablePpaPct: 12,
    baselineDomesticCarbonPriceEur: 13.5,
    euEtsBenchmark: 1.328
  },
  {
    originId: "norway-hydro",
    originName: "Norway Hydro (Mo i Rana)",
    countryCode: "NO",
    commodityFamily: "steel",
    cnCode: "7208",
    productionRoute: "100% Hydro DRI-EAF (EEA EU-ETS)",
    portHub: "Mo i Rana -> Rotterdam",
    isVietnamOrigin: false,
    isEeaLinkedEts: true,
    usesSuezCorridor: false,
    fobPriceEurPerTonne: 668.0,
    baseSeaFreightCostEurPerTonne: 14.0,
    seaDistanceNm: 1050,
    directProcessIntensity: 0.31,
    defaultValueDirect: 0.55,
    electricityMwhPerTonne: 0.78,
    gridIntensityGCo2PerKwh: 18,
    renewablePpaPct: 98,
    baselineDomesticCarbonPriceEur: 75.36,
    euEtsBenchmark: 1.328
  },
  {
    originId: "vietnam",
    originName: "Vietnam Aluminium (Lam Dong)",
    countryCode: "VN",
    commodityFamily: "aluminium",
    cnCode: "7601",
    productionRoute: "Alumina-Smelter Blended Grid (VN-ETS)",
    portHub: "Cai Mep Port -> Rotterdam",
    isVietnamOrigin: true,
    isEeaLinkedEts: false,
    usesSuezCorridor: true,
    fobPriceEurPerTonne: 2240.0,
    baseSeaFreightCostEurPerTonne: 46.0,
    seaDistanceNm: 9680,
    directProcessIntensity: 1.62,
    defaultValueDirect: 2.05,
    electricityMwhPerTonne: 13.8,
    gridIntensityGCo2PerKwh: 650,
    renewablePpaPct: 25,
    baselineDomesticCarbonPriceEur: 18.0,
    euEtsBenchmark: 1.464
  },
  {
    originId: "india-bf-bof",
    originName: "India Coal Smelter (Odisha)",
    countryCode: "IN",
    commodityFamily: "aluminium",
    cnCode: "7601",
    productionRoute: "Captive Thermal Coal Electrolysis",
    portHub: "Paradip Port -> Rotterdam",
    isVietnamOrigin: false,
    isEeaLinkedEts: false,
    usesSuezCorridor: true,
    fobPriceEurPerTonne: 2175.0,
    baseSeaFreightCostEurPerTonne: 41.0,
    seaDistanceNm: 7920,
    directProcessIntensity: 1.78,
    defaultValueDirect: 2.15,
    electricityMwhPerTonne: 14.4,
    gridIntensityGCo2PerKwh: 820,
    renewablePpaPct: 5,
    baselineDomesticCarbonPriceEur: 4.0,
    euEtsBenchmark: 1.464
  },
  {
    originId: "turkey-eaf",
    originName: "Turkey EAF Remelt (Kocaeli)",
    countryCode: "TR",
    commodityFamily: "aluminium",
    cnCode: "7601",
    productionRoute: "Secondary Scrap EAF Remelt Billet",
    portHub: "Derince Port -> Rotterdam",
    isVietnamOrigin: false,
    isEeaLinkedEts: false,
    usesSuezCorridor: false,
    fobPriceEurPerTonne: 2310.0,
    baseSeaFreightCostEurPerTonne: 24.0,
    seaDistanceNm: 3150,
    directProcessIntensity: 0.72,
    defaultValueDirect: 1.2,
    electricityMwhPerTonne: 1.8,
    gridIntensityGCo2PerKwh: 440,
    renewablePpaPct: 35,
    baselineDomesticCarbonPriceEur: 12.0,
    euEtsBenchmark: 1.464
  },
  {
    originId: "china-coal",
    originName: "China Coal Smelter (Shandong)",
    countryCode: "CN",
    commodityFamily: "aluminium",
    cnCode: "7601",
    productionRoute: "Coal-Grid Primary Electrolysis",
    portHub: "Qingdao Port -> Rotterdam",
    isVietnamOrigin: false,
    isEeaLinkedEts: false,
    usesSuezCorridor: true,
    fobPriceEurPerTonne: 2140.0,
    baseSeaFreightCostEurPerTonne: 50.0,
    seaDistanceNm: 11050,
    directProcessIntensity: 1.84,
    defaultValueDirect: 2.18,
    electricityMwhPerTonne: 13.6,
    gridIntensityGCo2PerKwh: 680,
    renewablePpaPct: 14,
    baselineDomesticCarbonPriceEur: 13.5,
    euEtsBenchmark: 1.464
  },
  {
    originId: "norway-hydro",
    originName: "Norway Hydro (Sunndalsora)",
    countryCode: "NO",
    commodityFamily: "aluminium",
    cnCode: "7601",
    productionRoute: "100% Hydro Electrolysis (EEA EU-ETS)",
    portHub: "Sunndalsora -> Rotterdam",
    isVietnamOrigin: false,
    isEeaLinkedEts: true,
    usesSuezCorridor: false,
    fobPriceEurPerTonne: 2420.0,
    baseSeaFreightCostEurPerTonne: 15.0,
    seaDistanceNm: 820,
    directProcessIntensity: 1.36,
    defaultValueDirect: 1.65,
    electricityMwhPerTonne: 13.1,
    gridIntensityGCo2PerKwh: 18,
    renewablePpaPct: 98,
    baselineDomesticCarbonPriceEur: 75.36,
    euEtsBenchmark: 1.464
  }
];

export function getSupplierOriginsForFamily(
  commodityFamily: CommodityFamily
): SupplierOriginProfile[] {
  const matches = SUPPLIER_ORIGIN_CATALOG.filter((o) => o.commodityFamily === commodityFamily);
  if (matches.length === 0) {
    throw new Error(`Unknown commodityFamily '${commodityFamily}'. Expected 'steel' or 'aluminium'.`);
  }
  return matches;
}

export function benchmarkSuppliers(request: SupplierBenchmarkRequest): SupplierBenchmarkResult {
  if (request.tonnes <= 0) throw new Error("tonnes must be greater than zero.");
  if (request.reportingYear < 2026 || request.reportingYear > 2034) {
    throw new Error("reportingYear must be between 2026 and 2034.");
  }
  if (request.euEtsPriceEur < 50 || request.euEtsPriceEur > 160) {
    throw new Error("euEtsPriceEur must be between 50 and 160 EUR/tCO2e.");
  }
  if (request.vietnamEtsPriceEurPerTco2 < 0 || request.vietnamEtsPriceEurPerTco2 > 200) {
    throw new Error("vietnamEtsPriceEurPerTco2 must be between 0 and 200 EUR/tCO2e.");
  }
  if (request.vesselSpeedKnots < 10 || request.vesselSpeedKnots > 24) {
    throw new Error("vesselSpeedKnots must be between 10 and 24 knots.");
  }
  if (request.maritimeRoute !== "suez" && request.maritimeRoute !== "cape") {
    throw new Error("maritimeRoute must be 'suez' or 'cape'.");
  }

  const origins = getSupplierOriginsForFamily(request.commodityFamily);
  const phaseOut = getPhaseOutForYear(request.reportingYear);
  const defaultMarkupFactor = getDefaultMarkupFactor(
    request.reportingYear,
    request.dataReportingMode
  );

  const speedRatio = request.vesselSpeedKnots / REFERENCE_SPEED_KNOTS;
  const voyageFuelFactor =
    PROPULSION_FRACTION_AT_REF_SPEED * speedRatio * speedRatio +
    AUXILIARY_HOTEL_FRACTION_AT_REF_SPEED * (1 / speedRatio);

  const rawEvaluations: SupplierOriginEvaluation[] = origins.map((origin) => {
    const routeDistanceMult =
      request.maritimeRoute === "cape" && origin.usesSuezCorridor ? CAPE_REROUTE_MULTIPLIER : 1.0;
    const routeFreightCostMult =
      request.maritimeRoute === "cape" && origin.usesSuezCorridor
        ? CAPE_FREIGHT_COST_MULTIPLIER
        : 1.0;

    const effectiveSeaDistanceNm = origin.seaDistanceNm * routeDistanceMult;
    const seaFreightCostPerTonne = origin.baseSeaFreightCostEurPerTonne * routeFreightCostMult;
    const seaFreightCo2PerTonne =
      effectiveSeaDistanceNm * REFERENCE_BULK_EMISSION_FACTOR * voyageFuelFactor;

    const directPerTonne =
      request.dataReportingMode === "default"
        ? origin.defaultValueDirect
        : origin.directProcessIntensity;

    const effectiveGrid = origin.gridIntensityGCo2PerKwh * (1 - origin.renewablePpaPct / 100);
    const scope2PerTonne = (origin.electricityMwhPerTonne * effectiveGrid) / 1000;

    const markedUpDirectTotal = directPerTonne * defaultMarkupFactor * request.tonnes;
    const freeAllocationAdjustmentTotal =
      origin.euEtsBenchmark * phaseOut.freeAllocationRetention * request.tonnes;

    const grossChargeableEmissions = Math.max(
      0,
      markedUpDirectTotal - freeAllocationAdjustmentTotal
    );
    const grossCbamLiabilityEur = grossChargeableEmissions * request.euEtsPriceEur;
    const grossCbamPerTonneEur = grossCbamLiabilityEur / request.tonnes;

    const domesticCarbonPriceEur = origin.isVietnamOrigin
      ? request.vietnamEtsPriceEurPerTco2
      : origin.isEeaLinkedEts
        ? request.euEtsPriceEur
        : origin.baselineDomesticCarbonPriceEur;

    const rawDomesticCarbonPaidEur = grossChargeableEmissions * domesticCarbonPriceEur;
    const art9CarbonCreditEur = Math.min(grossCbamLiabilityEur, rawDomesticCarbonPaidEur);
    const isCreditCapped =
      rawDomesticCarbonPaidEur > grossCbamLiabilityEur && grossCbamLiabilityEur > 0;

    const netEuCbamTariffEur = Math.max(0, grossCbamLiabilityEur - art9CarbonCreditEur);
    const netEuCbamPerTonneEur = netEuCbamTariffEur / request.tonnes;
    const art9CreditPerTonneEur = art9CarbonCreditEur / request.tonnes;
    const netCertificatesOwed =
      request.euEtsPriceEur > 0 ? netEuCbamTariffEur / request.euEtsPriceEur : 0;

    const domesticRetentionSharePct =
      grossCbamLiabilityEur > 0
        ? Math.min(100, (art9CarbonCreditEur / grossCbamLiabilityEur) * 100)
        : 0;

    const cifBaseCostPerTonne = origin.fobPriceEurPerTonne + seaFreightCostPerTonne;
    const totalCarbonBurdenPerTonne =
      (rawDomesticCarbonPaidEur + netEuCbamTariffEur) / request.tonnes;
    const totalLandedCostPerTonne = cifBaseCostPerTonne + totalCarbonBurdenPerTonne;
    const totalLandedCostShipment = totalLandedCostPerTonne * request.tonnes;

    return {
      originId: origin.originId,
      originName: origin.originName,
      countryCode: origin.countryCode,
      cnCode: origin.cnCode,
      productionRoute: origin.productionRoute,
      portHub: origin.portHub,
      isVietnamOrigin: origin.isVietnamOrigin,
      isEeaLinkedEts: origin.isEeaLinkedEts,
      landedCostRank: 0,
      directPerTonne: round4(directPerTonne),
      scope2PerTonne: round4(scope2PerTonne),
      seaFreightCo2PerTonne: round4(seaFreightCo2PerTonne),
      effectiveSeaDistanceNm: round2(effectiveSeaDistanceNm),
      fobPriceEurPerTonne: round2(origin.fobPriceEurPerTonne),
      seaFreightCostPerTonneEur: round2(seaFreightCostPerTonne),
      cifBaseCostPerTonneEur: round2(cifBaseCostPerTonne),
      domesticCarbonPriceEurPerTco2: round2(domesticCarbonPriceEur),
      grossChargeableEmissionsTotal: round2(grossChargeableEmissions),
      grossCbamLiabilityEur: round2(grossCbamLiabilityEur),
      grossCbamPerTonneEur: round2(grossCbamPerTonneEur),
      art9CarbonCreditEur: round2(art9CarbonCreditEur),
      art9CreditPerTonneEur: round2(art9CreditPerTonneEur),
      isCreditCappedAtGrossCbam: isCreditCapped,
      domesticCarbonRevenueRetainedEur: round2(rawDomesticCarbonPaidEur),
      domesticRetentionShareOfGrossPct: round2(domesticRetentionSharePct),
      netCertificatesOwed: round4(netCertificatesOwed),
      netEuCbamTariffEur: round2(netEuCbamTariffEur),
      netEuCbamPerTonneEur: round2(netEuCbamPerTonneEur),
      totalCarbonBurdenPerTonneEur: round2(totalCarbonBurdenPerTonne),
      totalLandedCostPerTonneEur: round2(totalLandedCostPerTonne),
      totalLandedCostShipmentEur: round2(totalLandedCostShipment)
    };
  });

  const sortedByLanded = [...rawEvaluations].sort((a, b) => {
    if (a.totalLandedCostPerTonneEur !== b.totalLandedCostPerTonneEur) {
      return a.totalLandedCostPerTonneEur - b.totalLandedCostPerTonneEur;
    }
    return a.originId < b.originId ? -1 : a.originId > b.originId ? 1 : 0;
  });

  const rankMap = new Map<SupplierOriginId, number>();
  sortedByLanded.forEach((item, idx) => rankMap.set(item.originId, idx + 1));

  const rankedEvaluations = rawEvaluations.map((item) => ({
    ...item,
    landedCostRank: rankMap.get(item.originId) ?? 5
  }));

  const lowestLanded = sortedByLanded[0];
  const lowestNetCbam = [...rankedEvaluations].sort((a, b) => {
    if (a.netEuCbamPerTonneEur !== b.netEuCbamPerTonneEur) {
      return a.netEuCbamPerTonneEur - b.netEuCbamPerTonneEur;
    }
    return a.originId < b.originId ? -1 : a.originId > b.originId ? 1 : 0;
  })[0];

  const vietnam = rankedEvaluations.find((o) => o.isVietnamOrigin)!;
  const india = rankedEvaluations.find((o) => o.originId === "india-bf-bof")!;
  const china = rankedEvaluations.find((o) => o.originId === "china-coal")!;

  const cnCode = origins[0].cnCode;
  let canonical = `BENCHMARK|${request.commodityFamily}|${cnCode}|${request.reportingYear}|${request.dataReportingMode}|${round2(request.tonnes).toFixed(2)}|${round2(request.euEtsPriceEur).toFixed(2)}|${round2(request.vietnamEtsPriceEurPerTco2).toFixed(2)}|${request.maritimeRoute}|${round2(request.vesselSpeedKnots).toFixed(1)}`;
  for (const item of rankedEvaluations) {
    canonical += `|${item.originId}:${item.grossCbamLiabilityEur.toFixed(2)}:${item.art9CarbonCreditEur.toFixed(2)}:${item.netEuCbamTariffEur.toFixed(2)}:${item.totalLandedCostPerTonneEur.toFixed(2)}`;
  }

  const benchmarkAuditDigest = sha256Hex(canonical);

  return {
    commodityFamily: request.commodityFamily,
    cnCode,
    tonnes: round2(request.tonnes),
    reportingYear: request.reportingYear,
    dataReportingMode: request.dataReportingMode,
    euEtsPriceEur: round2(request.euEtsPriceEur),
    vietnamEtsPriceEurPerTco2: round2(request.vietnamEtsPriceEurPerTco2),
    cbamPhaseOutFactor: round4(phaseOut.cbamFactor),
    freeAllocationRetentionFactor: round4(phaseOut.freeAllocationRetention),
    defaultMarkupFactor: round4(defaultMarkupFactor),
    maritimeRoute: request.maritimeRoute,
    vesselSpeedKnots: round2(request.vesselSpeedKnots),
    origins: rankedEvaluations,
    lowestLandedCostOriginId: lowestLanded.originId,
    lowestLandedCostOriginName: lowestLanded.originName,
    lowestLandedCostPerTonneEur: lowestLanded.totalLandedCostPerTonneEur,
    lowestNetCbamOriginId: lowestNetCbam.originId,
    lowestNetCbamOriginName: lowestNetCbam.originName,
    lowestNetCbamPerTonneEur: lowestNetCbam.netEuCbamPerTonneEur,
    vietnamGrossCbamLiabilityEur: vietnam.grossCbamLiabilityEur,
    vietnamArt9CreditEur: vietnam.art9CarbonCreditEur,
    vietnamDomesticRevenueRetainedEur: vietnam.domesticCarbonRevenueRetainedEur,
    vietnamNetEuCbamTariffEur: vietnam.netEuCbamTariffEur,
    vietnamRetentionShareOfGrossPct: vietnam.domesticRetentionShareOfGrossPct,
    vietnamCreditCappedAtGrossCbam: vietnam.isCreditCappedAtGrossCbam,
    vietnamLandedCostRank: vietnam.landedCostRank,
    vietnamNetCbamSavingsVsIndiaEur: round2(india.netEuCbamTariffEur - vietnam.netEuCbamTariffEur),
    vietnamNetCbamSavingsVsChinaEur: round2(china.netEuCbamTariffEur - vietnam.netEuCbamTariffEur),
    benchmarkAuditDigest
  };
}

function csvEscape(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCustomsBrokerCsv(
  benchmark: SupplierBenchmarkResult,
  importerEori: string
): string {
  const headers = [
    "OriginId",
    "OriginName",
    "CountryCode",
    "CNCode",
    "ProductionRoute",
    "ReportingYear",
    "ReportingMode",
    "Tonnes",
    "Direct_tCO2e_per_t",
    "FOB_EUR_per_t",
    "SeaFreight_EUR_per_t",
    "DomesticETS_EUR_per_tCO2e",
    "GrossCBAM_EUR",
    "Art9CarbonCredit_EUR",
    "Art9CreditCapped",
    "DomesticRevenueRetained_EUR",
    "NetEuCbamTariff_EUR",
    "NetEuCbam_EUR_per_t",
    "TotalLandedRotterdam_EUR_per_t",
    "LandedCostRank",
    "ImporterEORI",
    "Sha256AuditDigest"
  ];

  const lines = [headers.join(",")];
  for (const o of benchmark.origins) {
    lines.push(
      [
        o.originId,
        o.originName,
        o.countryCode,
        o.cnCode,
        o.productionRoute,
        benchmark.reportingYear,
        benchmark.dataReportingMode.toUpperCase(),
        benchmark.tonnes.toFixed(2),
        o.directPerTonne.toFixed(4),
        o.fobPriceEurPerTonne.toFixed(2),
        o.seaFreightCostPerTonneEur.toFixed(2),
        o.domesticCarbonPriceEurPerTco2.toFixed(2),
        o.grossCbamLiabilityEur.toFixed(2),
        o.art9CarbonCreditEur.toFixed(2),
        o.isCreditCappedAtGrossCbam,
        o.domesticCarbonRevenueRetainedEur.toFixed(2),
        o.netEuCbamTariffEur.toFixed(2),
        o.netEuCbamPerTonneEur.toFixed(2),
        o.totalLandedCostPerTonneEur.toFixed(2),
        o.landedCostRank,
        importerEori,
        benchmark.benchmarkAuditDigest
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  return `\uFEFF${lines.join("\n")}`;
}

export function buildCustomsBrokerJson(
  benchmark: SupplierBenchmarkResult,
  importerEori: string,
  verifierAccreditationId: string
): string {
  const payload = {
    schema: "urn:eu:cbam:customs-broker-declaration:2026:v2",
    regulation: "Regulation (EU) 2023/956 Art. 9 & IR (EU) 2026/1740",
    importerEori,
    verifierAccreditationId,
    declarationParameters: {
      commodityFamily: benchmark.commodityFamily,
      cnCode: benchmark.cnCode,
      tonnes: benchmark.tonnes,
      reportingYear: benchmark.reportingYear,
      dataReportingMode: benchmark.dataReportingMode.toUpperCase(),
      euEtsPriceEur: benchmark.euEtsPriceEur,
      vietnamPilotEtsPriceEur: benchmark.vietnamEtsPriceEurPerTco2,
      maritimeRoute: benchmark.maritimeRoute.toUpperCase(),
      vesselSpeedKnots: benchmark.vesselSpeedKnots,
      cbamPhaseOutFactor: benchmark.cbamPhaseOutFactor,
      freeAllocationRetentionFactor: benchmark.freeAllocationRetentionFactor
    },
    vietnamFiscalRetentionSummary: {
      grossCbamLiabilityEur: benchmark.vietnamGrossCbamLiabilityEur,
      art9ForeignPriceCreditEur: benchmark.vietnamArt9CreditEur,
      domesticRevenueRetainedInVietnamEur: benchmark.vietnamDomesticRevenueRetainedEur,
      netEuBorderTariffRemittedEur: benchmark.vietnamNetEuCbamTariffEur,
      retentionShareOfGrossPct: benchmark.vietnamRetentionShareOfGrossPct,
      isCreditCappedAtGrossCbam: benchmark.vietnamCreditCappedAtGrossCbam,
      landedCostRank: benchmark.vietnamLandedCostRank,
      netCbamSavingsVsIndiaEur: benchmark.vietnamNetCbamSavingsVsIndiaEur,
      netCbamSavingsVsChinaEur: benchmark.vietnamNetCbamSavingsVsChinaEur
    },
    originComparisons: benchmark.origins,
    cryptographicAudit: {
      algorithm: "SHA-256",
      benchmarkAuditDigest: benchmark.benchmarkAuditDigest
    }
  };
  return JSON.stringify(payload, null, 2);
}

export interface SupplyQualityRequest {
  commodityFamily: CommodityFamily;
  tonnes: number;
  reportingYear: number;
  euEtsPriceEur: number;
  foreignCarbonPriceEurPerTco2: number;
  secondaryScrapPct: number;
  pcafTier1Pct: number;
  pcafTier2Pct: number;
  pcafTier3Pct: number;
  pcafTier4Pct: number;
  pcafTier5Pct: number;
}

export interface PcafTierEvaluation {
  tierScore: number;
  tierCode: string;
  tierName: string;
  methodology: string;
  bomSharePct: number;
  tonnes: number;
  defaultFallbackSharePct: number;
  effectiveIntensityPerTonne: number;
  tierEmissionsTotal: number;
  tierFreeAllocationTotal: number;
  tierCertificatesOwed: number;
  tierCbamTaxEur: number;
  tierPunitiveSurchargeEur: number;
}

export interface SupplyQualityWaterfallStep {
  stepId: string;
  label: string;
  taxEur: number;
  taxPerTonneEur: number;
  deltaFromPreviousEur: number;
  effectiveIntensityPerTonne: number;
}

export interface SupplyQualityResult {
  commodityFamily: CommodityFamily;
  cnCode: string;
  tonnes: number;
  reportingYear: number;
  euEtsPriceEur: number;
  foreignCarbonPriceEurPerTco2: number;
  cbamPhaseOutFactor: number;
  freeAllocationRetentionFactor: number;
  defaultMarkupFactor: number;
  defaultMarkupPenaltyPct: number;
  secondaryScrapPct: number;
  maxScrapPct: number;
  scrapEmissionReductionFactorPct: number;
  primaryVirginDirectPerTonne: number;
  activeScrapBlendedDirectPerTonne: number;
  scrapIntensitySavingsPct: number;
  weightedPcafScore: number;
  pcafQualityGrade: "A" | "B" | "C" | "D" | "E";
  unverifiedDefaultExposurePct: number;
  currentWeightedIntensityPerTonne: number;
  currentTotalCertificatesOwed: number;
  currentTotalCbamTaxEur: number;
  currentCbamTaxPerTonneEur: number;
  totalPcafPunitiveSurchargeEur: number;
  worstCaseDefaultVirginTaxEur: number;
  tier1VerifiedCurrentScrapTaxEur: number;
  pcafAuditPenaltyEliminatedEur: number;
  optimalTier1Scrap65TaxEur: number;
  scrapDecarbAdditionalSavingsEur: number;
  totalOptimizationSavingsEur: number;
  netZeroScrapThresholdPct: number | null;
  tiers: PcafTierEvaluation[];
  waterfall: SupplyQualityWaterfallStep[];
  qualityAuditDigest: string;
}

export const STEEL_PRIMARY_DIRECT_ACTUAL = 1.98;
export const STEEL_PRIMARY_DEFAULT_BASE = 2.21;
export const STEEL_EU_ETS_BENCHMARK = 1.328;
export const STEEL_SCRAP_REDUCTION_FACTOR = 0.74;
export const STEEL_MAX_SCRAP_PCT = 90.0;

export const ALUMINIUM_PRIMARY_DIRECT_ACTUAL = 1.72;
export const ALUMINIUM_PRIMARY_DEFAULT_BASE = 2.08;
export const ALUMINIUM_EU_ETS_BENCHMARK = 1.464;
export const ALUMINIUM_SCRAP_REDUCTION_FACTOR = 0.92;
export const ALUMINIUM_MAX_SCRAP_PCT = 85.0;

export const TARGET_OPTIMAL_SCRAP_PCT = 65.0;
export const TIER2_AUDIT_UNCERTAINTY_BUFFER = 1.02;
export const TIER5_WORST_DECILE_UPLIFT = 1.08;

export function resolvePcafGrade(weightedPcafScore: number): "A" | "B" | "C" | "D" | "E" {
  if (weightedPcafScore <= 1.4) return "A";
  if (weightedPcafScore <= 2.2) return "B";
  if (weightedPcafScore <= 3.0) return "C";
  if (weightedPcafScore <= 3.8) return "D";
  return "E";
}

function computeUniformSupplyTax(
  intensityPerTonne: number,
  benchmark: number,
  freeAllocRetention: number,
  tonnes: number,
  abroadCreditRatio: number,
  euEtsPriceEur: number
): number {
  const emissions = intensityPerTonne * tonnes;
  const freeAlloc = benchmark * freeAllocRetention * tonnes;
  const chargeable = Math.max(0, emissions - freeAlloc);
  const certs = chargeable * (1 - abroadCreditRatio);
  return certs * euEtsPriceEur;
}

export function evaluateSupplyQuality(request: SupplyQualityRequest): SupplyQualityResult {
  if (request.commodityFamily !== "steel" && request.commodityFamily !== "aluminium") {
    throw new Error("commodityFamily must be 'steel' or 'aluminium'.");
  }
  if (request.tonnes <= 0) throw new Error("tonnes must be greater than zero.");
  if (request.reportingYear < 2026 || request.reportingYear > 2034) {
    throw new Error("reportingYear must be between 2026 and 2034.");
  }
  if (request.euEtsPriceEur < 50 || request.euEtsPriceEur > 160) {
    throw new Error("euEtsPriceEur must be between 50 and 160 EUR/tCO2e.");
  }
  if (request.foreignCarbonPriceEurPerTco2 < 0 || request.foreignCarbonPriceEurPerTco2 > 200) {
    throw new Error("foreignCarbonPriceEurPerTco2 must be between 0 and 200 EUR/tCO2e.");
  }

  const isSteel = request.commodityFamily === "steel";
  const maxScrapPct = isSteel ? STEEL_MAX_SCRAP_PCT : ALUMINIUM_MAX_SCRAP_PCT;
  if (request.secondaryScrapPct < 0 || request.secondaryScrapPct > maxScrapPct) {
    throw new Error(
      `secondaryScrapPct must be between 0 and ${maxScrapPct}% for ${request.commodityFamily}.`
    );
  }

  const shares = [
    request.pcafTier1Pct,
    request.pcafTier2Pct,
    request.pcafTier3Pct,
    request.pcafTier4Pct,
    request.pcafTier5Pct
  ];
  if (shares.some((s) => s < 0 || s > 100)) {
    throw new Error("Each PCAF tier share must be between 0 and 100%.");
  }
  const shareSum = shares.reduce((acc, v) => acc + v, 0);
  if (Math.abs(shareSum - 100.0) > 0.05) {
    throw new Error(`PCAF tier shares must sum to 100.0% (received ${shareSum.toFixed(2)}%).`);
  }

  const cnCode = isSteel ? "7208" : "7601";
  const primaryActual = isSteel ? STEEL_PRIMARY_DIRECT_ACTUAL : ALUMINIUM_PRIMARY_DIRECT_ACTUAL;
  const primaryDefault = isSteel ? STEEL_PRIMARY_DEFAULT_BASE : ALUMINIUM_PRIMARY_DEFAULT_BASE;
  const benchmark = isSteel ? STEEL_EU_ETS_BENCHMARK : ALUMINIUM_EU_ETS_BENCHMARK;
  const scrapReduction = isSteel ? STEEL_SCRAP_REDUCTION_FACTOR : ALUMINIUM_SCRAP_REDUCTION_FACTOR;

  const phaseOut = getPhaseOutForYear(request.reportingYear);
  const defaultMarkupFactor = getDefaultMarkupFactor(request.reportingYear, "default");
  const abroadCreditRatio = Math.min(
    1,
    Math.max(0, request.foreignCarbonPriceEurPerTco2 / request.euEtsPriceEur)
  );

  const scrapFactor = 1 - (request.secondaryScrapPct / 100) * scrapReduction;
  const activeScrapBlendedDirect = primaryActual * scrapFactor;
  const scrapIntensitySavingsPct = (1 - scrapFactor) * 100;

  const tierSpecs = [
    {
      score: 1,
      code: "PCAF-1",
      name: "Accredited Direct Metering (CEMS)",
      method: "VERIFIED_ACTUAL",
      sharePct: request.pcafTier1Pct,
      fallbackPct: 0,
      effectiveIntensity: activeScrapBlendedDirect
    },
    {
      score: 2,
      code: "PCAF-2",
      name: "Audited Facility Activity Invoices",
      method: "AUDITED_ACTIVITY",
      sharePct: request.pcafTier2Pct,
      fallbackPct: 0,
      effectiveIntensity: activeScrapBlendedDirect * TIER2_AUDIT_UNCERTAINTY_BUFFER
    },
    {
      score: 3,
      code: "PCAF-3",
      name: "Physical Activity Proxy (50/50 Split)",
      method: "HYBRID_50_DEFAULT",
      sharePct: request.pcafTier3Pct,
      fallbackPct: 50,
      effectiveIntensity:
        0.5 * activeScrapBlendedDirect + 0.5 * primaryDefault * defaultMarkupFactor
    },
    {
      score: 4,
      code: "PCAF-4",
      name: "Spend-Based Sector Proxy (Unverified)",
      method: "DEFAULT_MARKUP",
      sharePct: request.pcafTier4Pct,
      fallbackPct: 100,
      effectiveIntensity: primaryDefault * defaultMarkupFactor
    },
    {
      score: 5,
      code: "PCAF-5",
      name: "Missing Telemetry Worst-Decile Proxy",
      method: "DEFAULT_WORST_DECILE",
      sharePct: request.pcafTier5Pct,
      fallbackPct: 100,
      effectiveIntensity: primaryDefault * TIER5_WORST_DECILE_UPLIFT * defaultMarkupFactor
    }
  ];

  const tiers: PcafTierEvaluation[] = [];
  let weightedPcafScore = 0;
  let unverifiedDefaultExposurePct = 0;
  let currentWeightedIntensity = 0;
  let currentTotalCertificates = 0;
  let currentTotalTaxEur = 0;
  let totalPunitiveSurchargeEur = 0;

  for (const t of tierSpecs) {
    const weight = t.sharePct / 100;
    const tierTonnes = request.tonnes * weight;
    const tierEmissions = t.effectiveIntensity * tierTonnes;
    const tierFreeAlloc = benchmark * phaseOut.freeAllocationRetention * tierTonnes;
    const tierGrossChargeable = Math.max(0, tierEmissions - tierFreeAlloc);
    const tierCerts = tierGrossChargeable * (1 - abroadCreditRatio);
    const tierTax = tierCerts * request.euEtsPriceEur;

    const tier1RefChargeable = Math.max(0, activeScrapBlendedDirect * tierTonnes - tierFreeAlloc);
    const tier1RefTax = tier1RefChargeable * (1 - abroadCreditRatio) * request.euEtsPriceEur;
    const tierSurcharge = Math.max(0, tierTax - tier1RefTax);

    weightedPcafScore += t.score * weight;
    unverifiedDefaultExposurePct += t.sharePct * (t.fallbackPct / 100);
    currentWeightedIntensity += t.effectiveIntensity * weight;
    currentTotalCertificates += tierCerts;
    currentTotalTaxEur += tierTax;
    totalPunitiveSurchargeEur += tierSurcharge;

    tiers.push({
      tierScore: t.score,
      tierCode: t.code,
      tierName: t.name,
      methodology: t.method,
      bomSharePct: round2(t.sharePct),
      tonnes: round2(tierTonnes),
      defaultFallbackSharePct: round2(t.fallbackPct),
      effectiveIntensityPerTonne: round4(t.effectiveIntensity),
      tierEmissionsTotal: round2(tierEmissions),
      tierFreeAllocationTotal: round2(tierFreeAlloc),
      tierCertificatesOwed: round4(tierCerts),
      tierCbamTaxEur: round2(tierTax),
      tierPunitiveSurchargeEur: round2(tierSurcharge)
    });
  }

  const worstDefaultVirginIntensity = primaryDefault * defaultMarkupFactor;
  const worstDefaultVirginTax = computeUniformSupplyTax(
    worstDefaultVirginIntensity,
    benchmark,
    phaseOut.freeAllocationRetention,
    request.tonnes,
    abroadCreditRatio,
    request.euEtsPriceEur
  );

  const tier1CurrentScrapTax = computeUniformSupplyTax(
    activeScrapBlendedDirect,
    benchmark,
    phaseOut.freeAllocationRetention,
    request.tonnes,
    abroadCreditRatio,
    request.euEtsPriceEur
  );

  const optimalScrapFactor = 1 - (TARGET_OPTIMAL_SCRAP_PCT / 100) * scrapReduction;
  const optimalTier1Scrap65Intensity = primaryActual * optimalScrapFactor;
  const optimalTier1Scrap65Tax = computeUniformSupplyTax(
    optimalTier1Scrap65Intensity,
    benchmark,
    phaseOut.freeAllocationRetention,
    request.tonnes,
    abroadCreditRatio,
    request.euEtsPriceEur
  );

  const pcafPenaltyEliminated = Math.max(0, currentTotalTaxEur - tier1CurrentScrapTax);
  const scrapAdditionalSavings = Math.max(0, tier1CurrentScrapTax - optimalTier1Scrap65Tax);
  const totalOptimizationSavings = Math.max(0, currentTotalTaxEur - optimalTier1Scrap65Tax);

  const freeAllocPerTonne = benchmark * phaseOut.freeAllocationRetention;
  let netZeroScrapThresholdPct: number | null = null;
  if (freeAllocPerTonne >= primaryActual) {
    netZeroScrapThresholdPct = 0;
  } else {
    const requiredScrapPct = ((1 - freeAllocPerTonne / primaryActual) / scrapReduction) * 100;
    if (requiredScrapPct <= maxScrapPct) {
      netZeroScrapThresholdPct = round2(Math.max(0, requiredScrapPct));
    }
  }

  const waterfall: SupplyQualityWaterfallStep[] = [
    {
      stepId: "baseline_default_virgin",
      label: "Unverified Virgin Default (PCAF-4, 0% Scrap)",
      taxEur: round2(worstDefaultVirginTax),
      taxPerTonneEur: round2(worstDefaultVirginTax / request.tonnes),
      deltaFromPreviousEur: 0,
      effectiveIntensityPerTonne: round4(worstDefaultVirginIntensity)
    },
    {
      stepId: "current_bom",
      label: "Current Supplier BOM Mix",
      taxEur: round2(currentTotalTaxEur),
      taxPerTonneEur: round2(currentTotalTaxEur / request.tonnes),
      deltaFromPreviousEur: round2(currentTotalTaxEur - worstDefaultVirginTax),
      effectiveIntensityPerTonne: round4(currentWeightedIntensity)
    },
    {
      stepId: "tier1_verified",
      label: "100% PCAF-1 Accredited Meters",
      taxEur: round2(tier1CurrentScrapTax),
      taxPerTonneEur: round2(tier1CurrentScrapTax / request.tonnes),
      deltaFromPreviousEur: round2(tier1CurrentScrapTax - currentTotalTaxEur),
      effectiveIntensityPerTonne: round4(activeScrapBlendedDirect)
    },
    {
      stepId: "optimal_tier1_scrap65",
      label: "PCAF-1 Meters + 65% Recycled Scrap",
      taxEur: round2(optimalTier1Scrap65Tax),
      taxPerTonneEur: round2(optimalTier1Scrap65Tax / request.tonnes),
      deltaFromPreviousEur: round2(optimalTier1Scrap65Tax - tier1CurrentScrapTax),
      effectiveIntensityPerTonne: round4(optimalTier1Scrap65Intensity)
    }
  ];

  const roundedWeightedPcaf = round2(weightedPcafScore);
  const roundedCurrentTax = round2(currentTotalTaxEur);
  const roundedTier1Tax = round2(tier1CurrentScrapTax);
  const roundedOptimalTax = round2(optimalTier1Scrap65Tax);

  const canonical = `PCAF_SCRAP|${request.commodityFamily}|${cnCode}|${request.reportingYear}|${round2(request.tonnes).toFixed(2)}|${round2(request.euEtsPriceEur).toFixed(2)}|${round2(request.foreignCarbonPriceEurPerTco2).toFixed(2)}|${round2(request.secondaryScrapPct).toFixed(1)}|${round2(request.pcafTier1Pct).toFixed(1)}:${round2(request.pcafTier2Pct).toFixed(1)}:${round2(request.pcafTier3Pct).toFixed(1)}:${round2(request.pcafTier4Pct).toFixed(1)}:${round2(request.pcafTier5Pct).toFixed(1)}|${roundedWeightedPcaf.toFixed(2)}|${roundedCurrentTax.toFixed(2)}|${roundedTier1Tax.toFixed(2)}|${roundedOptimalTax.toFixed(2)}`;

  const qualityAuditDigest = sha256Hex(canonical);

  return {
    commodityFamily: request.commodityFamily,
    cnCode,
    tonnes: round2(request.tonnes),
    reportingYear: request.reportingYear,
    euEtsPriceEur: round2(request.euEtsPriceEur),
    foreignCarbonPriceEurPerTco2: round2(request.foreignCarbonPriceEurPerTco2),
    cbamPhaseOutFactor: round4(phaseOut.cbamFactor),
    freeAllocationRetentionFactor: round4(phaseOut.freeAllocationRetention),
    defaultMarkupFactor: round4(defaultMarkupFactor),
    defaultMarkupPenaltyPct: round2((defaultMarkupFactor - 1) * 100),
    secondaryScrapPct: round2(request.secondaryScrapPct),
    maxScrapPct,
    scrapEmissionReductionFactorPct: round2(scrapReduction * 100),
    primaryVirginDirectPerTonne: round4(primaryActual),
    activeScrapBlendedDirectPerTonne: round4(activeScrapBlendedDirect),
    scrapIntensitySavingsPct: round2(scrapIntensitySavingsPct),
    weightedPcafScore: roundedWeightedPcaf,
    pcafQualityGrade: resolvePcafGrade(weightedPcafScore),
    unverifiedDefaultExposurePct: round2(unverifiedDefaultExposurePct),
    currentWeightedIntensityPerTonne: round4(currentWeightedIntensity),
    currentTotalCertificatesOwed: round4(currentTotalCertificates),
    currentTotalCbamTaxEur: roundedCurrentTax,
    currentCbamTaxPerTonneEur: round2(currentTotalTaxEur / request.tonnes),
    totalPcafPunitiveSurchargeEur: round2(totalPunitiveSurchargeEur),
    worstCaseDefaultVirginTaxEur: round2(worstDefaultVirginTax),
    tier1VerifiedCurrentScrapTaxEur: roundedTier1Tax,
    pcafAuditPenaltyEliminatedEur: round2(pcafPenaltyEliminated),
    optimalTier1Scrap65TaxEur: roundedOptimalTax,
    scrapDecarbAdditionalSavingsEur: round2(scrapAdditionalSavings),
    totalOptimizationSavingsEur: round2(totalOptimizationSavings),
    netZeroScrapThresholdPct,
    tiers,
    waterfall,
    qualityAuditDigest
  };
}

export function buildVerificationDossierJson(
  quality: SupplyQualityResult,
  importerEori: string,
  installationId: string,
  verifierAccreditationId: string
): string {
  const dossier = {
    schema: "urn:eu:cbam:pcaf-verification-dossier:2026:v3",
    regulation: "Regulation (EU) 2023/956 & IR (EU) 2026/1740 + PCAF Global GHG Standard",
    declarantMetadata: {
      importerEori,
      installationId,
      verifierAccreditationId
    },
    supplyQualityParameters: {
      commodityFamily: quality.commodityFamily,
      cnCode: quality.cnCode,
      tonnes: quality.tonnes,
      reportingYear: quality.reportingYear,
      euEtsPriceEur: quality.euEtsPriceEur,
      foreignCarbonPriceEurPerTco2: quality.foreignCarbonPriceEurPerTco2,
      defaultMarkupFactor: quality.defaultMarkupFactor,
      secondaryScrapPct: quality.secondaryScrapPct,
      scrapEmissionReductionFactorPct: quality.scrapEmissionReductionFactorPct
    },
    pcafAuditSummary: {
      weightedPcafScore: quality.weightedPcafScore,
      pcafQualityGrade: quality.pcafQualityGrade,
      unverifiedDefaultExposurePct: quality.unverifiedDefaultExposurePct,
      currentWeightedIntensityPerTonne: quality.currentWeightedIntensityPerTonne,
      currentTotalCbamTaxEur: quality.currentTotalCbamTaxEur,
      totalPcafPunitiveSurchargeEur: quality.totalPcafPunitiveSurchargeEur,
      pcafAuditPenaltyEliminatedEur: quality.pcafAuditPenaltyEliminatedEur,
      scrapDecarbAdditionalSavingsEur: quality.scrapDecarbAdditionalSavingsEur,
      totalOptimizationSavingsEur: quality.totalOptimizationSavingsEur,
      netZeroScrapThresholdPct: quality.netZeroScrapThresholdPct
    },
    pcafTierBreakdown: quality.tiers,
    decarbonizationWaterfall: quality.waterfall,
    cryptographicAudit: {
      algorithm: "SHA-256",
      qualityAuditDigest: quality.qualityAuditDigest
    }
  };
  return JSON.stringify(dossier, null, 2);
}

export function issueDigitalProductPassport(request: DppIssueRequest): DigitalProductPassport {
  const calc = calculateCbam(request.calculation);
  const issuedAt = request.issuedAtUtc?.trim() || DEFAULT_DPP_ISSUED_AT_UTC;

  const leaf0Payload = `ORIGIN|${calc.cnCode}|${calc.commodityId}|${calc.originCountry}|${calc.tonnes.toFixed(2)}`;
  const leaf1Payload = `MRV|${calc.reportingYear}|${calc.dataReportingMode}|${calc.directPerTonne.toFixed(4)}|${calc.scope2ElectricityPerTonne.toFixed(4)}|${request.calculation.renewablePpaPct.toFixed(1)}`;
  const leaf2Payload = `MARITIME|${calc.maritimeRoute}|${calc.vesselSpeedKnots.toFixed(1)}|${calc.seaFreightPerTonne.toFixed(4)}|${calc.imoCiiRating}`;
  const leaf3Payload = `CBAM|${calc.euEtsQuarter}|${calc.euEtsPriceEur.toFixed(2)}|${calc.certificatesOwed.toFixed(4)}|${calc.totalCbamTaxEur.toFixed(2)}`;

  const h0 = sha256Hex(leaf0Payload);
  const h1 = sha256Hex(leaf1Payload);
  const h2 = sha256Hex(leaf2Payload);
  const h3 = sha256Hex(leaf3Payload);

  const branchLeft = sha256Hex(`${h0}:${h1}`);
  const branchRight = sha256Hex(`${h2}:${h3}`);
  const merkleRoot = sha256Hex(`${branchLeft}:${branchRight}`);

  const passportId = `urn:eu:cbam:dpp:2026:${calc.cnCode}:${merkleRoot.slice(0, 12).toUpperCase()}`;
  const qrPayload = `${passportId}#sha256=${merkleRoot.slice(0, 16)}`;
  const qrMatrix = buildDeterministicQrMatrix(qrPayload, merkleRoot);

  const cbamQuarterlyXmlPreview = `<?xml version="1.0" encoding="UTF-8"?>
<CBAMDefinitiveDeclaration xmlns="urn:eu:ec:taxud:cbam:2026:v1">
  <Header>
    <PassportURN>${passportId}</PassportURN>
    <IssuanceTimestampUTC>${issuedAt}</IssuanceTimestampUTC>
    <ReportingYear>${calc.reportingYear}</ReportingYear>
    <EuEtsReferenceQuarter>${calc.euEtsQuarter}</EuEtsReferenceQuarter>
    <AuthorizedDeclarantEORI>${request.importerEori}</AuthorizedDeclarantEORI>
    <AccreditedVerifierID>${request.verifierAccreditationId}</AccreditedVerifierID>
  </Header>
  <ImportedGood>
    <CNCode>${calc.cnCode}</CNCode>
    <Sector>${calc.sector}</Sector>
    <InstallationID>${request.installationId}</InstallationID>
    <NetMassTonnes>${calc.tonnes.toFixed(2)}</NetMassTonnes>
    <ReportingMethodology>${calc.dataReportingMode.toUpperCase()}</ReportingMethodology>
    <DefaultMarkupFactor>${calc.defaultMarkupFactor.toFixed(4)}</DefaultMarkupFactor>
  </ImportedGood>
  <EmbeddedEmissions>
    <DirectSpecificTCO2ePerTonne>${calc.directPerTonne.toFixed(4)}</DirectSpecificTCO2ePerTonne>
    <ApplicableIndirectTCO2ePerTonne>${calc.applicableIndirectPerTonne.toFixed(4)}</ApplicableIndirectTCO2ePerTonne>
    <FreeAllocationRetentionFactor>${calc.freeAllocationRetentionFactor.toFixed(4)}</FreeAllocationRetentionFactor>
    <CertificatesToSurrender>${calc.certificatesOwed.toFixed(4)}</CertificatesToSurrender>
    <EuEtsPriceEUR>${calc.euEtsPriceEur.toFixed(2)}</EuEtsPriceEUR>
    <TotalCbamLiabilityEUR>${calc.totalCbamTaxEur.toFixed(2)}</TotalCbamLiabilityEUR>
  </EmbeddedEmissions>
  <CryptographicSeal algorithm="SHA-256-MERKLE">${merkleRoot}</CryptographicSeal>
</CBAMDefinitiveDeclaration>`;

  return {
    "@context": [
      "https://www.w3.org/2018/credentials/v1",
      "https://ec.europa.eu/cbam/2026/dpp-context.jsonld"
    ],
    type: ["VerifiableCredential", "EuCbamDigitalProductPassport"],
    id: passportId,
    issuer: ISSUER_DID,
    issuanceDate: issuedAt,
    importerEori: request.importerEori,
    installationId: request.installationId,
    verifierAccreditationId: request.verifierAccreditationId,
    calculation: calc,
    merkleProvenance: {
      algorithm: "SHA-256",
      leaves: [
        { stage: "01_ORIGIN_MATERIAL", canonicalPayload: leaf0Payload, sha256: h0 },
        { stage: "02_INSTALLATION_MRV", canonicalPayload: leaf1Payload, sha256: h1 },
        { stage: "03_MARITIME_CII", canonicalPayload: leaf2Payload, sha256: h2 },
        { stage: "04_CBAM_SETTLEMENT", canonicalPayload: leaf3Payload, sha256: h3 }
      ],
      branchLeft,
      branchRight,
      merkleRoot
    },
    qrMatrix,
    cbamQuarterlyXmlPreview
  };
}
