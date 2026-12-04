# ADR-003: PCAF Data-Quality Tiering (Score 1–5), Secondary Recycled Scrap Arbitrage & OWASP Hardening

- **Status:** Accepted
- **Date:** 2026-12-04
- **Authors:** Truong Van Tinh (Principal Systems Architect)
- **Deciders:** CarbonTrace ESG Architecture Board
- **Extends:** [ADR-001](ADR-001-EU-CBAM-2026-And-DPP-Provenance.md), [ADR-002](ADR-002-MultiOrigin-CBAM-Arbitrage-And-Domestic-ETS.md)

## Context

In real-world European industrial procurement, an Authorized CBAM Declarant rarely receives uniform MRV verification quality across its entire Bill of Materials (BOM). Instead, multi-tier supplier portfolios span all five data-quality tiers of the **Partnership for Carbon Accounting Financials (PCAF)** Global GHG Accounting Standard:

- **PCAF Score 1:** Accredited third-party verified direct emissions metering (CEMS / ISO 14064-3).
- **PCAF Score 2:** Audited facility energy & fuel activity invoices pending accredited EU verifier counter-signature.
- **PCAF Score 3:** Physical activity proxies / regional mill averages (50/50 split between verified precursors and EU default fallback).
- **PCAF Score 4:** Unverified economic spend-based sector proxies -> rejected by the EU CBAM Registry, triggering **100% EU default benchmark fallback** with **IR (EU) 2026/1740 punitive markups (`+10%` 2026 / `+20%` 2027 / `+30%` 2028+)**.
- **PCAF Score 5:** Missing supplier telemetry -> worst-decile conservative default proxy (`1.08x` default base) escalated by the full IR (EU) 2026/1740 punitive markup.

Simultaneously, industrial importers face a critical **Regulatory Interaction Between MRV Verification & Secondary Recycled Scrap Content**:
- Secondary EAF steel scrap slashes precursor embedded emissions by **`-74%`** (up to `90%` technical scrap ceiling), and secondary recycled aluminium slashes primary electrolysis emissions by **`-92%`** (up to `85%` technical ceiling).
- However, under EU CBAM Definitive Period rules, **unverified PCAF Tier 4–5 suppliers cannot substantiate recycled scrap claims**—EU customs overrides unverified scrap claims with the primary default benchmark plus punitive escalation. Only upgrading suppliers to **PCAF Score 1 accredited metering** unlocks both the `1.00x` verified multiplier AND the full `-74%` / `-92%` recycled scrap abatement credit.

Finally, enterprise sustainability consoles deployed to public web origins require strict client-side defense-in-depth (**OWASP Content-Security-Policy** without `unsafe-eval`) and fast First Contentful Paint via **route/panel-level `React.lazy` code-splitting** so heavy Three.js WebGL bundles (`~490 kB`) never block synchronous shell hydration.

## Decision

We upgrade CarbonTrace ESG to **v3.0** with three tightly integrated architectural pillars:

### 1. Dual-Runtime PCAF & Secondary Scrap Engine (`SupplyQualityEngine`)

Implemented identically in **.NET 10** (`services/cbam-ledger-dotnet/src/CarbonTrace.Core/Engines/SupplyQualityEngine.cs`, exposed at `POST /api/v1/cbam/supply-quality`) and **TypeScript** (`web/carbon-trace-console/src/engines/cbamEngine.ts`):

```text
ScrapFactor(s)            = 1 - (s / 100) * ScrapReductionFactor   (0.74 steel | 0.92 aluminium)
ActualScrapIntensity      = PrimaryDirectActual * ScrapFactor(s)

EffectiveIntensity(PCAF-1) = ActualScrapIntensity * 1.00
EffectiveIntensity(PCAF-2) = ActualScrapIntensity * 1.02
EffectiveIntensity(PCAF-3) = 0.50 * ActualScrapIntensity + 0.50 * PrimaryDefault * Markup(year)
EffectiveIntensity(PCAF-4) = PrimaryDefault * Markup(year)
EffectiveIntensity(PCAF-5) = PrimaryDefault * 1.08 * Markup(year)
```

A 4-stage decarbonization waterfall decomposes total CBAM liability from **Unverified Virgin Default (PCAF-4, 0% Scrap)** -> **Current BOM Mix** -> **100% PCAF-1 Accredited Meters** -> **PCAF-1 Meters + 65% Recycled Scrap**, proving exact EUR savings from audit verification versus circular scrap procurement.

### 2. Third Cross-Runtime SHA-256 Audit Digest Vector

Both `.NET 10` and `TypeScript` serialize the canonical BOM quality vector (`PCAF_SCRAP|...`) into a 64-character SHA-256 `qualityAuditDigest`. For the canonical mixed steel BOM (`10,000 t`, `2026`, `EU ETS €75.36`, `15%` scrap, PCAF mix `15/20/25/25/15`), both CI suites pin byte-for-byte equality to:

```text
fe4829f42af16d8bf933c1049accd164af3f4982fccb91b2c6e20ac86afca146
```

### 3. Code-Splitting & Strict OWASP CSP Hardening

- **React.lazy + Suspense:** All six heavy visual/workbench modules (`SupplyChainGlobe3D`, `ScopeSankeySvg`, `PhaseOutChartSvg`, `DppStudioPanel`, `SupplierBenchmarkPanel`, `SupplyQualityPanel`) are lazily loaded with Nordic paper skeleton fallbacks, reducing the synchronous entry chunk from `119.98 kB` to `88.88 kB` (`26.44 kB` gzip) and deferring the `490 kB` Three.js WebGL chunk asynchronously.
- **Strict OWASP CSP Meta Header (`index.html`):** Enforces `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'` with **zero `unsafe-eval`** and **zero inline scripts**, verified automatically by Vitest security guards and live headless Chromium Playwright telemetry (`0` CSP/console errors).

## Consequences

### Positive

- **Boardroom-Ready Verification Business Case:** Importers can demonstrate in one click (`VERIFY TIER-1 METERS & BOOST 65% RECYCLED SCRAP`) how accredited MRV verification paired with circular scrap quotas drives 2026 steel/aluminium CBAM liability to **EUR 0.00** and export a SHA-256-sealed JSON Verification Dossier.
- **139 Verified Deterministic CI Tests:** Backend `.NET 10` xUnit (`83` tests, `/warnaserror`) + Frontend Vitest (`56` tests) guard all statutory CBAM formulas, 3 independent cross-runtime SHA-256 parity vectors, Strict CSP policy, `React.lazy` splitting, and zero-SAST/zero-emoji invariants.
