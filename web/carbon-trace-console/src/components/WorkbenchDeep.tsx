import React from "react";
import {
  CbamCalculationResult,
  CommodityFamily,
  CommodityId,
  DataReportingMode,
  DigitalProductPassport,
  MaritimeRouteId,
  SupplierBenchmarkResult,
  SupplyQualityResult
} from "../engines/cbamEngine";
import { TranslationBundle } from "../i18n/translations";
import { DppStudioPanel } from "./DppStudioPanel";
import { PhaseOutChartSvg } from "./PhaseOutChartSvg";
import { PhaseOutRoiPanel } from "./PhaseOutRoiPanel";
import { ScopeSankeySvg } from "./ScopeSankeySvg";
import { SupplierBenchmarkPanel } from "./SupplierBenchmarkPanel";
import { PcafMixState, SupplyQualityPanel } from "./SupplyQualityPanel";

export type DeepModuleTab =
  | "sankey_ledger"
  | "phaseout_roi"
  | "dpp_studio"
  | "supplier_benchmark"
  | "pcaf_scrap";

export interface WorkbenchDeepProps {
  activeModule: DeepModuleTab;
  onSelectModule: (mod: DeepModuleTab) => void;
  calcResult: CbamCalculationResult;
  commodityId: CommodityId;
  tonnes: number;
  reportingYear: number;
  dataReportingMode: DataReportingMode;
  euEtsPriceEur: number;
  renewablePpaPct: number;
  foreignCarbonPriceEur: number;
  maritimeRoute: MaritimeRouteId;
  annualTonnes: number;
  etsEscalationPct: number;
  greenTargetPpaPct: number;
  selectedForecastYear: number;
  importerEori: string;
  installationId: string;
  verifierAccreditationId: string;
  benchmarkFamily: CommodityFamily;
  vietnamEtsPriceEur: number;
  qualityFamily: CommodityFamily;
  secondaryScrapPct: number;
  pcafMix: PcafMixState;
  passport: DigitalProductPassport;
  supplierBenchmark: SupplierBenchmarkResult;
  supplyQuality: SupplyQualityResult;
  replayToken: string | null;
  replayDigest: string | null;
  onMintReplayProof: () => void;
  onSelectCommodity: (id: CommodityId) => void;
  onChangeAnnualTonnes: (val: number) => void;
  onChangeEtsEscalation: (val: number) => void;
  onChangeGreenTargetPpa: (val: number) => void;
  onSelectForecastYear: (year: number) => void;
  onChangeImporterEori: (val: string) => void;
  onChangeInstallationId: (val: string) => void;
  onChangeVerifierId: (val: string) => void;
  onChangeBenchmarkFamily: (family: CommodityFamily) => void;
  onChangeVietnamEtsPrice: (eur: number) => void;
  onChangeReportingYear: (year: number) => void;
  onChangeTonnes: (tonnes: number) => void;
  onChangeQualityFamily: (family: CommodityFamily) => void;
  onChangeSecondaryScrapPct: (pct: number) => void;
  onChangePcafMix: (mix: PcafMixState) => void;
  onVerifyTier1AndBoost65Scrap: () => void;
  onLoadUnverifiedStressBaseline: () => void;
  t: TranslationBundle;
  locale: "en" | "vi";
}

