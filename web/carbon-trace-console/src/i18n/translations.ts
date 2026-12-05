export type Locale = "en" | "vi";

export interface TranslationBundle {
  // Masthead
  eyebrow: string;
  subtitle: string;
  chipEuEts: string;
  chipCbamTax: string;
  chipImoCii: string;
  chipMarkup: string;
  actualLabel: string;
  defaultLabel: string;
  langToggleAria: string;

  // 5 Tabs
  tab1: string;
  tab2: string;
  tab3: string;
  tab4: string;
  tab5: string;

  // Lazy Skeleton
  loadingPanelLabel: string;

  // Tab 01 KPIs
  kpiBorderTaxPerTonne: string;
  kpiTotalLiability: string;
  kpiCertificates: string;
  kpiCradleIntensity: string;
  kpiFactor: string;
  kpiIncludesPenalty: string;
  kpiVerifiedData: string;
  kpiFreeAllocShield: string;
  kpiBunkerVs20: string;

  // Tab 01 Controls
  ctrlKicker: string;
  ctrlTitle: string;
  quickScenario: string;
  btnHighCarbon: string;
  btnGreenDecarb: string;
  commodityRouteLabel: string;
  mrvRegimeLabel: string;
  btnActualVerified: string;
  btnDefaultPenalty: string;
  reportingYearLabel: string;
  euEtsPriceLabel: string;
  shipmentVolumeLabel: string;
  renewablePpaLabel: string;
  vesselSpeedLabel: string;
  maritimeCorridorLabel: string;
  btnSuez: string;
  btnCape: string;
  foreignPriceLabel: string;
  annex2StressLabel: string;

  // Tab 01 Globe & Sankey & Table
  globeKicker: string;
  globeTitle: string;
  badgeLowCarbon: string;
  badgeElevatedExposure: string;
  globeCorridorPrefix: string;
  globeCamCorridor: string;
  globeCamVietnam: string;
  globeCamEuBorder: string;
  globeCamPolar: string;
  globeLegendLow: string;
  globeLegendHigh: string;
  globeLegendActive: string;
  globeTelemetryHint: string;
  formulaPrefix: string;
  vs20knBaseline: string;
  sankeyKicker: string;
  sankeyTitle: string;
  annex2Included: string;
  annex2Exempt: string;
  sankeyColStage: string;
  sankeyColScope: string;
  sankeyColTreatment: string;
  sankeyHoverHint: string;
  sankeyFlowInspector: string;
  sankeyTotalCradle: string;
  tableKicker: string;
  tableTitle: string;
  colStage: string;
  colScope: string;
  colSpecific: string;
  colShipmentTotal: string;
  colAnnexStatus: string;
  netSettlementRow: string;
  verifiedOptimal: string;

  // Tab 02 Phase-out
  p2Kicker: string;
  p2Title: string;
  p2BenchmarkPrefix: string;
  p2AnnualVolume: string;
  p2EtsEscalation: string;
  p2GreenTargetPpa: string;
  p2SwitchCommodity: string;
  p2KpiBauDefault: string;
  p2KpiVerifiedBau: string;
  p2KpiGreenSavings: string;
  p2KpiVsDefault: string;
  p2KpiCapexPayback: string;
  p2KpiEstCapex: string;
  p2KpiRoi: string;
  p2ChartKicker: string;
  p2ChartTitle: string;
  p2LegendDefault: string;
  p2LegendVerified: string;
  p2LegendGreen: string;
  p2TableKicker: string;
  p2TableTitle: string;

  // Tab 03 DPP Studio
  p3Kicker: string;
  p3Title: string;
  p3VerifyMerkle: string;
  p3ExportJsonLd: string;
  p3ExportXml: string;
  p3DeclarantEori: string;
  p3InstallationId: string;
  p3VerifierId: string;
  p3QrKicker: string;
  p3QrTitle: string;
  p3SealedBadge: string;
  p3PassportUrn: string;
  p3QrPayload: string;
  p3IssuerDid: string;
  p3MerkleRootLabel: string;
  p3ArtifactsKicker: string;
  p3JsonLdTitle: string;
  p3XmlTitle: string;
  p3Copy: string;

  // Tab 04 Multi-Origin Supplier Benchmark & Vietnam ETS
  p4Kicker: string;
  p4Title: string;
  p4CommodityFamily: string;
  p4FamilySteel: string;
  p4FamilyAlu: string;
  p4VnEtsLabel: string;
  p4VnEtsPresets: string;
  p4PresetNoEts: string;
  p4PresetPilot: string;
  p4PresetPhase2: string;
  p4PresetMature: string;
  p4PresetCapTest: string;
  p4ExportCsv: string;
  p4ExportJson: string;
  p4KpiVnRetained: string;
  p4KpiVnRetainedSub: string;
  p4KpiVnNetCbam: string;
  p4KpiVnNetCbamSub: string;
  p4KpiCappedNote: string;
  p4KpiLowestLanded: string;
  p4KpiVnEdge: string;
  p4KpiVsChina: string;
  p4ChartKicker: string;
  p4ChartTitle: string;
  p4ModeTariffSplit: string;
  p4ModeLandedCost: string;
  p4LegendNetEuCbam: string;
  p4LegendDomesticRetained: string;
  p4LegendFobBase: string;
  p4LegendFreight: string;
  p4TableKicker: string;
  p4TableTitle: string;
  p4ColOrigin: string;
  p4ColDirect: string;
  p4ColCif: string;
  p4ColGrossCbam: string;
  p4ColArt9Credit: string;
  p4ColNetCbam: string;
  p4ColLanded: string;
  p4ColStatus: string;
  p4DigestLabel: string;
  p4PolicyNote: string;

