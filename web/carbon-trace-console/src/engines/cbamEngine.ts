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
