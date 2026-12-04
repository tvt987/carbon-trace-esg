import React, { useState } from "react";
import { PhaseOutForecastResult } from "../engines/cbamEngine";

interface PhaseOutChartSvgProps {
  forecast: PhaseOutForecastResult;
  selectedYear: number;
  onSelectYear: (year: number) => void;
}

function fmtEurMillions(eur: number): string {
  if (eur >= 1_000_000) {
    return `EUR ${(eur / 1_000_000).toFixed(2)}M`;
  }
  return `EUR ${(eur / 1_000).toFixed(0)}k`;
}

export const PhaseOutChartSvg: React.FC<PhaseOutChartSvgProps> = ({
  forecast,
  selectedYear,
  onSelectYear
}) => {
  const [hoverYear, setHoverYear] = useState<number | null>(null);

  const width = 880;
  const height = 340;
  const padLeft = 78;
  const padRight = 32;
  const padTop = 34;
  const padBottom = 56;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxTax = Math.max(
    1,
    ...forecast.years.map((y) => Math.max(y.bauDefaultTaxEur, y.bauVerifiedTaxEur, y.greenRouteTaxEur))
  );
  const niceMax = Math.ceil((maxTax * 1.12) / 1_000_000) * 1_000_000 || maxTax * 1.15;

  const xForIdx = (idx: number): number =>
    padLeft + (idx / Math.max(1, forecast.years.length - 1)) * plotW;
  const yForVal = (val: number): number => padTop + plotH - (val / niceMax) * plotH;

  const buildPolyline = (accessor: (y: PhaseOutForecastResult["years"][number]) => number): string =>
    forecast.years.map((row, idx) => `${xForIdx(idx).toFixed(1)},${yForVal(accessor(row)).toFixed(1)}`).join(" ");

  const greenAreaPath = [
    `M ${xForIdx(0).toFixed(1)} ${(padTop + plotH).toFixed(1)}`,
    ...forecast.years.map(
      (row, idx) => `L ${xForIdx(idx).toFixed(1)} ${yForVal(row.greenRouteTaxEur).toFixed(1)}`
    ),
    `L ${xForIdx(forecast.years.length - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)}`,
    "Z"
  ].join(" ");

  const activeYear = hoverYear ?? selectedYear;
  const activeRow = forecast.years.find((y) => y.year === activeYear) ?? forecast.years[0];
  const paybackIdx = forecast.paybackYearVsVerified
    ? forecast.years.findIndex((y) => y.year === forecast.paybackYearVsVerified)
    : -1;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * niceMax);

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        role="img"
        aria-label="2026-2034 EU CBAM Free-Allocation Phase-Out Financial Exposure Chart"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        {/* Horizontal gridlines */}
        {yTicks.map((tick, idx) => {
          const y = yForVal(tick);
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#cbd5c8"
                strokeDasharray={idx === 0 ? undefined : "3 3"}
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fontFamily="JetBrains Mono, monospace"
                fontSize="10"
                fill="#64748b"
              >
                {fmtEurMillions(tick)}
              </text>
            </g>
          );
        })}

        {/* Green Route Area Fill */}
        <path d={greenAreaPath} fill="#065f46" fillOpacity="0.1" />

        {/* CapEx Payback Vertical Milestone */}
        {paybackIdx >= 0 && (
          <g>
            <line
              x1={xForIdx(paybackIdx)}
              y1={padTop}
              x2={xForIdx(paybackIdx)}
              y2={padTop + plotH}
              stroke="#0d9488"
              strokeWidth="1.5"
              strokeDasharray="5 3"
            />
            <rect
              x={xForIdx(paybackIdx) - 58}
              y={padTop - 22}
              width="116"
              height="18"
              fill="#f0fdfa"
              stroke="#0d9488"
            />
            <text
              x={xForIdx(paybackIdx)}
              y={padTop - 10}
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9.5"
              fontWeight="700"
              fill="#0d9488"
            >
              CAPEX PAYBACK {forecast.paybackYearVsVerified}
            </text>
          </g>
        )}

        {/* 3 Trajectory Polylines */}
        <polyline
          fill="none"
          stroke="#c2410c"
          strokeWidth="2.4"
          strokeDasharray="6 4"
          points={buildPolyline((r) => r.bauDefaultTaxEur)}
        />
        <polyline
          fill="none"
          stroke="#1e293b"
          strokeWidth="2.6"
          points={buildPolyline((r) => r.bauVerifiedTaxEur)}
        />
        <polyline
          fill="none"
          stroke="#065f46"
          strokeWidth="2.8"
          points={buildPolyline((r) => r.greenRouteTaxEur)}
        />

        {/* Interactive Year Columns & Nodes */}
        {forecast.years.map((row, idx) => {
          const x = xForIdx(idx);
          const isFocused = row.year === activeYear;
          return (
            <g
              key={row.year}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setHoverYear(row.year)}
              onMouseLeave={() => setHoverYear(null)}
              onClick={() => onSelectYear(row.year)}
            >
              <rect
                x={x - 32}
                y={padTop}
                width="64"
                height={plotH}
                fill={isFocused ? "#065f46" : "transparent"}
                fillOpacity={isFocused ? 0.05 : 0}
              />
              <circle
                cx={x}
                cy={yForVal(row.bauDefaultTaxEur)}
                r={isFocused ? 5.5 : 3.8}
                fill="#c2410c"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle
                cx={x}
                cy={yForVal(row.bauVerifiedTaxEur)}
                r={isFocused ? 5.5 : 3.8}
                fill="#1e293b"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle
                cx={x}
                cy={yForVal(row.greenRouteTaxEur)}
                r={isFocused ? 5.5 : 3.8}
                fill="#065f46"
                stroke="#ffffff"
                strokeWidth="1.5"
              />

              {/* X-Axis Year + Statutory CBAM Factor */}
              <text
                x={x}
                y={padTop + plotH + 18}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="11"
                fontWeight={isFocused ? "700" : "600"}
                fill={isFocused ? "#065f46" : "#1e293b"}
              >
                {row.year}
              </text>
              <text
                x={x}
                y={padTop + plotH + 34}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.5"
                fill="#64748b"
              >
                {(row.cbamFactor * 100).toFixed(1)}%
              </text>
            </g>
          );
        })}

        {/* Axis Footnote */}
        <text
          x={padLeft}
          y={height - 6}
          fontFamily="JetBrains Mono, monospace"
          fontSize="9.5"
          fill="#64748b"
        >
          BOTTOM ROW: STATUTORY EU CBAM FACTOR (REGULATION (EU) 2023/956 ART. 31)
        </text>
      </svg>

      {/* Legend & Focused Year Inspector */}
      <div className="formula-strip" style={{ marginTop: 10 }}>
        <span>
          YEAR {activeRow.year} | CBAM FACTOR {(activeRow.cbamFactor * 100).toFixed(1)}% | ETS EUR{" "}
          {activeRow.projectedEuEtsPriceEur.toFixed(2)}/t | DEFAULT MARKUP +
          {((activeRow.defaultMarkupFactor - 1) * 100).toFixed(0)}%
        </span>
        <span style={{ color: "#c2410c" }}>
          BAU DEFAULT: {fmtEurMillions(activeRow.bauDefaultTaxEur)}
        </span>
        <span style={{ color: "#1e293b" }}>
          BAU VERIFIED: {fmtEurMillions(activeRow.bauVerifiedTaxEur)}
        </span>
        <span style={{ color: "#065f46", fontWeight: 700 }}>
          GREEN ROUTE: {fmtEurMillions(activeRow.greenRouteTaxEur)}
        </span>
      </div>
    </div>
  );
};