  // Tab 05 PCAF Data-Quality Tiering & Recycled Scrap Quota
  p5Kicker: string;
  p5Title: string;
  p5BtnVerifyOptimize: string;
  p5BtnLoadStress: string;
  p5BtnExportDossier: string;
  p5ScrapSliderLabel: string;
  p5PcafMixTitle: string;
  p5PresetAuditGold: string;
  p5PresetMixedBom: string;
  p5PresetHighRisk: string;
  p5KpiWeightedPcaf: string;
  p5KpiUnverifiedShare: string;
  p5KpiPunitiveSurcharge: string;
  p5KpiCurrentBomTax: string;
  p5KpiScrapAbatement: string;
  p5KpiOptimalSavings: string;
  p5ChartKicker: string;
  p5ChartTitle: string;
  p5TableKicker: string;
  p5TableTitle: string;
  p5ColTier: string;
  p5ColMethod: string;
  p5ColShare: string;
  p5ColFallback: string;
  p5ColIntensity: string;
  p5ColTax: string;
  p5ColSurcharge: string;
  p5DigestLabel: string;
  p5PolicyNote: string;

  // Footer
  footerLeft: string;
  footerRight: string;
}

export const TRANSLATIONS: Record<Locale, TranslationBundle> = {
  en: {
    eyebrow: "EU REGULATION 2023/956 & IR (EU) 2026/1740 // DEFINITIVE CARBON LEDGER v3.0",
    subtitle:
      "EU CBAM 2026 Definitive Carbon Ledger, Scope 1-2-3 Twin, Digital Product Passport, VN-ETS Arbitrage & PCAF Scrap Audit",
    chipEuEts: "EU ETS CARBON PRICE",
    chipCbamTax: "CBAM BORDER TAX",
    chipImoCii: "IMO CII / SPEED",
    chipMarkup: "MARK-UP REGIME",
    actualLabel: "ACTUAL (1.00x)",
    defaultLabel: "DEFAULT",
    langToggleAria: "Switch Language EN / VI",

    tab1: "01 // NORTH SEA TWIN & CBAM",
    tab2: "03 // 2026-2034 CLIFF & ROI",
    tab3: "01 // W3C DPP & MERKLE SEAL",
    tab4: "04 // 5-ORIGIN & VN-ETS",
    tab5: "05 // PCAF & SCRAP QUOTA",
    loadingPanelLabel: "HYDRATING DETERMINISTIC LEDGER MODULE...",

    kpiBorderTaxPerTonne: "EU BORDER TAX PER TONNE",
    kpiTotalLiability: "TOTAL SHIPMENT CBAM LIABILITY",
    kpiCertificates: "CERTIFICATES TO SURRENDER",
    kpiCradleIntensity: "CRADLE-TO-BORDER INTENSITY",
    kpiFactor: "Factor",
    kpiIncludesPenalty: "Includes Default Markup Penalty:",
    kpiVerifiedData: "verified installation data",
    kpiFreeAllocShield: "Free Alloc Shield:",
    kpiBunkerVs20: "Bunker vs 20kn:",

    ctrlKicker: "STATUTORY INPUT PARAMETERS",
    ctrlTitle: "Shipment & Decarbonization Controls",
    quickScenario: "QUICK SCENARIO COMPARISON",
    btnHighCarbon: "BF-BOF COAL + DEFAULT PENALTY",
    btnGreenDecarb: "GREEN EAF + 85% PPA + 14KN",
    commodityRouteLabel: "COVERED CN-CODE COMMODITY ROUTE",
    mrvRegimeLabel: "MRV REPORTING REGIME (IR 2026/1740)",
    btnActualVerified: "ACTUAL VERIFIED (1.00x)",
    btnDefaultPenalty: "DEFAULT PENALTY",
    reportingYearLabel: "DEFINITIVE REPORTING YEAR",
    euEtsPriceLabel: "EU ETS CARBON PRICE (EUR/tCO2e)",
    shipmentVolumeLabel: "SHIPMENT VOLUME (NET MASS)",
    renewablePpaLabel: "INSTALLATION RENEWABLE PPA SHARE",
    vesselSpeedLabel: "VESSEL SERVICE SPEED (IMO CII)",
    maritimeCorridorLabel: "MARITIME CORRIDOR TO ROTTERDAM",
    btnSuez: "SUEZ CANAL (BASE)",
    btnCape: "CAPE REROUTE (+34%)",
    foreignPriceLabel: "CARBON PRICE PAID ABROAD (ART. 9)",
    annex2StressLabel: "Stress-test Annex II Expansion (charge Scope 2 on",

    globeKicker: "INTERACTIVE WEBGL TELEMETRY // THREE.JS",
    globeTitle: "Global Supply-Chain Emissions Globe & Maritime Corridor",
    badgeLowCarbon: "LOW-CARBON CORRIDOR",
    badgeElevatedExposure: "ELEVATED CBAM EXPOSURE",
    globeCorridorPrefix: "3D GEODESIC CORRIDOR",
    globeCamCorridor: "CORRIDOR",
    globeCamVietnam: "VIETNAM",
    globeCamEuBorder: "EU BORDER",
    globeCamPolar: "POLAR",
    globeLegendLow: "LOW CARBON (GREEN EAF / PPA)",
    globeLegendHigh: "HIGH CARBON / DEFAULT PENALTY",
    globeLegendActive: "ACTIVE CORRIDOR:",
    globeTelemetryHint: "MARITIME TELEMETRY (DRAG ORBIT / WHEEL ZOOM)",
    formulaPrefix: "STATUTORY FORMULA:",
    vs20knBaseline: "VS 20KN BASELINE:",
    sankeyKicker: "GHG PROTOCOL BILL-OF-MATERIALS LEDGER",
    sankeyTitle: "Scope 1-2-3 Emissions Sankey & CBAM Boundary Split",
    annex2Included: "ANNEX II INDIRECT: INCLUDED",
    annex2Exempt: "ANNEX II INDIRECT: EXEMPT (DPP TRACKED)",
    sankeyColStage: "SUPPLY-CHAIN STAGE (tCO2e)",
    sankeyColScope: "GHG PROTOCOL SCOPE",
    sankeyColTreatment: "EU CBAM BORDER TREATMENT",
    sankeyHoverHint: "HOVER ANY SANKEY RIBBON TO INSPECT EXACT tCO2e ALLOCATION ACROSS SCOPES 1-2-3",
    sankeyFlowInspector: "FLOW INSPECTOR:",
    sankeyTotalCradle: "TOTAL CRADLE-TO-BORDER:",
    tableKicker: "ITEMIZED LINE-OF-ACCOUNTING",
    tableTitle: "Cradle-to-Rotterdam Stage Emissions & CBAM Settlement",
    colStage: "Stage / Regulatory Line Item",
    colScope: "GHG Scope",
    colSpecific: "Specific (tCO2e/t)",
    colShipmentTotal: "Shipment Total (tCO2e)",
    colAnnexStatus: "CBAM Annex II Status",
    netSettlementRow: "NET EU CBAM SETTLEMENT",
    verifiedOptimal: "Verified Optimal",

    p2Kicker: "REGULATION (EU) 2023/956 ART. 31 // 9-YEAR HORIZON MODEL",
    p2Title: "2026-2034 Free-Allocation Cliff & Green Decarbonization CapEx ROI",
    p2BenchmarkPrefix: "BENCHMARK:",
    p2AnnualVolume: "ANNUAL EU IMPORT VOLUME",
    p2EtsEscalation: "EU ETS ANNUAL ESCALATION",
    p2GreenTargetPpa: "GREEN ROUTE TARGET PPA",
    p2SwitchCommodity: "SWITCH BASELINE COMMODITY",
    p2KpiBauDefault: "9-YR BAU DEFAULT PENALTY TAX",
    p2KpiVerifiedBau: "Verified BAU:",
    p2KpiGreenSavings: "9-YR GREEN ROUTE SAVINGS (VS VERIFIED)",
    p2KpiVsDefault: "Vs Default Penalty:",
    p2KpiCapexPayback: "GREEN CAPEX & PAYBACK YEAR",
    p2KpiEstCapex: "Est. CapEx:",
    p2KpiRoi: "9-YEAR DECARBONIZATION ROI",
    p2ChartKicker: "CLICK OR HOVER ANY YEAR COLUMN TO INSPECT LEDGER",
    p2ChartTitle: "Annual CBAM Liability Ramp: BAU Default vs BAU Verified vs Green Route",
    p2LegendDefault: "BAU DEFAULT PENALTY",
    p2LegendVerified: "BAU VERIFIED ACTUALS",
    p2LegendGreen: "GREEN ROUTE",
    p2TableKicker: "YEAR-BY-YEAR STATUTORY SCHEDULE (2026-2034)",
    p2TableTitle: "CBAM Phase-Out Financial Exposure Ledger",

    p3Kicker: "EU ESPR & CBAM REGISTRY PROVENANCE CREDENTIAL",
    p3Title: "Digital Product Passport (W3C Verifiable JSON-LD)",
    p3VerifyMerkle: "VERIFY SHA-256 MERKLE PROOF",
    p3ExportJsonLd: "EXPORT .JSONLD",
    p3ExportXml: "EXPORT CBAM QUARTERLY XML",
    p3DeclarantEori: "Authorized Declarant EORI",
    p3InstallationId: "Third-Country Installation ID",
    p3VerifierId: "Accredited EU Verifier ID",
    p3QrKicker: "CRYPTOGRAPHIC SEAL // DETERMINISTIC 25x25 MATRIX",
    p3QrTitle: "Customs QR Stamp & 4-Leaf SHA-256 Merkle Tree",
    p3SealedBadge: "SHA-256 SEALED",
    p3PassportUrn: "PASSPORT URN IDENTIFIER",
    p3QrPayload: "QR PAYLOAD URI",
    p3IssuerDid: "ISSUER DID / METHODOLOGY",
    p3MerkleRootLabel: "MERKLE ROOT (SHA-256(BRANCH_LEFT : BRANCH_RIGHT))",
    p3ArtifactsKicker: "MACHINE-READABLE REGULATORY ARTIFACTS",
    p3JsonLdTitle: "W3C Verifiable Credential (JSON-LD)",
    p3XmlTitle: "EU CBAM Quarterly Declaration (XML)",
    p3Copy: "COPY",

    p4Kicker: "REGULATION (EU) 2023/956 ART. 9 // VIETNAM PILOT DOMESTIC ETS ARBITRAGE",
    p4Title: "Multi-Origin Supplier Benchmark & Vietnam ETS Carbon Credit Offset",
    p4CommodityFamily: "EXPORT COMMODITY SECTOR",
    p4FamilySteel: "CN 7208 // STEEL HRC",
    p4FamilyAlu: "CN 7601 // ALUMINIUM INGOT",
    p4VnEtsLabel: "VIETNAM PILOT DOMESTIC ETS PRICE (ART. 9 DEDUCTION)",
    p4VnEtsPresets: "VN-ETS POLICY SCENARIOS",
    p4PresetNoEts: "EUR 0 (NO ETS)",
    p4PresetPilot: "EUR 8 (2026 PILOT)",
    p4PresetPhase2: "EUR 25 (PHASE 2)",
    p4PresetMature: "EUR 45 (MATURE)",
    p4PresetCapTest: "EUR 85 (CAP TEST)",
    p4ExportCsv: "EXPORT CUSTOMS CSV",
    p4ExportJson: "EXPORT BROKER JSON",
    p4KpiVnRetained: "VIETNAM ETS REVENUE RETAINED",
    p4KpiVnRetainedSub: "of Gross CBAM kept inside Vietnam",
    p4KpiVnNetCbam: "VIETNAM NET EU CBAM TARIFF",
    p4KpiVnNetCbamSub: "Gross CBAM before Art. 9 credit:",
    p4KpiCappedNote: "ART. 9 CREDIT CAPPED AT GROSS CBAM (0 EUR REMITTED)",
    p4KpiLowestLanded: "LOWEST LANDED COST (ROTTERDAM)",
    p4KpiVnEdge: "VIETNAM NET CBAM EDGE VS INDIA",
    p4KpiVsChina: "Vs China Coal:",
    p4ChartKicker: "INTERACTIVE 5-ORIGIN ARBITRAGE // CLICK ANY ORIGIN BAR TO INSPECT",
    p4ChartTitle: "5-Origin Landed Carbon Tariff & Rotterdam Cost Comparison",
    p4ModeTariffSplit: "CARBON TARIFF SPLIT (EUR/t)",
    p4ModeLandedCost: "FULL LANDED ROTTERDAM (EUR/t)",
    p4LegendNetEuCbam: "NET EU CBAM PAID TO EU",
    p4LegendDomesticRetained: "DOMESTIC ETS RETAINED (ART. 9)",
    p4LegendFobBase: "FOB EX-WORKS",
    p4LegendFreight: "SEA FREIGHT",
    p4TableKicker: "SIDE-BY-SIDE 10,000t SHIPMENT ARBITRAGE MATRIX INTO ROTTERDAM",
    p4TableTitle: "5-Origin CBAM Tariff, Art. 9 Foreign Carbon Credit & Landed Cost Ledger",
    p4ColOrigin: "Export Origin & Production Route",
    p4ColDirect: "Direct (tCO2e/t)",
    p4ColCif: "FOB + Sea (EUR/t)",
    p4ColGrossCbam: "Gross CBAM (EUR/t)",
    p4ColArt9Credit: "Art. 9 Credit (EUR/t)",
    p4ColNetCbam: "Net EU CBAM (EUR/t)",
    p4ColLanded: "Landed EU (EUR/t)",
    p4ColStatus: "Fiscal / ETS Status",
    p4DigestLabel: "CROSS-RUNTIME SHA-256 BENCHMARK AUDIT DIGEST (.NET 10 = TS):",
    p4PolicyNote:
      "ARTICLE 9 MECHANISM: Every EUR 1/tCO2e priced inside Vietnam's Domestic ETS (up to EU ETS parity) deducts EUR 1/tCO2e from EU border tariffs 1-for-1, transferring climate revenue from EU customs to Vietnam's domestic green transition without increasing Rotterdam landed cost.",

    p5Kicker: "PCAF DATA-QUALITY TIERING (SCORE 1-5) // IR (EU) 2026/1740 & RECYCLED SCRAP QUOTA",
    p5Title: "PCAF Supplier Verification Audit & Secondary Recycled Scrap Arbitrage",
    p5BtnVerifyOptimize: "VERIFY TIER-1 METERS & BOOST 65% RECYCLED SCRAP",
    p5BtnLoadStress: "LOAD UNVERIFIED PCAF-4/5 STRESS BASELINE",
    p5BtnExportDossier: "EXPORT VERIFICATION DOSSIER (.JSON)",
    p5ScrapSliderLabel: "SECONDARY RECYCLED SCRAP CONTENT",
    p5PcafMixTitle: "SUPPLIER BOM PCAF DATA-QUALITY ALLOCATION (SUM = 100%)",
    p5PresetAuditGold: "GOLD STANDARD (100% PCAF-1)",
    p5PresetMixedBom: "REALISTIC MIXED BOM (PCAF 3.05)",
    p5PresetHighRisk: "UNVERIFIED DEFAULT RISK (PCAF 4.20)",
    p5KpiWeightedPcaf: "WEIGHTED PCAF QUALITY SCORE",
    p5KpiUnverifiedShare: "Unverified default fallback exposure:",
    p5KpiPunitiveSurcharge: "IR 2026/1740 PUNITIVE SURCHARGE",
    p5KpiCurrentBomTax: "Active BOM CBAM liability:",
    p5KpiScrapAbatement: "RECYCLED SCRAP INTENSITY DROP",
    p5KpiOptimalSavings: "COMBINED TIER-1 + 65% SCRAP SAVINGS",
    p5ChartKicker: "4-STEP DECARBONIZATION & AUDIT BRIDGE // CLICK ANY WATERFALL COLUMN TO INSPECT",
    p5ChartTitle: "PCAF Verification & Recycled Scrap CBAM Liability Waterfall",
    p5TableKicker: "MULTI-TIER SUPPLIER BILL-OF-MATERIALS MRV EXPOSURE LEDGER",
    p5TableTitle: "PCAF Score 1-5 Verification Matrix & IR (EU) 2026/1740 Default Markup Impact",
    p5ColTier: "PCAF Score & Verification Tier",
    p5ColMethod: "CBAM MRV Regime",
    p5ColShare: "BOM Share",
    p5ColFallback: "Default Fallback",
    p5ColIntensity: "Effective (tCO2e/t)",
    p5ColTax: "Tier CBAM Tax",
    p5ColSurcharge: "Punitive Penalty",
    p5DigestLabel: "CROSS-RUNTIME SHA-256 PCAF & SCRAP AUDIT DIGEST (.NET 10 = TS):",
    p5PolicyNote:
      "STATUTORY INTERACTION: Under IR (EU) 2026/1740, unverified PCAF Tier 4-5 suppliers forfeit recycled scrap abatement credits and incur full EU default benchmarks escalated by +10% (2026), +20% (2027), and +30% (2028+). Upgrading suppliers to PCAF-1 accredited direct meters unlocks both 1.00x actuals and -74% steel / -92% aluminium recycled scrap intensity cuts.",

    footerLeft:
      "CARBONTRACE ESG v3.0 // DETERMINISTIC .NET 10 + TYPESCRIPT PARITY ENGINE (3x SHA-256 VERIFIED)",
    footerRight:
      "REGULATION (EU) 2023/956 | IR (EU) 2026/1740 | VN-ETS ART. 9 | PCAF 1-5 | ARCHITECT: TRUONG VAN TINH"
  },
  vi: {
    eyebrow: "QUY ĐỊNH EU 2023/956 & IR (EU) 2026/1740 // SỔ CÁI CARBON CHÍNH THỨC v3.0",
    subtitle:
      "Sổ Cái CBAM 2026 Chính Thức, Bản Sao Số Chuỗi Cung Ứng, Hộ Chiếu Số DPP, Định Giá VN-ETS & Kiểm Toán PCAF Phế Liệu",
    chipEuEts: "GIÁ CARBON EU ETS",
    chipCbamTax: "THUẾ BIÊN GIỚI CBAM",
    chipImoCii: "XẾP HẠNG IMO CII",
    chipMarkup: "CHẾ ĐỘ BÁO CÁO MRV",
    actualLabel: "THỰC TẾ (1.00x)",
    defaultLabel: "MẶC ĐỊNH",
    langToggleAria: "Chuyển ngôn ngữ EN / VI",

    tab1: "01 // BẢN SAO BIỂN BẮC & CBAM",
    tab2: "03 // LỘ TRÌNH 2026-2034",
    tab3: "01 // HỘ CHIẾU SỐ DPP",
    tab4: "04 // 5 NGUỒN & VN-ETS",
    tab5: "05 // PCAF & PHẾ LIỆU",
    loadingPanelLabel: "ĐANG NẠP MÔ-ĐUN SỔ CÁI ĐỊNH LƯỢNG...",

    kpiBorderTaxPerTonne: "THUẾ BIÊN GIỚI EU / TẤN",
    kpiTotalLiability: "TỔNG NGHĨA VỤ CBAM LÔ HÀNG",
    kpiCertificates: "CHỨNG CHỈ CBAM PHẢI NỘP",
    kpiCradleIntensity: "CƯỜNG ĐỘ PHÁT THẢI ĐẾN CẢNG EU",
    kpiFactor: "Hệ số",
    kpiIncludesPenalty: "Gồm phạt hệ số mặc định:",
    kpiVerifiedData: "dữ liệu cơ sở đã thẩm định",
    kpiFreeAllocShield: "Hạn ngạch miễn phí:",
    kpiBunkerVs20: "Nhiên liệu so với 20kn:",

    ctrlKicker: "THAM SỐ PHÁP LÝ ĐẦU VÀO",
    ctrlTitle: "Điều Khiển Lô Hàng & Giảm Phát Thải",
    quickScenario: "SO SÁNH KỊCH BẢN NHANH",
    btnHighCarbon: "LÒ CAO THAN + PHẠT MẶC ĐỊNH",
    btnGreenDecarb: "THÉP XANH EAF + 85% PPA + 14KN",
    commodityRouteLabel: "DANH MỤC HÀNG HÓA MÃ CN CHỊU CBAM",
    mrvRegimeLabel: "CHẾ ĐỘ BÁO CÁO MRV (IR 2026/1740)",
    btnActualVerified: "THỰC TẾ THẨM ĐỊNH (1.00x)",
    btnDefaultPenalty: "PHẠT MẶC ĐỊNH",
    reportingYearLabel: "NĂM BÁO CÁO CHÍNH THỨC",
    euEtsPriceLabel: "GIÁ CARBON EU ETS (EUR/tCO2e)",
    shipmentVolumeLabel: "KHỐI LƯỢNG LÔ HÀNG (TẤN)",
    renewablePpaLabel: "TỶ LỆ ĐIỆN TÁI TẠO PPA NHÀ MÁY",
    vesselSpeedLabel: "TỐC ĐỘ TÀU BIỂN (LUẬT LẬP PHƯƠNG IMO)",
    maritimeCorridorLabel: "TUYẾN HÀNG HẢI ĐẾN ROTTERDAM",
    btnSuez: "KÊNH ĐÀO SUEZ (GỐC)",
    btnCape: "MŨI HẢO VỌNG (+34%)",
    foreignPriceLabel: "GIÁ CARBON ĐÃ NỘP TẠI NƯỚC XUẤT (ĐIỀU 9)",
    annex2StressLabel: "Kiểm thử mở rộng Phụ lục II (tính Scope 2 cho",

    globeKicker: "ĐO LƯỜNG WEBGL TƯƠNG TÁC // THREE.JS",
    globeTitle: "Địa Cầu 3D Phát Thải Chuỗi Cung Ứng & Tuyến Hàng Hải",
    badgeLowCarbon: "HÀNH LANG PHÁT THẢI THẤP",
    badgeElevatedExposure: "RỦI RO THUẾ CBAM CAO",
    globeCorridorPrefix: "HÀNH LANG TRẮC ĐỊA 3D",
    globeCamCorridor: "TUYẾN BIỂN",
    globeCamVietnam: "VIỆT NAM",
    globeCamEuBorder: "CỬA KHẨU EU",
    globeCamPolar: "CỰC BẮC",
    globeLegendLow: "PHÁT THẢI THẤP (EAF XANH / PPA)",
    globeLegendHigh: "PHÁT THẢI CAO / PHẠT MẶC ĐỊNH",
    globeLegendActive: "CƯỜNG ĐỘ TUYẾN:",
    globeTelemetryHint: "HÀNG HẢI (KÉO ĐỂ XOAY / CUỘN ĐỂ THU PHÓNG)",
    formulaPrefix: "CÔNG THỨC PHÁP LÝ:",
    vs20knBaseline: "SO VỚI CHUẨN 20KN:",
    sankeyKicker: "SỔ CÁI PHÁT THẢI THEO GIAO THỨC GHG",
    sankeyTitle: "Biểu Đồ Sankey Scope 1-2-3 & Phân Tách Ranh Giới CBAM",
    annex2Included: "PHỤ LỤC II GIÁN TIẾP: TÍNH THUẾ",
    annex2Exempt: "PHỤ LỤC II GIÁN TIẾP: MIỄN (GHI DPP)",
    sankeyColStage: "GIAI ĐOẠN CHUỖI CUNG ỨNG (tCO2e)",
    sankeyColScope: "PHẠM VI GHG PROTOCOL",
    sankeyColTreatment: "XỬ LÝ BIÊN GIỚI EU CBAM",
    sankeyHoverHint: "DI CHUỘT VÀO DẢI SANKEY ĐỂ XEM PHÂN BỔ CHÍNH XÁC tCO2e QUA SCOPE 1-2-3",
    sankeyFlowInspector: "CHI TIẾT LUỒNG:",
    sankeyTotalCradle: "TỔNG PHÁT THẢI ĐẾN CẢNG EU:",
    tableKicker: "HẠCH TOÁN CHI TIẾT TỪNG CÔNG ĐOẠN",
    tableTitle: "Phát Thải Từ Mỏ Đến Rotterdam & Quyết Toán CBAM",
    colStage: "Công Đoạn / Khoản Mục Pháp Lý",
    colScope: "Phạm Vi GHG",
    colSpecific: "Suất Phát Thải (tCO2e/t)",
    colShipmentTotal: "Tổng Lô Hàng (tCO2e)",
    colAnnexStatus: "Trạng Thái Phụ Lục II",
    netSettlementRow: "QUYẾT TOÁN THUẾ EU CBAM RÒNG",
    verifiedOptimal: "Đã Thẩm Định Tối Ưu",

    p2Kicker: "QUY ĐỊNH (EU) 2023/956 ĐIỀU 31 // MÔ HÌNH 9 NĂM",
    p2Title: "Lộ Trình Cắt Giảm Hạn Ngạch Miễn Phí 2026-2034 & ROI Chuyển Đổi Xanh",
    p2BenchmarkPrefix: "ĐỐI SÁNH:",
    p2AnnualVolume: "SẢN LƯỢNG XUẤT KHẨU EU / NĂM",
    p2EtsEscalation: "TỐC ĐỘ TĂNG GIÁ EU ETS / NĂM",
    p2GreenTargetPpa: "MỤC TIÊU ĐIỆN TÁI TẠO PPA XANH",
    p2SwitchCommodity: "CHỌN HÀNG HÓA CƠ SỞ",
    p2KpiBauDefault: "THUẾ 9 NĂM (PHẠT MẶC ĐỊNH)",
    p2KpiVerifiedBau: "BAU Đã Thẩm Định:",
    p2KpiGreenSavings: "TIẾT KIỆM 9 NĂM LỘ TRÌNH XANH",
    p2KpiVsDefault: "So Với Phạt Mặc Định:",
    p2KpiCapexPayback: "VỐN ĐẦU TƯ CAPEX & NĂM HOÀN VỐN",
    p2KpiEstCapex: "CapEx Ước Tính:",
    p2KpiRoi: "TỶ SUẤT SINH LỜI ROI 9 NĂM",
    p2ChartKicker: "NHẤP HOẶC DI CHUỘT VÀO CỘT NĂM ĐỂ KIỂM TRA SỔ CÁI",
    p2ChartTitle: "Đường Cong Thuế CBAM Hằng Năm: Mặc Định vs Thực Tế vs Lộ Trình Xanh",
    p2LegendDefault: "BAU PHẠT MẶC ĐỊNH",
    p2LegendVerified: "BAU THỰC TẾ THẨM ĐỊNH",
    p2LegendGreen: "LỘ TRÌNH XANH",
    p2TableKicker: "LỊCH TRÌNH PHÁP LÝ TỪNG NĂM (2026-2034)",
    p2TableTitle: "Sổ Cái Rủi Ro Tài Chính Lộ Trình Cắt Giảm Hạn Ngạch CBAM",

    p3Kicker: "CHỨNG CHỈ NGUỒN GỐC EU ESPR & SỔ ĐĂNG KÝ CBAM",
    p3Title: "Hộ Chiếu Sản Phẩm Số DPP (W3C Verifiable JSON-LD)",
    p3VerifyMerkle: "XÁC THỰC CHỨNG MINH MERKLE SHA-256",
    p3ExportJsonLd: "XUẤT FILE .JSONLD",
    p3ExportXml: "XUẤT TỜ KHAI CBAM XML",
    p3DeclarantEori: "Mã EORI Nhà Nhập Khẩu Ủy Quyền",
    p3InstallationId: "Mã Cơ Sở Sản Xuất Nước Xuất Khẩu",
    p3VerifierId: "Mã Tổ Chức Thẩm Định EU",
    p3QrKicker: "NIÊM PHONG MẬT MÃ // MA TRẬN QR 25x25 XÁC ĐỊNH",
    p3QrTitle: "Tem QR Hải Quan & Cây Merkle SHA-256 4 Lá",
    p3SealedBadge: "NIÊM PHONG SHA-256",
    p3PassportUrn: "ĐỊNH DANH URN HỘ CHIẾU",
    p3QrPayload: "CHUỖI TẢI MÃ QR",
    p3IssuerDid: "ĐỊNH DANH TỔ CHỨC PHÁT HÀNH / PHƯƠNG PHÁP",
    p3MerkleRootLabel: "GỐC MERKLE (SHA-256(NHÁNH_TRÁI : NHÁNH_PHẢI))",
    p3ArtifactsKicker: "HỒ SƠ PHÁP LÝ CHUẨN MÁY ĐỌC",
    p3JsonLdTitle: "Chứng Chỉ Xác Thực W3C (JSON-LD)",
    p3XmlTitle: "Tờ Khai CBAM Quý Chính Thức (XML)",
    p3Copy: "SAO CHÉP",

    p4Kicker: "QUY ĐỊNH (EU) 2023/956 ĐIỀU 9 // KHẤU TRỪ SÀN CARBON THÍ ĐIỂM VIỆT NAM (VN-ETS)",
    p4Title: "Đối Sánh 5 Nguồn Xuất Khẩu & Khấu Trừ Tín Chỉ Sàn Carbon Việt Nam (VN-ETS)",
    p4CommodityFamily: "NHÓM NGÀNH XUẤT KHẨU",
    p4FamilySteel: "CN 7208 // THÉP CUỘN CÁN NÓNG HRC",
    p4FamilyAlu: "CN 7601 // NHÔM THỎI NGUYÊN SINH",
    p4VnEtsLabel: "GIÁ SÀN CARBON NỘI ĐỊA VIỆT NAM (KHẤU TRỪ ĐIỀU 9)",
    p4VnEtsPresets: "KỊCH BẢN CHÍNH SÁCH VN-ETS",
    p4PresetNoEts: "0 EUR (CHƯA ETS)",
    p4PresetPilot: "8 EUR (THÍ ĐIỂM 2026)",
    p4PresetPhase2: "25 EUR (GIAI ĐOẠN 2)",
    p4PresetMature: "45 EUR (TRƯỞNG THÀNH)",
    p4PresetCapTest: "85 EUR (KIỂM THỬ TRẦN)",
    p4ExportCsv: "XUẤT CSV HẢI QUAN",
    p4ExportJson: "XUẤT JSON ĐẠI LÝ",
    p4KpiVnRetained: "NGUỒN THU CARBON GIỮ LẠI TẠI VIỆT NAM",
    p4KpiVnRetainedSub: "tổng thuế CBAM được giữ lại trong nước",
    p4KpiVnNetCbam: "THUẾ EU CBAM RÒNG VIỆT NAM PHẢI NỘP",
    p4KpiVnNetCbamSub: "CBAM gộp trước khấu trừ Điều 9:",
    p4KpiCappedNote: "ĐÃ CHẠM TRẦN KHẤU TRỪ ĐIỀU 9 (0 EUR NỘP EU)",
    p4KpiLowestLanded: "NGUỒN CÓ GIÁ CẬP CẢNG ROTTERDAM THẤP NHẤT",
    p4KpiVnEdge: "LỢI THẾ THUẾ CBAM VIỆT NAM SO VỚI ẤN ĐỘ",
    p4KpiVsChina: "So với Trung Quốc (Than):",
    p4ChartKicker: "SO SÁNH 5 NGUỒN TƯƠNG TÁC // NHẤP VÀO CỘT ĐỂ XEM CHI TIẾT",
    p4ChartTitle: "Biểu Đồ So Sánh Thuế Carbon Biên Giới & Giá Cập Cảng EU (5 Quốc Gia)",
    p4ModeTariffSplit: "PHÂN TÁCH THUẾ CARBON (EUR/t)",
    p4ModeLandedCost: "GIÁ CẬP CẢNG ROTTERDAM (EUR/t)",
    p4LegendNetEuCbam: "THUẾ CBAM RÒNG NỘP EU",
    p4LegendDomesticRetained: "THUẾ CARBON GIỮ LẠI NỘI ĐỊA (ĐIỀU 9)",
    p4LegendFobBase: "GIÁ XUẤT XƯỞNG FOB",
    p4LegendFreight: "CƯỚC VẬN TẢI BIỂN",
    p4TableKicker: "MA TRẬN ĐỐI SÁNH LÔ HÀNG 10,000 TẤN CẬP CẢNG ROTTERDAM",
    p4TableTitle: "Sổ Cái 5 Nguồn Xuất Khẩu: Thuế CBAM, Khấu Trừ Điều 9 & Tổng Chi Phí Cập Cảng",
    p4ColOrigin: "Quốc Gia Xuất Khẩu & Công Nghệ",
    p4ColDirect: "Trực Tiếp (tCO2e/t)",
    p4ColCif: "FOB + Biển (EUR/t)",
    p4ColGrossCbam: "CBAM Gộp (EUR/t)",
    p4ColArt9Credit: "Khấu Trừ Đ.9 (EUR/t)",
    p4ColNetCbam: "CBAM Ròng EU (EUR/t)",
    p4ColLanded: "Cập Cảng EU (EUR/t)",
    p4ColStatus: "Trạng Thái ETS",
    p4DigestLabel: "MÃ KIỂM TOÁN SHA-256 ĐỐI SÁNH (.NET 10 = TS):",
    p4PolicyNote:
      "CƠ CHẾ ĐIỀU 9 CBAM: Mỗi 1 EUR/tCO2e được định giá trên Sàn Carbon Việt Nam (VN-ETS, tối đa bằng giá EU ETS) sẽ khấu trừ trực tiếp 1 EUR/tCO2e thuế biên giới EU, giữ lại nguồn thu chuyển đổi xanh cho ngân sách Việt Nam mà không làm tăng giá cập cảng Rotterdam.",

    p5Kicker: "PHÂN HẠNG CHẤT LƯỢNG DỮ LIỆU PCAF (1-5) // IR (EU) 2026/1740 & TỶ LỆ PHẾ LIỆU TÁI CHẾ",
    p5Title: "Kiểm Toán Chất Lượng Dữ Liệu PCAF & Tối Ưu Tỷ Lệ Phế Liệu Tái Chế",
    p5BtnVerifyOptimize: "XÁC THỰC ĐO ĐẾM BẬC 1 & NÂNG 65% PHẾ LIỆU TÁI CHẾ",
    p5BtnLoadStress: "NẠP KỊCH BẢN RỦI RO PCAF-4/5 CHƯA THẨM ĐỊNH",
    p5BtnExportDossier: "XUẤT HỒ SƠ THẨM ĐỊNH (.JSON)",
    p5ScrapSliderLabel: "TỶ LỆ PHẾ LIỆU TÁI CHẾ THỨ CẤP",
    p5PcafMixTitle: "PHÂN BỔ CHẤT LƯỢNG DỮ LIỆU PCAF NHÀ CUNG CẤP (TỔNG = 100%)",
    p5PresetAuditGold: "CHUẨN VÀNG (100% PCAF-1)",
    p5PresetMixedBom: "HỖN HỢP THỰC TẾ (PCAF 3.05)",
    p5PresetHighRisk: "RỦI RO MẶC ĐỊNH CAO (PCAF 4.20)",
    p5KpiWeightedPcaf: "ĐIỂM CHẤT LƯỢNG PCAF BÌNH QUÂN",
    p5KpiUnverifiedShare: "Tỷ trọng bị áp phạt mặc định EU:",
    p5KpiPunitiveSurcharge: "PHỤ PHÍ PHẠT IR (EU) 2026/1740",
    p5KpiCurrentBomTax: "Thuế CBAM danh mục hiện tại:",
    p5KpiScrapAbatement: "GIẢM PHÁT THẢI NHỜ PHẾ LIỆU",
    p5KpiOptimalSavings: "TỔNG TIẾT KIỆM BẬC 1 + 65% PHẾ LIỆU",
    p5ChartKicker: "CẦU GIẢM PHÁT THẢI 4 BƯỚC // NHẤP VÀO CỘT THÁC NƯỚC ĐỂ XEM CHI TIẾT",
    p5ChartTitle: "Biểu Đồ Thác Nước Nghĩa Vụ CBAM: Thẩm Định PCAF & Phế Liệu Tái Chế",
    p5TableKicker: "SỔ CÁI RỦI RO MRV ĐA TẦNG NHÀ CUNG CẤP (BILL OF MATERIALS)",
    p5TableTitle: "Ma Trận Thẩm Định PCAF Bậc 1-5 & Tác Động Hệ Số Phạt IR (EU) 2026/1740",
    p5ColTier: "Điểm PCAF & Cấp Độ Thẩm Định",
    p5ColMethod: "Chế Độ MRV CBAM",
    p5ColShare: "Tỷ Trọng BOM",
    p5ColFallback: "Áp Mặc Định",
    p5ColIntensity: "Cường Độ (tCO2e/t)",
    p5ColTax: "Thuế CBAM Bậc",
    p5ColSurcharge: "Tiền Phạt Thêm",
    p5DigestLabel: "MÃ KIỂM TOÁN SHA-256 PCAF & PHẾ LIỆU (.NET 10 = TS):",
    p5PolicyNote:
      "TƯƠNG TÁC PHÁP LÝ: Theo IR (EU) 2026/1740, nhà cung cấp PCAF Bậc 4-5 chưa thẩm định sẽ mất quyền khấu trừ phát thải phế liệu tái chế và chịu mức mặc định cộng phạt +10% (2026), +20% (2027), +30% (2028+). Nâng cấp đo đếm trực tiếp PCAF-1 mở khóa đồng thời hệ số thực tế 1.00x và giảm -74% thép / -92% nhôm phế liệu.",

    footerLeft:
      "CARBONTRACE ESG v3.0 // ĐỘNG CƠ ĐỒNG NHẤT .NET 10 + TYPESCRIPT (3x XÁC THỰC SHA-256)",
    footerRight:
      "QUY ĐỊNH (EU) 2023/956 | IR (EU) 2026/1740 | VN-ETS Đ.9 | PCAF 1-5 | KIẾN TRÚC SƯ: TRƯƠNG VĂN TÌNH"
  }
};
