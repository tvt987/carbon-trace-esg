import React, { useMemo, useState } from "react";
import { DigitalProductPassport } from "../engines/cbamEngine";
import { sha256Hex } from "../engines/sha256";

interface DppStudioPanelProps {
  passport: DigitalProductPassport;
  importerEori: string;
  installationId: string;
  verifierAccreditationId: string;
  onChangeImporterEori: (val: string) => void;
  onChangeInstallationId: (val: string) => void;
  onChangeVerifierId: (val: string) => void;
}

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export const DppStudioPanel: React.FC<DppStudioPanelProps> = ({
  passport,
  importerEori,
  installationId,
  verifierAccreditationId,
  onChangeImporterEori,
  onChangeInstallationId,
  onChangeVerifierId
}) => {
  const [payloadView, setPayloadView] = useState<"jsonld" | "xml">("jsonld");
  const [copiedBanner, setCopiedBanner] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<string | null>(null);

  const jsonLdString = useMemo(() => {
    const cleanVc = {
      "@context": passport["@context"],
      type: passport.type,
      id: passport.id,
      issuer: passport.issuer,
      issuanceDate: passport.issuanceDate,
      credentialSubject: {
        importerEori: passport.importerEori,
        installationId: passport.installationId,
        verifierAccreditationId: passport.verifierAccreditationId,
        cnCode: passport.calculation.cnCode,
        commodityName: passport.calculation.commodityName,
        productionRoute: passport.calculation.productionRoute,
        netMassTonnes: passport.calculation.tonnes,
        reportingYear: passport.calculation.reportingYear,
        reportingMethodology: passport.calculation.dataReportingMode.toUpperCase(),
        defaultMarkupFactor: passport.calculation.defaultMarkupFactor,
        specificEmbeddedEmissions: {
          scope1DirectTco2ePerTonne: passport.calculation.directPerTonne,
          scope2ElectricityTco2ePerTonne: passport.calculation.scope2ElectricityPerTonne,
          applicableIndirectTco2ePerTonne: passport.calculation.applicableIndirectPerTonne,
          scope3MaritimeTco2ePerTonne: passport.calculation.seaFreightPerTonne,
          totalCradleToBorderTco2ePerTonne: passport.calculation.totalCradleToBorderPerTonne
        },
        cbamSettlement: {
          euEtsQuarter: passport.calculation.euEtsQuarter,
          euEtsPriceEur: passport.calculation.euEtsPriceEur,
          freeAllocationRetentionFactor: passport.calculation.freeAllocationRetentionFactor,
          certificatesToSurrender: passport.calculation.certificatesOwed,
          totalCbamLiabilityEur: passport.calculation.totalCbamTaxEur
        },
        maritimeCii: {
          route: passport.calculation.maritimeRoute.toUpperCase(),
          vesselSpeedKnots: passport.calculation.vesselSpeedKnots,
          imoCiiRating: passport.calculation.imoCiiRating
        }
      },
      proof: {
        type: "MerkleProof2026",
        hashAlgorithm: passport.merkleProvenance.algorithm,
        merkleRoot: passport.merkleProvenance.merkleRoot,
        leaves: passport.merkleProvenance.leaves
      }
    };
    return JSON.stringify(cleanVc, null, 2);
  }, [passport]);

  const handleVerifyMerkle = (): void => {
    const leaves = passport.merkleProvenance.leaves;
    const h0 = sha256Hex(leaves[0].canonicalPayload);
    const h1 = sha256Hex(leaves[1].canonicalPayload);
    const h2 = sha256Hex(leaves[2].canonicalPayload);
    const h3 = sha256Hex(leaves[3].canonicalPayload);
    const left = sha256Hex(`${h0}:${h1}`);
    const right = sha256Hex(`${h2}:${h3}`);
    const root = sha256Hex(`${left}:${right}`);

    if (
      h0 === leaves[0].sha256 &&
      h1 === leaves[1].sha256 &&
      h2 === leaves[2].sha256 &&
      h3 === leaves[3].sha256 &&
      root === passport.merkleProvenance.merkleRoot
    ) {
      setAuditResult(
        `VERIFIED // 4/4 LEAF SHA-256 HASHES & MERKLE ROOT MATCH (${root.slice(0, 16).toUpperCase()}...)`
      );
    } else {
      setAuditResult("AUDIT FAILURE // MERKLE DIGEST MISMATCH DETECTED");
    }
  };

  const handleCopyActive = async (): Promise<void> => {
    const text = payloadView === "jsonld" ? jsonLdString : passport.cbamQuarterlyXmlPreview;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBanner(payloadView === "jsonld" ? "COPIED JSON-LD" : "COPIED CBAM XML");
      setTimeout(() => setCopiedBanner(null), 2200);
    } catch {
      setCopiedBanner("CLIPBOARD UNAVAILABLE");
    }
  };

  const qrCellSize = 7;
  const qrMargin = 14;
  const qrSvgDim = passport.qrMatrix.size * qrCellSize + qrMargin * 2;

  return (
    <div className="control-stack">
      {/* Top Verifier Metadata & Actions */}
      <div className="ledger-sheet">
        <div className="sheet-header">
          <div className="sheet-title-group">
            <span className="sheet-kicker">EU ESPR &amp; CBAM REGISTRY PROVENANCE CREDENTIAL</span>
            <h2 className="sheet-title">Digital Product Passport (W3C Verifiable JSON-LD)</h2>
          </div>
          <div className="quick-scenario-bar">
            <button type="button" className="action-btn primary" onClick={handleVerifyMerkle}>
              VERIFY SHA-256 MERKLE PROOF
            </button>
            <button
              type="button"
              className="action-btn"
              onClick={() =>
                triggerDownload(
                  `eu-cbam-dpp-${passport.calculation.cnCode}-${passport.merkleProvenance.merkleRoot.slice(0, 8)}.jsonld`,
                  jsonLdString,
                  "application/ld+json"
                )
              }
            >
              EXPORT .JSONLD
            </button>
            <button
              type="button"
              className="action-btn"
              onClick={() =>
                triggerDownload(
                  `cbam-quarterly-report-${passport.calculation.cnCode}-${passport.calculation.reportingYear}.xml`,
                  passport.cbamQuarterlyXmlPreview,
                  "application/xml"
                )
              }
            >
              EXPORT CBAM QUARTERLY XML
            </button>
          </div>
        </div>

        <div className="sheet-body">
          <div className="grid-3-kpi" style={{ marginBottom: 14 }}>
            <div className="control-group">
              <label className="control-label" htmlFor="eori-input">
                Authorized Declarant EORI
              </label>
              <input
                id="eori-input"
                type="text"
                className="text-input"
                value={importerEori}
                onChange={(e) => onChangeImporterEori(e.target.value)}
              />
            </div>
            <div className="control-group">
              <label className="control-label" htmlFor="inst-input">
                Third-Country Installation ID
              </label>
              <input
                id="inst-input"
                type="text"
                className="text-input"
                value={installationId}
                onChange={(e) => onChangeInstallationId(e.target.value)}
              />
            </div>
            <div className="control-group">
              <label className="control-label" htmlFor="ver-input">
                Accredited EU Verifier ID
              </label>
              <input
                id="ver-input"
                type="text"
                className="text-input"
                value={verifierAccreditationId}
                onChange={(e) => onChangeVerifierId(e.target.value)}
              />
            </div>
          </div>

          {auditResult && (
            <div
              className="formula-strip"
              style={{
                background: "#ecfdf5",
                borderColor: "#065f46",
                color: "#065f46",
                fontWeight: 700
              }}
            >
              <span>{auditResult}</span>
              <span>PASSPORT URN: {passport.id}</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Split: QR Matrix + Merkle Tree vs JSON-LD / XML Inspector */}
      <div className="grid-2-col">
        {/* Left: Deterministic QR Matrix + Binary Merkle Tree */}
        <div className="ledger-sheet">
          <div className="sheet-header">
            <div className="sheet-title-group">
              <span className="sheet-kicker">CRYPTOGRAPHIC SEAL // DETERMINISTIC 25x25 MATRIX</span>
              <h3 className="sheet-title">Customs QR Stamp &amp; 4-Leaf SHA-256 Merkle Tree</h3>
            </div>
            <span className="status-badge emerald">SHA-256 SEALED</span>
          </div>

          <div className="sheet-body">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 18,
                alignItems: "center",
                marginBottom: 16,
                paddingBottom: 16,
                borderBottom: "1px solid #cbd5c8"
              }}
            >
              <div
                style={{
                  border: "1px solid #1e293b",
                  background: "#ffffff",
                  padding: 6,
                  display: "inline-block"
                }}
              >
                <svg
                  width={qrSvgDim}
                  height={qrSvgDim}
                  viewBox={`0 0 ${qrSvgDim} ${qrSvgDim}`}
                  role="img"
                  aria-label="Deterministic Digital Product Passport QR Verification Matrix"
                >
                  <rect width={qrSvgDim} height={qrSvgDim} fill="#ffffff" />
                  {passport.qrMatrix.rows.map((row, rIdx) =>
                    row.split("").map((bit, cIdx) =>
                      bit === "1" ? (
                        <rect
                          key={`${rIdx}-${cIdx}`}
                          x={qrMargin + cIdx * qrCellSize}
                          y={qrMargin + rIdx * qrCellSize}
                          width={qrCellSize}
                          height={qrCellSize}
                          fill="#1e293b"
                        />
                      ) : null
                    )
                  )}
                </svg>
              </div>

              <div style={{ flex: 1, minWidth: 210, display: "flex", flexDirection: "column", gap: 8 }}>
                <div>
                  <div className="kpi-label">PASSPORT URN IDENTIFIER</div>
                  <div className="mono" style={{ fontSize: 12, fontWeight: 700, wordBreak: "break-all" }}>
                    {passport.id}
                  </div>
                </div>
                <div>
                  <div className="kpi-label">QR PAYLOAD URI</div>
                  <div className="mono" style={{ fontSize: 11, color: "#475569", wordBreak: "break-all" }}>
                    {passport.qrMatrix.payload}
                  </div>
                </div>
                <div>
                  <div className="kpi-label">ISSUER DID / METHODOLOGY</div>
                  <div className="mono" style={{ fontSize: 11, color: "#065f46", fontWeight: 600 }}>
                    {passport.issuer} // {passport.calculation.dataReportingMode.toUpperCase()}
                  </div>
                </div>
              </div>
            </div>

            <div className="merkle-grid">
              {passport.merkleProvenance.leaves.map((leaf) => (
                <div key={leaf.stage} className="merkle-card">
                  <span className="merkle-stage">{leaf.stage}</span>
                  <span className="merkle-payload">{leaf.canonicalPayload}</span>
                  <span className="merkle-hash">{leaf.sha256}</span>
                </div>
              ))}
            </div>

            <div className="merkle-root-box">
              <span className="kpi-label" style={{ color: "#065f46" }}>
                MERKLE ROOT (SHA-256(BRANCH_LEFT : BRANCH_RIGHT))
              </span>
              <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, wordBreak: "break-all" }}>
                {passport.merkleProvenance.merkleRoot}
              </span>
            </div>
          </div>
        </div>

        {/* Right: JSON-LD & CBAM XML Live Viewer */}
        <div className="ledger-sheet">
          <div className="sheet-header">
            <div className="sheet-title-group">
              <span className="sheet-kicker">MACHINE-READABLE REGULATORY ARTIFACTS</span>
              <h3 className="sheet-title">
                {payloadView === "jsonld"
                  ? "W3C Verifiable Credential (JSON-LD)"
                  : "EU CBAM Quarterly Declaration (XML)"}
              </h3>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div className="segmented-control">
                <button
                  type="button"
                  className={`seg-btn ${payloadView === "jsonld" ? "active-emerald" : ""}`}
                  onClick={() => setPayloadView("jsonld")}
                >
                  JSON-LD
                </button>
                <button
                  type="button"
                  className={`seg-btn ${payloadView === "xml" ? "active-emerald" : ""}`}
                  onClick={() => setPayloadView("xml")}
                >
                  CBAM XML
                </button>
              </div>
              <button type="button" className="action-btn small" onClick={handleCopyActive}>
                {copiedBanner ?? "COPY"}
              </button>
            </div>
          </div>

          <div className="sheet-body">
            <pre className="code-ledger">
              {payloadView === "jsonld" ? jsonLdString : passport.cbamQuarterlyXmlPreview}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
