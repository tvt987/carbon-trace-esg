# CarbonTrace ESG — EU CBAM 2026 Definitive Carbon Ledger, Scope 1-2-3 Supply-Chain Twin & DPP Studio

[![CI and Deploy](https://github.com/tvt987/carbon-trace-esg/actions/workflows/ci-and-deploy.yml/badge.svg)](https://github.com/tvt987/carbon-trace-esg/actions/workflows/ci-and-deploy.yml)
[![Live Studio](https://img.shields.io/badge/Live_Demo-GitHub_Pages-065F46)](https://tvt987.github.io/carbon-trace-esg/)
[![.NET 10](https://img.shields.io/badge/.NET-10.0-1E293B)](services/cbam-ledger-dotnet/CarbonTrace.sln)
[![OpenAPI 3.1](https://img.shields.io/badge/OpenAPI-3.1.0-0D9488)](openapi/openapi.yaml)

**Live Interactive Console:** https://tvt987.github.io/carbon-trace-esg/

CarbonTrace ESG is a deterministic full-stack regulatory engineering platform modeling the **European Union Carbon Border Adjustment Mechanism (CBAM) 2026 Definitive Period** (Regulation (EU) 2023/956 & Implementing Regulation (EU) 2026/1740), Scope 1-2-3 cradle-to-border maritime logistics under the **IMO CII cubic speed-power law**, and **W3C Verifiable JSON-LD Digital Product Passports (DPP)** sealed with SHA-256 Merkle provenance digests.

## Architecture & Deterministic Engine Parity

The monorepo pairs a compiled **.NET 10 Minimal API** ledger (`services/cbam-ledger-dotnet`) with an exact **TypeScript browser twin** (`web/carbon-trace-console/src/engines/cbamEngine.ts` + pure FIPS 180-4 SHA-256). Both runtimes execute identical statutory CBAM formulas and canonical serialization, verified by cross-runtime SHA-256 Merkle root parity tests (`3cfd4575a480af263965324ee5552ab46f3b9fc82b26489a539696b3ac4d256c`).

### Regulatory & Physical Engines

1. **EU CBAM 2026 Definitive Liability Kernel**
   - **Covered CN-Code Commodities:** Iron & Steel (`CN 7208`, BF-BOF Coal Blast Furnace vs Green Hydrogen DRI-EAF), Unwrought Aluminium (`CN 7601`, Coal vs Hydro Electrolysis), Grey Cement Clinker (`CN 2523`), and Anhydrous Ammonia Fertilizer (`CN 2814`).
   - **2026 EU ETS Quarterly Reference Carbon Prices:** `Q1 EUR 75.36`, `Q2 EUR 75.28`, `Q3 EUR 82.32`, plus stress-test spot range `EUR 50 – EUR 160 / tCO2e`.
   - **Statutory Formula:**
     `CertificatesOwed = max(0, (DirectEmissions + ApplicableIndirectEmissions) * DefaultMarkupFactor - FreeAllocationAdjustment - CarbonPricePaidAbroadCredit)`
   - **IR (EU) 2026/1740 Punitive Default Mark-Ups:** Verified installation actuals (`1.00x`) vs EU default values penalty (`+10%` in 2026, `+20%` in 2027, `+30%` in 2028+).
   - **Free Allocation Phase-Out Curve (2026–2034):** Strictly monotonic CBAM factor ramp from `2.5%` (2026) -> `5%` (2027) -> `10%` (2028) -> `22.5%` (2029) -> `48.5%` (2030) -> `100%` (2034), paired with 9-year Green CapEx payback & ROI analysis.

2. **Scope 1-2-3 Supply Chain & IMO CII Slow-Steaming Physics**
   - Models Raw Ore Extraction (Scope 3 Upstream) -> Smelting/Calcination (Scope 1 Direct + Scope 2 Electricity abated by Renewable PPA %) -> Maritime Sea Freight (Scope 3) -> EU Rotterdam Border Clearance.
   - Implements marine propulsion physics (`VoyageFuelFactor(V) = 0.968 * (V / 20)^2 + 0.032 * (20 / V)`): slow-steaming from `20.0 kn` to `14.0 kn` cuts voyage bunker CO2 by `48.0%` and elevates IMO CII Rating from `D` to `A`. Includes Suez Canal vs Cape of Good Hope (`+34%` mileage) rerouting.

3. **EU Digital Product Passport (DPP) & Cryptographic Verifier Studio**
   - Mints W3C Verifiable Credential JSON-LD passports sealed with a 4-leaf binary SHA-256 Merkle tree (`ORIGIN`, `MRV`, `MARITIME`, `CBAM`).
   - Generates a deterministic `25x25` QR verification matrix and 1-click exports for `.jsonld` passports and **EU CBAM Quarterly XML Declarations** (`urn:eu:ec:taxud:cbam:2026:v1`).

4. **Interactive 3D Supply-Chain Emissions Globe & Analytical SVG Telemetry**
   - Designed in a bespoke **Nordic Eco-Monograph Daylight** aesthetic (`#F3F6F1` paper, `#065F46` Pine Emerald, `#C2410C` Terracotta Carbon, `#0D9488` Solar Teal, `Space Grotesk` + `JetBrains Mono`).
   - Interactive Three.js WebGL globe displaying geodesic trade corridors, animated cargo vessels, and pulsing carbon plume rings that dynamically transition from Terracotta to Pine Emerald as decarbonization levers engage, with `TRADE CORRIDOR`, `EU BORDER`, and `POLAR` camera presets.

## Monorepo Layout

```text
carbon-trace-esg/
├── services/cbam-ledger-dotnet/     # .NET 10 solution (CarbonTrace.sln), Core, Minimal API, 35 xUnit tests, Dockerfile
├── web/carbon-trace-console/        # React 18 + TypeScript + Vite + Three.js + 25 Vitest parity tests
├── openapi/openapi.yaml             # OpenAPI 3.1.0 specification matching all Minimal API endpoints
├── docs/ADR-001-EU-CBAM-2026-And-DPP-Provenance.md
├── docker-compose.yml
└── .github/workflows/ci-and-deploy.yml
```

## API Endpoints (.NET 10 Minimal API)

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service status & active EU CBAM 2026 regulation metadata |
| `GET` | `/api/v1/cbam/commodities` | Covered CN-code profiles, 2026 EU ETS quarterly reference prices, and 2026–2034 phase-out curve |
| `POST` | `/api/v1/cbam/calculate` | Statutory CBAM certificate liability, default markup penalty, and Scope 1-2-3 cradle-to-border emissions |
| `POST` | `/api/v1/cbam/phaseout-forecast` | 9-year (2026–2034) BAU Default vs Verified vs Green CapEx ROI & payback projection |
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
