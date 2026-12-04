# ADR-002: Multi-Origin EU CBAM Arbitrage & Vietnam Pilot Domestic ETS Article 9 Offset

- **Status:** Accepted
- **Date:** 2026-12-04
- **Authors:** Truong Van Tinh (Principal Systems Architect)
- **Deciders:** CarbonTrace ESG Architecture Board
- **Supersedes / Extends:** [ADR-001](ADR-001-EU-CBAM-2026-And-DPP-Provenance.md)

## Context

As the European Union Carbon Border Adjustment Mechanism (CBAM) enters its **2026 Definitive Period** under Regulation (EU) 2023/956, European importers of Iron & Steel (`CN 7208`) and Unwrought Aluminium (`CN 7601`) no longer optimize procurement on FOB Ex-Works price plus maritime freight alone. Total landed cost at Rotterdam (`CIF + Carbon`) now depends on a five-variable arbitrage surface:

1. **Origin Production Process Intensity:** Coal BF-BOF mills (India `2.38 tCO2e/t`, China `2.18 tCO2e/t`, Vietnam blended `1.92 tCO2e/t`) versus Scrap Electric Arc Furnace (Turkey `0.62 tCO2e/t`) and 100% Hydro DRI-EAF inside the EEA (Norway `0.31 tCO2e/t`).
2. **Article 9 Foreign Carbon Price Paid Abroad Deduction:** Under Regulation (EU) 2023/956 Article 9, importers may deduct carbon prices effectively paid in the country of origin (without export rebate) from the EU CBAM certificates owed, capped strictly at gross EU CBAM liability (`Art9Credit <= GrossCBAM`).
3. **Vietnam Pilot Domestic Carbon Market (Decree 06/2022/ND-CP & 2025–2028 ETS Roadmap):** Without a domestic Emissions Trading System (ETS), 100% of a Vietnamese exporter's CBAM liability (`EUR 471,150.72` per 10,000t HRC steel shipment in 2026; scaling past `EUR 931k` in 2030 and `EUR 1.44M` in 2034) flows as border tax revenue to the EU Treasury. Introducing a domestic Vietnam Pilot ETS (`EUR 8 -> EUR 45 / tCO2e`) allows Vietnam to **retain that carbon pricing revenue domestically** to finance local green steel / renewable PPA upgrades while leaving total Rotterdam landed cost completely unchanged as long as `P_VN_ETS <= P_EU_ETS`.
4. **EEA Annex III Exemption Parity:** Origin jurisdictions participating in the EU ETS via the EEA Agreement (Norway) bear EU ETS carbon costs domestically and incur **EUR 0.00** net EU CBAM border tariffs across the entire 2026–2034 schedule.
5. **Corridor-Selective Maritime Disruption:** Red Sea / Cape of Good Hope rerouting (`+34%` nautical mileage, `+28%` ocean freight cost surcharge) impacts Suez-transiting Asian origins (Vietnam, India, China) while leaving Mediterranean (Turkey) and North Sea (Norway) supply corridors unaffected.

## Decision

We extend CarbonTrace ESG to **v2.0** by introducing a deterministic **Multi-Origin Supplier Benchmark & Vietnam ETS Offset Engine** in both runtimes:

- **.NET 10 Core & Minimal API:** `SupplierBenchmarkEngine` (`services/cbam-ledger-dotnet/src/CarbonTrace.Core/Engines/SupplierBenchmarkEngine.cs`) exposed via `GET /api/v1/cbam/origins` and `POST /api/v1/cbam/supplier-benchmark`.
- **TypeScript Browser Twin:** `benchmarkSuppliers`, `buildCustomsBrokerCsv`, and `buildCustomsBrokerJson` (`web/carbon-trace-console/src/engines/cbamEngine.ts`) rendered in **Tab 04 (`04 // 5-ORIGIN & VN-ETS OFFSET`)** with an interactive SVG 5-Origin Landed Carbon Tariff Comparison Bar Chart and 1-click Customs Broker CSV (UTF-8 BOM, RFC 4180) and JSON exports.

### Mathematical Specification & Statutory Art. 9 Cap

