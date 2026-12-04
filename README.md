# CarbonTrace ESG v3.0 — EU CBAM 2026 Definitive Carbon Ledger, Scope 1-2-3 Twin, DPP, VN-ETS & PCAF Audit Studio

[![CI and Deploy](https://github.com/tvt987/carbon-trace-esg/actions/workflows/ci-and-deploy.yml/badge.svg)](https://github.com/tvt987/carbon-trace-esg/actions/workflows/ci-and-deploy.yml)
[![Live Studio](https://img.shields.io/badge/Live_Demo-GitHub_Pages-065F46)](https://tvt987.github.io/carbon-trace-esg/)
[![.NET 10](https://img.shields.io/badge/.NET-10.0-1E293B)](services/cbam-ledger-dotnet/CarbonTrace.sln)
[![OpenAPI 3.1](https://img.shields.io/badge/OpenAPI-3.1.0_v3.0.0-0D9488)](openapi/openapi.yaml)
[![Verified Tests](https://img.shields.io/badge/CI_Tests-139_Passed_(83_xUnit_%2B_56_Vitest)-065F46)](.github/workflows/ci-and-deploy.yml)

**Live Interactive Console (EN / VI Bilingual, Strict OWASP CSP, React.lazy):** https://tvt987.github.io/carbon-trace-esg/

CarbonTrace ESG is a deterministic full-stack regulatory engineering platform modeling the **European Union Carbon Border Adjustment Mechanism (CBAM) 2026 Definitive Period** (Regulation (EU) 2023/956 & Implementing Regulation (EU) 2026/1740), Scope 1-2-3 maritime logistics under the **IMO CII cubic speed-power law**, **Multi-Origin 5-Country Arbitrage with Vietnam Pilot Domestic ETS (Article 9) Credit Offsets**, **PCAF Score 1–5 Data-Quality Tiering & Secondary Recycled Scrap Quota Arbitrage**, and **W3C Verifiable JSON-LD Digital Product Passports (DPP)** sealed with SHA-256 Merkle provenance digests.

## Architecture, Security & Triple Cross-Runtime SHA-256 Parity

The monorepo pairs a compiled **.NET 10 Minimal API** (`services/cbam-ledger-dotnet`) with an exact **TypeScript browser twin** (`web/carbon-trace-console/src/engines/cbamEngine.ts` + pure FIPS 180-4 SHA-256), hardened with a **Strict OWASP Content-Security-Policy** (`script-src 'self'`, zero `unsafe-eval`) and **`React.lazy` + `Suspense`** code-splitting across all six heavy visualization panels (`88.88 kB` / `26.44 kB` gzip entry chunk; `490 kB` Three.js WebGL bundle deferred asynchronously).

Automated CI executes **139 deterministic tests** (`83` .NET 10 xUnit `/warnaserror` + `56` Vitest) pinning **three independent cross-runtime SHA-256 vectors** bit-for-bit across `.NET 10` and `TypeScript`:

- **DPP 4-Leaf Merkle Root Parity:** `3cfd4575a480af263965324ee5552ab46f3b9fc82b26489a539696b3ac4d256c`
- **5-Origin Supplier Benchmark Audit Digest Parity:** `c16ecd3c8109861930e27cf5cf342d4b3e00f38be176aedce6c0a4d160aa5ec7`
- **PCAF & Secondary Scrap Quality Audit Digest Parity:** `fe4829f42af16d8bf933c1049accd164af3f4982fccb91b2c6e20ac86afca146`

### Five Interactive Workbenches (Bilingual EN / VI)

1. **`01 // 3D GLOBE & CBAM`**
   - Covered CN-Code Commodities (`CN 7208` BF-BOF vs Green H2-EAF Steel, `CN 7601` Coal vs Hydro Aluminium, `CN 2523` Cement Clinker, `CN 2814` Ammonia), 2026 EU ETS quarterly prices (`Q1 EUR 75.36`, `Q2 EUR 75.28`, `Q3 EUR 82.32`, custom `EUR 50–160`), IR (EU) 2026/1740 default markups (`+10% / +20% / +30%`), IMO CII maritime slow-steaming (`20 kn -> 14 kn` = `-48.0%` bunker CO2), Three.js 3D Globe with 4 camera presets (`CORRIDOR`, `VIETNAM`, `EU BORDER`, `POLAR`), and interactive SVG Scope 1-2-3 Sankey diagram.
2. **`02 // 2026-2034 ROI`**
   - Statutory 9-year free-allocation phase-out cliff (`2.5%` in 2026 -> `48.5%` in 2030 -> `100%` in 2034), BAU Default vs Verified vs Green Route trajectory, CapEx payback year, and 9-year decarbonization ROI.
3. **`03 // DIGITAL PASSPORT`**
   - W3C Verifiable Credential JSON-LD passports sealed with a 4-leaf binary SHA-256 Merkle tree (`ORIGIN`, `MRV`, `MARITIME`, `CBAM`), deterministic `25x25` QR matrix, and 1-click `.jsonld` and EU CBAM Quarterly XML (`urn:eu:ec:taxud:cbam:2026:v1`) exports.
4. **`04 // 5-ORIGIN & VN-ETS`**
   - Side-by-side 5-origin Rotterdam landed-cost & CBAM matrix (`Vietnam`, `India BF-BOF`, `Turkey EAF`, `China Coal`, `Norway Hydro EEA`), **Vietnam Pilot Domestic ETS (`EUR 8 -> EUR 45 / tCO2e`) Article 9 deduction** capped `<= gross CBAM`, interactive SVG 5-Origin Bar Chart, and 1-click UTF-8 BOM Customs Broker CSV & JSON exports.
5. **`05 // PCAF & SCRAP QUOTA` (New in v3.0)**
   - **PCAF Score 1–5 Supplier BOM Tiering:** Models accredited CEMS direct metering (`PCAF-1`) through unverified default proxies (`PCAF-4/5`), quantifying exact IR (EU) 2026/1740 punitive surcharges across the entire BOM.
   - **Secondary Recycled Scrap Quota (`0%–90%` Steel `-74%` / `0%–85%` Aluminium `-92%`):** Proves how upgrading suppliers to `PCAF-1` meters unlocks full recycled scrap credits with 1-click **"VERIFY TIER-1 METERS & BOOST 65% RECYCLED SCRAP"**, interactive **SVG 4-Step Decarbonization Waterfall Chart**, and 1-click **JSON Verification Dossier Export**.

## Monorepo Layout

```text
carbon-trace-esg/
├── services/cbam-ledger-dotnet/     # .NET 10 solution (CarbonTrace.sln), Core, Minimal API, 83 xUnit tests, Dockerfile
├── web/carbon-trace-console/        # React 18 + TS + Vite + React.lazy + Strict CSP + Three.js + EN/VI + 56 Vitest tests
├── openapi/openapi.yaml             # OpenAPI 3.1.0 (v3.0.0) specification matching all Minimal API endpoints
├── docs/
│   ├── ADR-001-EU-CBAM-2026-And-DPP-Provenance.md
│   ├── ADR-002-MultiOrigin-CBAM-Arbitrage-And-Domestic-ETS.md
│   └── ADR-003-PCAF-Data-Quality-And-Recycled-Scrap-Arbitrage.md
├── docker-compose.yml
└── .github/workflows/ci-and-deploy.yml
```

## API Endpoints (.NET 10 Minimal API v3.0)

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service status, v3.0.0 version & active EU CBAM 2026 regulation metadata |
| `GET` | `/api/v1/cbam/commodities` | Covered CN-code profiles, 2026 EU ETS quarterly reference prices, and 2026–2034 phase-out curve |
| `GET` | `/api/v1/cbam/origins` | 5-origin supplier benchmark catalog across Steel (`CN 7208`) and Aluminium (`CN 7601`) |
| `POST` | `/api/v1/cbam/calculate` | Statutory CBAM certificate liability, default markup penalty, and Scope 1-2-3 cradle-to-border emissions |
| `POST` | `/api/v1/cbam/phaseout-forecast` | 9-year (2026–2034) BAU Default vs Verified vs Green CapEx ROI & payback projection |
| `POST` | `/api/v1/cbam/supplier-benchmark` | 5-origin Rotterdam landed cost, Art. 9 credit cap (`<= gross CBAM`), Vietnam Pilot ETS retention & SHA-256 digest |
| `POST` | `/api/v1/cbam/supply-quality` | PCAF Score 1–5 supplier BOM penalties, recycled scrap abatement (`-74%`/`-92%`), 4-step waterfall & SHA-256 digest |
| `POST` | `/api/v1/supplychain/optimize` | IMO CII maritime slow-steaming & Renewable PPA abatement delta analysis |
| `POST` | `/api/v1/dpp/issue` | SHA-256 Merkle-sealed W3C JSON-LD Digital Product Passport, deterministic 25x25 QR matrix & XML report |

## Local Development & Verification

```bash
# Backend (.NET 10, 83 xUnit tests)
cd services/cbam-ledger-dotnet && dotnet test CarbonTrace.sln -c Release /warnaserror

# Frontend (React 18 + Three.js + Vitest, 56 tests)
cd web/carbon-trace-console && npm ci && npm test && npm run build
```

## Author

**Truong Van Tinh** — Principal Full-Stack Systems Architect ([github.com/tvt987](https://github.com/tvt987))