export const WorkbenchDeep: React.FC<WorkbenchDeepProps> = ({
  activeModule,
  onSelectModule,
  calcResult,
  commodityId,
  tonnes,
  reportingYear,
  dataReportingMode,
  euEtsPriceEur,
  renewablePpaPct,
  foreignCarbonPriceEur,
  maritimeRoute,
  annualTonnes,
  etsEscalationPct,
  greenTargetPpaPct,
  selectedForecastYear,
  importerEori,
  installationId,
  verifierAccreditationId,
  benchmarkFamily,
  vietnamEtsPriceEur,
  qualityFamily,
  secondaryScrapPct,
  pcafMix,
  passport,
  supplierBenchmark,
  supplyQuality,
  replayToken,
  replayDigest,
  onMintReplayProof,
  onSelectCommodity,
  onChangeAnnualTonnes,
  onChangeEtsEscalation,
  onChangeGreenTargetPpa,
  onSelectForecastYear,
  onChangeImporterEori,
  onChangeInstallationId,
  onChangeVerifierId,
  onChangeBenchmarkFamily,
  onChangeVietnamEtsPrice,
  onChangeReportingYear,
  onChangeTonnes,
  onChangeQualityFamily,
  onChangeSecondaryScrapPct,
  onChangePcafMix,
  onVerifyTier1AndBoost65Scrap,
  onLoadUnverifiedStressBaseline,
  t,
  locale
}) => {
  return (
    <section className="deep-workbench-shell" aria-label="CBAM Deep Compliance Workbench">
      <div className="deep-workbench-nav">
        <div className="deep-nav-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeModule === "dpp_studio"}
            className={`deep-tab-btn ${activeModule === "dpp_studio" ? "active" : ""}`}
            onClick={() => onSelectModule("dpp_studio")}
          >
            {t.tab3}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeModule === "sankey_ledger"}
            className={`deep-tab-btn ${activeModule === "sankey_ledger" ? "active" : ""}`}
            onClick={() => onSelectModule("sankey_ledger")}
          >
            {locale === "vi" ? "02 // SANKEY SCOPE 1-2-3" : "02 // SCOPE 1-2-3 SANKEY"}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeModule === "phaseout_roi"}
            className={`deep-tab-btn ${activeModule === "phaseout_roi" ? "active" : ""}`}
            onClick={() => onSelectModule("phaseout_roi")}
          >
            {t.tab2}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeModule === "supplier_benchmark"}
            className={`deep-tab-btn ${activeModule === "supplier_benchmark" ? "active" : ""}`}
            onClick={() => onSelectModule("supplier_benchmark")}
          >
            {t.tab4}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeModule === "pcaf_scrap"}
            className={`deep-tab-btn ${activeModule === "pcaf_scrap" ? "active" : ""}`}
            onClick={() => onSelectModule("pcaf_scrap")}
          >
            {t.tab5}
          </button>
        </div>

        <div className="deep-replay-strip">
          <button type="button" className="action-btn small primary" onClick={onMintReplayProof}>
            {locale === "vi" ? "NIÊM PHONG URL ?REPLAY=" : "MINT ?REPLAY= PROOF"}
          </button>
          {replayDigest && (
            <span className="mono replay-digest-pill">
              SHA-256: {replayDigest.slice(0, 16).toUpperCase()}
              {replayToken ? ` (${replayToken.length}B)` : ""}
            </span>
          )}
        </div>
      </div>

      {activeModule === "sankey_ledger" && (
        <div className="ledger-sheet">
          <div className="sheet-header">
            <div className="sheet-title-group">
              <span className="sheet-kicker">{t.sankeyKicker}</span>
              <h2 className="sheet-title">{t.sankeyTitle}</h2>
            </div>
            <span className="status-badge teal">
              {calcResult.indirectEmissionsApplicable ? t.annex2Included : t.annex2Exempt}
            </span>
          </div>
          <div className="sheet-body">
            <ScopeSankeySvg result={calcResult} t={t} />
          </div>
        </div>
      )}

      {activeModule === "phaseout_roi" && (
        <PhaseOutRoiPanel
          commodityId={commodityId}
          annualTonnes={annualTonnes}
          euEtsPriceEur={euEtsPriceEur}
          etsEscalationPct={etsEscalationPct}
          renewablePpaPct={renewablePpaPct}
          greenTargetPpaPct={greenTargetPpaPct}
          foreignCarbonPriceEur={foreignCarbonPriceEur}
          selectedForecastYear={selectedForecastYear}
          onChangeAnnualTonnes={onChangeAnnualTonnes}
          onChangeEtsEscalation={onChangeEtsEscalation}
          onChangeGreenTargetPpa={onChangeGreenTargetPpa}
          onSelectCommodity={onSelectCommodity}
          onSelectForecastYear={onSelectForecastYear}
          ChartComponent={PhaseOutChartSvg}
          t={t}
        />
      )}

      {activeModule === "dpp_studio" && (
        <DppStudioPanel
          passport={passport}
          importerEori={importerEori}
          installationId={installationId}
          verifierAccreditationId={verifierAccreditationId}
          onChangeImporterEori={onChangeImporterEori}
          onChangeInstallationId={onChangeInstallationId}
          onChangeVerifierId={onChangeVerifierId}
          t={t}
        />
      )}

      {activeModule === "supplier_benchmark" && (
        <SupplierBenchmarkPanel
          benchmark={supplierBenchmark}
          commodityFamily={benchmarkFamily}
          vietnamEtsPriceEur={vietnamEtsPriceEur}
          reportingYear={reportingYear}
          tonnes={tonnes}
          dataReportingMode={dataReportingMode}
          maritimeRoute={maritimeRoute}
          importerEori={importerEori}
          verifierAccreditationId={verifierAccreditationId}
          onChangeCommodityFamily={onChangeBenchmarkFamily}
          onChangeVietnamEtsPrice={onChangeVietnamEtsPrice}
          onChangeReportingYear={onChangeReportingYear}
          onChangeTonnes={onChangeTonnes}
          t={t}
        />
      )}

      {activeModule === "pcaf_scrap" && (
        <SupplyQualityPanel
          quality={supplyQuality}
          commodityFamily={qualityFamily}
          secondaryScrapPct={secondaryScrapPct}
          pcafMix={pcafMix}
          reportingYear={reportingYear}
          importerEori={importerEori}
          installationId={installationId}
          verifierAccreditationId={verifierAccreditationId}
          onChangeCommodityFamily={onChangeQualityFamily}
          onChangeSecondaryScrapPct={onChangeSecondaryScrapPct}
          onChangePcafMix={onChangePcafMix}
          onChangeReportingYear={onChangeReportingYear}
          onVerifyTier1AndBoost65Scrap={onVerifyTier1AndBoost65Scrap}
          onLoadUnverifiedStressBaseline={onLoadUnverifiedStressBaseline}
          t={t}
        />
      )}
    </section>
  );
};

export default WorkbenchDeep;
