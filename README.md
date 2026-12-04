# CarbonTrace ESG v2.0 — EU CBAM 2026 Definitive Carbon Ledger, Scope 1-2-3 Twin, DPP Studio & Vietnam ETS Arbitrage

[![CI and Deploy](https://github.com/tvt987/carbon-trace-esg/actions/workflows/ci-and-deploy.yml/badge.svg)](https://github.com/tvt987/carbon-trace-esg/actions/workflows/ci-and-deploy.yml)
[![Live Studio](https://img.shields.io/badge/Live_Demo-GitHub_Pages-065F46)](https://tvt987.github.io/carbon-trace-esg/)
[![.NET 10](https://img.shields.io/badge/.NET-10.0-1E293B)](services/cbam-ledger-dotnet/CarbonTrace.sln)
[![OpenAPI 3.1](https://img.shields.io/badge/OpenAPI-3.1.0_v2.0.0-0D9488)](openapi/openapi.yaml)
[![Verified Tests](https://img.shields.io/badge/CI_Tests-100_Passed_(59_xUnit_%2B_41_Vitest)-065F46)](.github/workflows/ci-and-deploy.yml)

**Live Interactive Console (EN / VI Bilingual):** https://tvt987.github.io/carbon-trace-esg/

CarbonTrace ESG is a deterministic full-stack regulatory engineering platform modeling the **European Union Carbon Border Adjustment Mechanism (CBAM) 2026 Definitive Period** (Regulation (EU) 2023/956 & Implementing Regulation (EU) 2026/1740), Scope 1-2-3 cradle-to-border maritime logistics under the **IMO CII cubic speed-power law**, **Multi-Origin 5-Country Landed-Cost Arbitrage with Vietnam Pilot Domestic ETS (Article 9) Carbon Credit Offsets**, and **W3C Verifiable JSON-LD Digital Product Passports (DPP)** sealed with SHA-256 Merkle provenance digests.

## Architecture & Cross-Runtime Deterministic Parity

The monorepo pairs a compiled **.NET 10 Minimal API** ledger (`services/cbam-ledger-dotnet`) with an exact **TypeScript browser twin** (`web/carbon-trace-console/src/engines/cbamEngine.ts` + pure FIPS 180-4 SHA-256). Both runtimes execute identical statutory CBAM formulas and canonical serialization, verified in CI by **100 automated tests** (`59` .NET 10 xUnit + `41` Vitest) pinning two independent cross-runtime SHA-256 vectors:

- **DPP 4-Leaf Merkle Root Parity:** `3cfd4575a480af263965324ee5552ab46f3b9fc82b26489a539696b3ac4d256c`
- **5-Origin Supplier Benchmark Audit Digest Parity:** `c16ecd3c8109861930e27cf5cf342d4b3e00f38be176aedce6c0a4d160aa5ec7`

### Four Interactive Workbenches (Bilingual EN / VI)

1. **`01 // 3D GLOBE & CBAM LEDGER`**
   - **Covered CN-Code Commodities:** Iron & Steel (`CN 7208`, BF-BOF Coal Blast Furnace vs Green Hydrogen DRI-EAF), Unwrought Aluminium (`CN 7601`, Coal vs Hydro Electrolysis), Grey Cement Clinker (`CN 2523`), and Anhydrous Ammonia Fertilizer (`CN 2814`).
   - **2026 EU ETS Reference Carbon Prices:** `Q1 EUR 75.36`, `Q2 EUR 75.28`, `Q3 EUR 82.32`, plus stress-test spot range `EUR 50 – EUR 160 / tCO2e`.
   - **IR (EU) 2026/1740 Punitive Default Mark-Ups:** Verified installation actuals (`1.00x`) vs EU default values penalty (`+10%` in 2026, `+20%` in 2027, `+30%` in 2028+).
   - **IMO CII Slow-Steaming Physics (`VoyageFuelFactor = 0.968*(V/20)^2 + 0.032*(20/V)`):** Slow-steaming `20 kn -> 14 kn` cuts voyage bunker CO2 by `48.0%` (`IMO CII D -> A`), with Suez Canal vs Cape of Good Hope (`+34%` mileage) rerouting.
   - **Interactive Three.js 3D Globe:** Geodesic trade corridors, animated cargo vessels, pulsing carbon intensity rings, and 4 camera presets (`CORRIDOR`, `VIETNAM`, `EU BORDER`, `POLAR`), paired with a declarative SVG Scope 1-2-3 Sankey diagram.

2. **`02 // 2026-2034 PHASE-OUT ROI`**
   - Models the statutory non-linear CBAM free-allocation phase-out (`2.5%` in 2026 -> `48.5%` in 2030 -> `100%` in 2034), projecting 9-year BAU Default vs BAU Verified vs Green Route liability, CapEx payback year, and 9-year decarbonization ROI.

3. **`03 // DIGITAL PRODUCT PASSPORT (JSON-LD & XML)`**
   - Mints W3C Verifiable Credential JSON-LD passports sealed with a 4-leaf binary SHA-256 Merkle tree (`ORIGIN`, `MRV`, `MARITIME`, `CBAM`), deterministic `25x25` QR verification matrix, and 1-click `.jsonld` and **EU CBAM Quarterly XML (`urn:eu:ec:taxud:cbam:2026:v1`)** exports.

4. **`04 // 5-ORIGIN & VN-ETS OFFSET` (New in v2.0)**
   - **5-Origin Rotterdam Arbitrage Matrix:** Compares identical 10,000t Steel (`CN 7208`) or Aluminium (`CN 7601`) shipments from **Vietnam**, **India BF-BOF**, **Turkey EAF**, **China Coal**, and **Norway Hydro (EEA EU-ETS)**.
   - **Vietnam Pilot Domestic ETS (`EUR 8 -> EUR 45 / tCO2e`) Art. 9 Deduction:** Quantifies 1-for-1 transfer of carbon pricing revenue from EU CBAM border tariffs into Vietnam's domestic climate fund without increasing Rotterdam landed cost, enforcing the statutory cap (`Art9Credit <= GrossCBAM`).
   - **Interactive SVG 5-Origin Bar Chart & 1-Click Customs Broker Exports:** Toggle between Carbon Tariff Split and Full Landed Rotterdam Cost, and export audit-ready **UTF-8 BOM Customs Broker CSV** or structured **Customs Broker JSON** declarations stamped with the cross-runtime SHA-256 audit digest.

## Monorepo Layout

```text
carbon-trace-esg/
├── services/cbam-ledger-dotnet/     # .NET 10 solution (CarbonTrace.sln), Core, Minimal API, 59 xUnit tests, Dockerfile
├── web/carbon-trace-console/        # React 18 + TypeScript + Vite + Three.js + EN/VI i18n + 41 Vitest tests
├── openapi/openapi.yaml             # OpenAPI 3.1.0 (v2.0.0) specification matching all Minimal API endpoints
├── docs/
│   ├── ADR-001-EU-CBAM-2026-And-DPP-Provenance.md
│   └── ADR-002-MultiOrigin-CBAM-Arbitrage-And-Domestic-ETS.md
├── docker-compose.yml
└── .github/workflows/ci-and-deploy.yml
```

## API Endpoints (.NET 10 Minimal API v2.0)

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service status, v2.0 version & active EU CBAM 2026 regulation metadata |
| `GET` | `/api/v1/cbam/commodities` | Covered CN-code profiles, 2026 EU ETS quarterly reference prices, and 2026–2034 phase-out curve |
| `GET` | `/api/v1/cbam/origins` | 5-origin supplier benchmark catalog across Steel (`CN 7208`) and Aluminium (`CN 7601`) |
| `POST` | `/api/v1/cbam/calculate` | Statutory CBAM certificate liability, default markup penalty, and Scope 1-2-3 cradle-to-border emissions |
| `POST` | `/api/v1/cbam/phaseout-forecast` | 9-year (2026–2034) BAU Default vs Verified vs Green CapEx ROI & payback projection |
| `POST` | `/api/v1/cbam/supplier-benchmark` | 5-origin Rotterdam landed cost, Art. 9 credit cap (`<= gross CBAM`), Vietnam Pilot ETS retention & SHA-256 digest |
| `POST` | `/api/v1/supplychain/optimize` | IMO CII maritime slow-steaming & Renewable PPA abatement delta analysis |
| `POST` | `/api/v1/dpp/issue` | SHA-256 Merkle-sealed W3C JSON-LD Digital Product Passport, deterministic 25x25 QR matrix & XML report |

## Local Development & Verification

### Backend (.NET 10)

```bash
cd services/cbam-ledger-dotnet
dotnet test CarbonTrace.sln -c Release
dotnet run --project src/CarbonTrace.Api
```

### Frontend (React 18 + Three.js + Vitest)

```bash
cd web/carbon-trace-console
npm ci
npm test
npm run build
npm run dev
```

### Docker

```bash
docker compose up --build
```

## Author

**Truong Van Tinh** — Principal Full-Stack Systems Architect ([github.com/tvt987](https://github.com/tvt987))