For each origin $i \in \{\text{Vietnam}, \text{India BF-BOF}, \text{Turkey EAF}, \text{China Coal}, \text{Norway Hydro}\}$ shipping net mass $M$ (default $10{,}000\text{ t}$) in reporting year $y \in [2026, 2034]$:

```text
GrossChargeable_i    = max(0, Direct_i * MarkupFactor(y, mode) * M - Benchmark * FreeAllocRetention(y) * M)
GrossCBAM_EUR_i      = GrossChargeable_i * P_EU_ETS

P_Domestic_i         = P_VN_ETS          if origin == Vietnam
                     = P_EU_ETS          if origin.IsEeaLinkedEts (Norway)
                     = P_BaselineETS_i   otherwise (India €4, Turkey €12, China €13.50)

DomesticPaid_EUR_i   = GrossChargeable_i * P_Domestic_i
Art9Credit_EUR_i     = min(GrossCBAM_EUR_i, DomesticPaid_EUR_i)   // Statutory cap <= GrossCBAM
NetEuCbam_EUR_i      = max(0, GrossCBAM_EUR_i - Art9Credit_EUR_i)
LandedRotterdam_i    = (FOB_i + EffectiveSeaFreight_i) * M + DomesticPaid_EUR_i + NetEuCbam_EUR_i
```

### Key Economic Property (Fiscal Sovereignty Invariance)

For any $0 \le P_{\text{VN\_ETS}} \le P_{\text{EU\_ETS}}$:

$$\text{DomesticPaid}_{\text{VN}} + \text{NetEuCbam}_{\text{VN}} = \text{GrossCBAM}_{\text{VN}} \quad (\text{constant})$$

Thus raising Vietnam's domestic carbon price from `EUR 0` -> `EUR 8` (2026 pilot floor) -> `EUR 45 / tCO2e` (mature VN-ETS) transfers up to **`EUR 281,340`** (`59.7%` of gross 2026 CBAM) per 10,000t steel shipment from EU border tariffs into Vietnam's domestic climate budget with **EUR 0.00/t landed-cost competitiveness loss** at Rotterdam. Once $P_{\text{VN\_ETS}} > P_{\text{EU\_ETS}}$, the Art. 9 credit saturates at `GrossCBAM` (`isCreditCappedAtGrossCbam = true`, `NetEuCbam = 0`).

### Cross-Runtime SHA-256 Audit Digest Parity

Both runtimes compute a deterministic 64-character SHA-256 `benchmarkAuditDigest` over the canonical parameter header and all 5 origin settlement vectors. For the canonical baseline (`steel`, `10,000 t`, `2026`, `actual`, `EU ETS €75.36`, `VN-ETS €18.00`, `suez`, `18.0 kn`), both `.NET 10` and `TypeScript` CI test suites assert exact equality to:

```text
c16ecd3c8109861930e27cf5cf342d4b3e00f38be176aedce6c0a4d160aa5ec7
```

## Consequences

### Positive

- **Actionable Policy & Procurement Decision Support:** CFOs, Vietnamese steel/aluminium mills, and EU customs brokers can quantify exact EUR revenue kept domestically under Vietnam's ETS rollout and export audit-ready CSV/JSON customs broker packs in one click.
- **Bilingual Accessibility (EN / VI):** Full English and Vietnamese regulatory terminology across all 4 workbenches enables immediate executive presentation to both European importers and Vietnamese ministries/exporters.
- **Zero Drift & Expanded Verification:** Automated CI now verifies `100` deterministic tests (`59` .NET 10 xUnit + `41` TypeScript Vitest) pinning both the DPP Merkle root (`3cfd4575...`) and the 5-Origin Benchmark Audit Digest (`c16ecd3c...`).

### Trade-offs & Future Work

- **Static Baseline Foreign ETS Assumptions:** Non-Vietnam baseline foreign ETS prices (India CCTS `€4`, Turkey `€12`, China `€13.50`) are modeled as catalog constants in v2.0; a future v3.0 release can expose per-origin live carbon-market feeds via `/api/v1/cbam/supplier-benchmark` overrides.
