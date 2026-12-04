import React, { useMemo, useState } from "react";
import { CbamCalculationResult } from "../engines/cbamEngine";
import { TRANSLATIONS, TranslationBundle } from "../i18n/translations";

interface ScopeSankeySvgProps {
  result: CbamCalculationResult;
  t?: TranslationBundle;
}

interface SankeyNode {
  id: string;
  label: string;
  sublabel: string;
  value: number;
  color: string;
  y: number;
  h: number;
}

interface SankeyRibbon {
  id: string;
  from: string;
  to: string;
  value: number;
  color: string;
  path: string;
  description: string;
}

function layoutColumn(
  items: { id: string; label: string; sublabel: string; value: number; color: string }[],
  topY: number,
  usableHeight: number,
  gap: number,
  minBar = 30
): SankeyNode[] {
  const positiveSum = items.reduce((acc, item) => acc + Math.max(item.value, 0), 0) || 1;
  const totalGaps = gap * Math.max(0, items.length - 1);
  const avail = Math.max(80, usableHeight - totalGaps);
  const effectiveMinBar = Math.min(minBar, Math.floor((avail / Math.max(1, items.length)) * 0.72));
  const remaining = Math.max(0, avail - effectiveMinBar * items.length);

  let cursorY = topY;
  return items.map((item) => {
    const share = Math.max(item.value, 0) / positiveSum;
    const h = effectiveMinBar + share * remaining;
    const node: SankeyNode = { ...item, y: cursorY, h };
    cursorY += h + gap;
    return node;
  });
}

function makeRibbonPath(
  x1: number,
  y1Top: number,
  y1Bot: number,
  x2: number,
  y2Top: number,
  y2Bot: number
): string {
  const mx = (x1 + x2) / 2;
  return [
    `M ${x1} ${y1Top}`,
    `C ${mx} ${y1Top}, ${mx} ${y2Top}, ${x2} ${y2Top}`,
    `L ${x2} ${y2Bot}`,
    `C ${mx} ${y2Bot}, ${mx} ${y1Bot}, ${x1} ${y1Bot}`,
    "Z"
  ].join(" ");
}

