# ADR-001: EU CBAM 2026 Definitive Period Carbon Ledger & W3C Digital Product Passport Provenance

- **Status:** Accepted
- **Date:** 2026-12-04
- **Authors:** Truong Van Tinh (Principal Systems Architect)
- **Deciders:** CarbonTrace ESG Architecture Board

## Context

On January 1, 2026, the European Union Carbon Border Adjustment Mechanism (CBAM) transitioned from its transitional reporting phase into the **Definitive Period** under Regulation (EU) 2023/956 and Implementing Regulation (EU) 2026/1740. Authorized CBAM Declarants importing covered CN-code goods—specifically Iron & Steel (`CN 7208`), Unwrought Aluminium (`CN 7601`), Grey Cement Clinker (`CN 2523`), and Ammonia Fertilizers (`CN 2814`)—must purchase and surrender CBAM certificates priced against quarterly/weekly EU ETS allowances.

Two operational hazards create severe financial exposure for industrial importers and exporters:

1. **Punitive Default Value Mark-Ups (IR (EU) 2026/1740):** When declarants cannot supply accredited third-party verified actual installation emissions, the EU imposes conservative default benchmarks escalated by `+10%` in 2026, `+20%` in 2027, and `+30%` from 2028 onward.
2. **Non-Linear Free Allocation Phase-Out (2026–2034):** While the CBAM factor begins at `2.5%` in 2026 (`97.5%` EU ETS free allocation retention), it accelerates steeply to `48.5%` in 2030 and `100.0%` in 2034, creating a multi-million EUR financial cliff for carbon-intensive BF-BOF steel and coal-smelted aluminium routes.
3. **Auditability & Tamper Evidence:** EU customs authorities and accredited verifiers require immutable provenance linking raw ore origin, installation MRV telemetry, maritime CII transit emissions, and CBAM certificate liability into a machine-verifiable **Digital Product Passport (DPP)**.

## Decision

We adopt a **Dual-Runtime Deterministic Ledger Architecture** pairing a compiled **.NET 10 Minimal API service** (`services/cbam-ledger-dotnet`) with a mathematically and cryptographically identical **TypeScript Browser Twin** (`web/carbon-trace-console/src/engines`).

### 1. Statutory CBAM Liability Formula

Both runtimes execute the exact same statutory liability kernel:

```text
CertificatesOwed = max(0,
  (DirectEmissions + ApplicableIndirectEmissions) * DefaultMarkupFactor
  - FreeAllocationAdjustment
  - CarbonPricePaidAbroadCredit
)
```

- **Annex II Indirect Emissions Scope:** Cement (`CN 2523`) and Ammonia Fertilizers (`CN 2814`) include Scope 2 electricity emissions in `ApplicableIndirectEmissions` by default, while Iron & Steel (`CN 7208`) and Aluminium (`CN 7601`) account for direct process emissions for CBAM certificate surrender while still reporting full Scope 1-2-3 cradle-to-border intensity in the Sankey ledger and DPP.
- **Renewable PPA Market-Based Accounting:** Eligible zero-emission Power Purchase Agreements (`0%–100%`) linearly abate installation grid emission intensity (`gCO2/kWh`) for Scope 2 calculations.
- **Foreign Carbon Price Credit (Art. 9):** Carbon pricing effectively paid in the country of origin (EUR/tCO2e) deducts certificate equivalents proportionally against chargeable net embedded emissions, capped at the active EU ETS quarterly reference price (`Q1 €75.36`, `Q2 €75.28`, `Q3 €82.32`, configurable `€50–€160`).

### 2. Maritime Scope 3 & IMO CII Cubic Speed-Power Law

Ocean transport from origin hubs to EU Rotterdam clearance models marine propulsion physics using the Admiralty cubic power law (`P_main ~ V^3`) combined with a `3.2%` constant hotel/auxiliary generator load over voyage duration (`t ~ 1/V`):

```text
VoyageFuelFactor(V) = 0.968 * (V / 20.0)^2 + 0.032 * (20.0 / V)
```

Reducing Panamax bulk carrier service speed from `20.0` knots to `14.0` knots yields a `48.0%` reduction in total voyage bunker CO2 and elevates the vessel from IMO CII Rating `D/C` to Rating `A`. Red Sea disruption rerouting around the Cape of Good Hope (`+34%` nautical mileage) is modeled explicitly.

### 3. W3C Verifiable JSON-LD Digital Product Passport & Merkle Provenance

Every calculated shipment can mint a deterministic **W3C Verifiable Credential JSON-LD** Digital Product Passport sealed via a 4-leaf binary **SHA-256 Merkle Tree**:

- `Leaf 0`: Origin & CN-code tonnage (`ORIGIN|cnCode|commodityId|origin|tonnes`)
- `Leaf 1`: Installation MRV & Renewable PPA (`MRV|year|mode|direct|scope2|ppaPct`)
- `Leaf 2`: Maritime Transit & IMO CII (`MARITIME|route|speed|seaFreight|ciiRating`)
- `Leaf 3`: CBAM Settlement Liability (`CBAM|quarter|etsPrice|certificates|taxEur`)

Both the .NET 10 engine (`System.Security.Cryptography.SHA256`) and the TypeScript twin (FIPS 180-4 SHA-256 implementation) serialize canonical fixed-precision leaf strings to produce **byte-identical SHA-256 leaf digests, Merkle roots, URN identifiers, and 25x25 QR verification matrices**.

## Consequences

### Positive

- **Zero Drift Between Backend API & Static Interactive Console:** Financial analysts and compliance officers inspecting the static GitHub Pages studio obtain bit-for-bit identical CBAM tax figures and SHA-256 DPP Merkle roots as enterprise ERP integrations hitting the .NET 10 Minimal API.
- **Regulatory Transparency:** Every markup factor (`1.00 / 1.10 / 1.20 / 1.30`), EU ETS benchmark, and free allocation retention factor (`97.5% -> 0.0%`) is surfaced transparently in telemetry tables and exported XML/JSON-LD reports.
- **Instant Decarbonization Capital Planning:** CFO teams can compare Business-As-Usual (Default vs Verified) against Green Hydrogen EAF / Hydro Smelter CapEx payback across the full 2026–2034 horizon.

### Trade-offs & Mitigations

- **Dual Maintenance Surface:** Domain formulas exist in both C# and TypeScript. We mitigate regression risk via parallel xUnit (`>= 24` tests) and Vitest (`>= 22` tests) suites in GitHub Actions CI that pin identical canonical test fixtures, including cross-runtime SHA-256 Merkle root equality vectors.
- **Quarterly vs Weekly ETS Averaging:** During 2026, CBAM prices follow quarterly EU ETS averages before transitioning to weekly averages in 2027+. The API accepts both canonical 2026 quarterly reference identifiers and arbitrary custom EUR/tCO2e spot overrides to support forward stress testing.