export const ScopeSankeySvg: React.FC<ScopeSankeySvgProps> = ({
  result,
  t = TRANSLATIONS.en
}) => {
  const [hoveredRibbon, setHoveredRibbon] = useState<string | null>(null);

  const { leftNodes, midNodes, rightNodes, ribbons } = useMemo(() => {
    const oreTotal = result.upstreamOrePerTonne * result.tonnes;
    const directTotal = result.directEmissionsTotal;
    const scope2Total = result.scope2Total;
    const seaTotal = result.seaFreightPerTonne * result.tonnes;
    const portTotal = result.portClearancePerTonne * result.tonnes;

    const topY = 34;
    const usableH = 296;

    const left = layoutColumn(
      [
        {
          id: "ore",
          label: "01 / RAW ORE MINING",
          sublabel: "Scope 3 Upstream",
          value: oreTotal,
          color: "#0d9488"
        },
        {
          id: "smelt",
          label: "02 / SMELTING & KILN",
          sublabel: "Scope 1 Direct",
          value: directTotal,
          color: "#c2410c"
        },
        {
          id: "power",
          label: "03 / GRID & PPA POWER",
          sublabel: "Scope 2 Electricity",
          value: scope2Total,
          color: "#047857"
        },
        {
          id: "sea",
          label: "04 / MARITIME FREIGHT",
          sublabel: `IMO CII ${result.imoCiiRating}`,
          value: seaTotal,
          color: "#475569"
        },
        {
          id: "port",
          label: "05 / ROTTERDAM PORT",
          sublabel: "Border Clearance",
          value: portTotal,
          color: "#64748b"
        }
      ],
      topY,
      usableH,
      10
    );

    const mid = layoutColumn(
      [
        {
          id: "s1",
          label: "SCOPE 1 DIRECT",
          sublabel: `${result.directPerTonne.toFixed(2)} tCO2e/t`,
          value: result.scope1Total,
          color: "#c2410c"
        },
        {
          id: "s2",
          label: "SCOPE 2 POWER",
          sublabel: `${result.scope2ElectricityPerTonne.toFixed(2)} tCO2e/t`,
          value: result.scope2Total,
          color: "#0d9488"
        },
        {
          id: "s3",
          label: "SCOPE 3 VALUE CHAIN",
          sublabel: `${(result.upstreamOrePerTonne + result.seaFreightPerTonne + result.portClearancePerTonne).toFixed(2)} tCO2e/t`,
          value: result.scope3Total,
          color: "#475569"
        }
      ],
      topY,
      usableH,
      16
    );

    // Regulatory split on right column
    const cbamBaseTotal = result.directEmissionsTotal + result.applicableIndirectTotal;
    const chargeableUnmarked = Math.min(cbamBaseTotal, result.certificatesOwed);
    const shieldedByFreeAllocOrCredit = Math.max(0, cbamBaseTotal - chargeableUnmarked);
    const nonCbamValueChain = Math.max(0, result.totalCradleToBorderTotal - cbamBaseTotal);

    const right = layoutColumn(
      [
        {
          id: "cbam_owed",
          label: "CBAM CERTIFICATES OWED",
          sublabel: `${result.certificatesOwed.toLocaleString("en-US", { maximumFractionDigits: 0 })} certs`,
          value: result.certificatesOwed,
          color: "#c2410c"
        },
        {
          id: "cbam_shielded",
          label: "FREE ALLOC + ABROAD CREDIT",
          sublabel: `${(result.freeAllocationRetentionFactor * 100).toFixed(1)}% retention`,
          value: shieldedByFreeAllocOrCredit,
          color: "#0d9488"
        },
        {
          id: "non_cbam",
          label: "NON-CBAM VALUE CHAIN",
          sublabel: "Scope 3 & Exempt S2",
          value: nonCbamValueChain,
          color: "#065f46"
        }
      ],
      topY,
      usableH,
      16
    );

    const byId = (arr: SankeyNode[], id: string): SankeyNode => arr.find((n) => n.id === id)!;

    const xLeftRight = 196;
    const xMidLeft = 368;
    const xMidRight = 496;
    const xRightLeft = 668;

    const rList: SankeyRibbon[] = [];

    // Left -> Mid links
    const s3Mid = byId(mid, "s3");
    const s3Total = Math.max(result.scope3Total, 0.0001);
    let s3Cursor = s3Mid.y;

    const connectLeftToMid = (
      leftId: string,
      midId: string,
      value: number,
      color: string,
      desc: string,
      useS3Stack = false
    ): void => {
      const src = byId(left, leftId);
      const dst = byId(mid, midId);
      let dstTop = dst.y;
      let dstBot = dst.y + dst.h;
      if (useS3Stack) {
        const shareH = (Math.max(value, 0) / s3Total) * dst.h;
        dstTop = s3Cursor;
        dstBot = Math.min(dst.y + dst.h, s3Cursor + Math.max(2, shareH));
        s3Cursor = dstBot;
      }
      rList.push({
        id: `${leftId}->${midId}`,
        from: leftId,
        to: midId,
        value,
        color,
        path: makeRibbonPath(xLeftRight, src.y, src.y + src.h, xMidLeft, dstTop, dstBot),
        description: desc
      });
    };

    connectLeftToMid("ore", "s3", oreTotal, "#0d9488", "Raw ore mining -> Scope 3 Upstream", true);
    connectLeftToMid("smelt", "s1", directTotal, "#c2410c", "Smelting & calcination -> Scope 1 Direct");
    connectLeftToMid("power", "s2", scope2Total, "#0d9488", "Installation electricity -> Scope 2");
    connectLeftToMid("sea", "s3", seaTotal, "#475569", "Maritime bunker fuel -> Scope 3 Freight", true);
    connectLeftToMid("port", "s3", portTotal, "#64748b", "Rotterdam border handling -> Scope 3", true);

    // Mid -> Right links
    const s1 = byId(mid, "s1");
    const s2 = byId(mid, "s2");
    const rOwed = byId(right, "cbam_owed");
    const rShield = byId(right, "cbam_shielded");
    const rNon = byId(right, "non_cbam");

    const owedShare = cbamBaseTotal > 0 ? chargeableUnmarked / cbamBaseTotal : 0;
    const s1SplitY = s1.y + s1.h * owedShare;

    rList.push({
      id: "s1->cbam_owed",
      from: "s1",
      to: "cbam_owed",
      value: result.certificatesOwed,
      color: "#c2410c",
      path: makeRibbonPath(xMidRight, s1.y, Math.max(s1.y + 3, s1SplitY), xRightLeft, rOwed.y, rOwed.y + rOwed.h),
      description: "Chargeable Scope 1+Applicable S2 -> CBAM Certificates Owed"
    });

    rList.push({
      id: "s1->cbam_shielded",
      from: "s1",
      to: "cbam_shielded",
      value: shieldedByFreeAllocOrCredit,
      color: "#0d9488",
      path: makeRibbonPath(
        xMidRight,
        Math.min(s1.y + s1.h - 2, s1SplitY),
        s1.y + s1.h,
        xRightLeft,
        rShield.y,
        rShield.y + rShield.h
      ),
      description: "Free allocation retention & foreign carbon price credit"
    });

    if (result.indirectEmissionsApplicable) {
      rList.push({
        id: "s2->cbam_owed",
        from: "s2",
        to: "cbam_owed",
        value: result.applicableIndirectTotal,
        color: "#0d9488",
        path: makeRibbonPath(
          xMidRight,
          s2.y,
          s2.y + s2.h,
          xRightLeft,
          rOwed.y + rOwed.h * 0.65,
          rOwed.y + rOwed.h
        ),
        description: "Annex II Scope 2 Indirect -> CBAM Certificates"
      });
    } else {
      rList.push({
        id: "s2->non_cbam",
        from: "s2",
        to: "non_cbam",
        value: result.scope2Total,
        color: "#065f46",
        path: makeRibbonPath(
          xMidRight,
          s2.y,
          s2.y + s2.h,
          xRightLeft,
          rNon.y,
          rNon.y + rNon.h * 0.45
        ),
        description: "Scope 2 tracked in DPP (exempt from Annex II direct-only CBAM)"
      });
    }

    rList.push({
      id: "s3->non_cbam",
      from: "s3",
      to: "non_cbam",
      value: result.scope3Total,
      color: "#475569",
      path: makeRibbonPath(
        xMidRight,
        s3Mid.y,
        s3Mid.y + s3Mid.h,
        xRightLeft,
        rNon.y + (result.indirectEmissionsApplicable ? 0 : rNon.h * 0.42),
        rNon.y + rNon.h
      ),
      description: "Scope 3 upstream ore + maritime freight + port handling"
    });

    return { leftNodes: left, midNodes: mid, rightNodes: right, ribbons: rList };
  }, [result]);

  const activeRibbonObj = ribbons.find((r) => r.id === hoveredRibbon);

  return (
    <div>
      <svg
        viewBox="0 0 880 352"
        width="100%"
        role="img"
        aria-label="Scope 1-2-3 Emissions Sankey Flow"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        {/* Column Headers */}
        <text x="12" y="18" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#64748b">
          {t.sankeyColStage}
        </text>
        <text x="368" y="18" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#64748b">
          {t.sankeyColScope}
        </text>
        <text x="668" y="18" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#64748b">
          {t.sankeyColTreatment}
        </text>

        {/* Ribbons */}
        {ribbons.map((ribbon) => {
          const isHovered = hoveredRibbon === ribbon.id;
          return (
            <path
              key={ribbon.id}
              d={ribbon.path}
              fill={ribbon.color}
              fillOpacity={hoveredRibbon ? (isHovered ? 0.52 : 0.1) : 0.24}
              stroke={ribbon.color}
              strokeOpacity={isHovered ? 0.9 : 0.35}
              strokeWidth={isHovered ? 1.5 : 0.8}
              style={{ cursor: "pointer", transition: "fill-opacity 0.15s ease" }}
              onMouseEnter={() => setHoveredRibbon(ribbon.id)}
              onMouseLeave={() => setHoveredRibbon(null)}
            />
          );
        })}

        {/* Left Nodes */}
        {leftNodes.map((n) => (
          <g key={n.id}>
            <rect x="12" y={n.y} width="184" height={n.h} fill="#ffffff" stroke="#cbd5c8" />
            <rect x="12" y={n.y} width="5" height={n.h} fill={n.color} />
            <text x="24" y={n.y + Math.min(14, n.h / 2 + 4)} fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="700" fill="#1e293b">
              {n.label}
            </text>
            {n.h >= 24 && (
              <text x="24" y={n.y + 26} fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#64748b">
                {n.value.toLocaleString("en-US", { maximumFractionDigits: 0 })} t | {n.sublabel}
              </text>
            )}
          </g>
        ))}

        {/* Middle Nodes */}
        {midNodes.map((n) => (
          <g key={n.id}>
            <rect x="368" y={n.y} width="128" height={n.h} fill="#f8faf7" stroke="#9fb09c" />
            <rect x="368" y={n.y} width="5" height={n.h} fill={n.color} />
            <text x="380" y={n.y + Math.min(16, n.h / 2 + 3)} fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#1e293b">
              {n.label}
            </text>
            {n.h >= 28 && (
              <text x="380" y={n.y + 30} fontFamily="JetBrains Mono, monospace" fontSize="9.5" fill="#475569">
                {n.value.toLocaleString("en-US", { maximumFractionDigits: 0 })} t
              </text>
            )}
          </g>
        ))}

        {/* Right Nodes */}
        {rightNodes.map((n) => (
          <g key={n.id}>
            <rect x="668" y={n.y} width="200" height={n.h} fill="#ffffff" stroke="#cbd5c8" />
            <rect x="668" y={n.y} width="6" height={n.h} fill={n.color} />
            <text x="682" y={n.y + Math.min(16, n.h / 2 + 3)} fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="700" fill="#1e293b">
              {n.label}
            </text>
            {n.h >= 28 && (
              <text x="682" y={n.y + 30} fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#475569">
                {n.value.toLocaleString("en-US", { maximumFractionDigits: 0 })} tCO2e | {n.sublabel}
              </text>
            )}
          </g>
        ))}
      </svg>

      <div className="formula-strip" style={{ marginTop: 10 }}>
        <span>
          {activeRibbonObj
            ? `${t.sankeyFlowInspector} ${activeRibbonObj.description} (${activeRibbonObj.value.toLocaleString("en-US", { maximumFractionDigits: 1 })} tCO2e)`
            : t.sankeyHoverHint}
        </span>
        <span style={{ color: "#065f46", fontWeight: 700 }}>
          {t.sankeyTotalCradle}{" "}
          {result.totalCradleToBorderTotal.toLocaleString("en-US", { maximumFractionDigits: 0 })} tCO2e
        </span>
      </div>
    </div>
  );
};
