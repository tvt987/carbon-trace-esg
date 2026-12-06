# 03 // Công Nghệ Bên Trong — Tech Stack & System Architecture

**Kiến Trúc Monorepo Song Hành (.NET 10 + TypeScript Browser Twin), 6 Custom GLSL Shaders, Chiến Lược 60 FPS SwiftShader Anti-Lag & Bảo Mật Strict OWASP CSP**
*Dual-Runtime Deterministic Architecture (.NET 10 + TypeScript), 6 Custom GLSL Shaders, 60 FPS SwiftShader Anti-Lag Pipeline & Strict OWASP Security*

---

## 1. Ngăn Xếp Công Nghệ Thực Tế (Exact Verified Tech Stack)

Toàn bộ phiên bản dưới đây được trích xuất trực tiếp từ `web/carbon-trace-console/package.json`, `services/cbam-ledger-dotnet/*.csproj` và `.github/workflows/ci-and-deploy.yml`:

| Tầng Hệ Thống (Layer) | Công Nghệ & Phiên Bản (Technology & Exact Version) | Vai Trò Trong Dự Án (Role) |
| :--- | :--- | :--- |
| **Frontend UI** | `react` `^18.3.1`, `react-dom` `^18.3.1` | Giao diện React 18 chuẩn Strict Mode, tách chunk bằng `React.lazy` + `Suspense`, pure JSX không dùng `dangerouslySetInnerHTML`. |
| **3D Graphics & WebGL** | `three` `^0.172.0`, `@types/three` `^0.172.0` | Dựng sân khấu 3D Biển Bắc, 6 Custom GLSL shaders, 20 procedural PBR `DataTexture`, PMREM cubemaps, raycast picking và 4 Living World actors. |
| **Language & Build** | `typescript` `^5.7.2` (`strict: true`), `vite` `^6.0.11`, `@vitejs/plugin-react` `^4.3.4` | Kiểm kiểu chặt (`noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`), build ESNext tối ưu `manualChunks`, `base: "./"`. |
| **Frontend Testing** | `vitest` `^2.1.8` (runtime `2.1.9`) | Chạy kiểm thử đơn vị, kiểm thử vector vàng xuyên ngôn ngữ, bảo vệ CSP/SAST và kiểm thử hồ sơ tài liệu. |
| **Backend API & Core** | `.NET 10.0` (`net10.0`), ASP.NET Core Minimal API (`CarbonTrace.Api`, `CarbonTrace.Core`) | 9 REST endpoints tuân thủ OpenAPI 3.1.0 (`openapi/openapi.yaml`), bật `TreatWarningsAsErrors=true` & `Nullable=enable`. |
| **Backend Testing** | `xUnit` (`CarbonTrace.Tests` — `83` tests) | Kiểm thử toàn bộ 5 engine C#, tích hợp Minimal API và đối chiếu bit-for-bit với `tests/golden_vectors.json`. |
| **Container & CI/CD** | Docker multi-stage (`Dockerfile`, `docker-compose.yml` port `5090:8080`), GitHub Actions (`.NET 10 SDK` + `Node.js 22`) | Tự động build & test Backend trước khi build Frontend và triển khai lên GitHub Pages. |

---

## 2. Kiến Trúc Mô-đun Song Hành (Dual-Runtime Modular Architecture)

```text
carbon-trace-esg/
├── services/cbam-ledger-dotnet/          # .NET 10 Minimal API & Domain Core (83 xUnit tests)
│   ├── src/CarbonTrace.Core/
│   │   ├── Catalog/CommodityCatalog.cs   # Danh mục 6 CN-codes, EU ETS Q1-Q3 2026, lộ trình 2026-2034
│   │   ├── Models/CbamModels.cs          # Immutable record DTOs (request/response)
│   │   └── Engines/
│   │       ├── CbamCalculationEngine.cs          # Thuế CBAM + PhaseOut 9 năm + IMO CII
│   │       ├── SupplyChainOptimizationEngine.cs  # Slow-steaming + Renewable PPA delta
│   │       ├── DigitalProductPassportEngine.cs   # W3C JSON-LD + SHA-256 Merkle + 25x25 QR + XML
│   │       ├── SupplierBenchmarkEngine.cs        # 5-Origin Arbitrage + VN-ETS Art. 9 Cap
│   │       └── SupplyQualityEngine.cs            # PCAF Score 1-5 + Recycled Scrap Waterfall
│   └── src/CarbonTrace.Api/Program.cs    # 9 Minimal API endpoints + CORS + /health
├── tests/golden_vectors.json             # Manifest chuẩn khóa parity 100% giữa C# và TS
├── openapi/openapi.yaml                  # Đặc tả OpenAPI 3.1.0 (v3.0.0)
└── web/carbon-trace-console/             # React 18 + TS + Three.js Console
    ├── docs/01..04-*.md                  # Bộ 4 tài liệu độc lập (mirror tại /docs/)
    └── src/
        ├── engines/
        │   ├── cbamEngine.ts             # Browser Twin khớp bit-for-bit với .NET 10 Core
        │   ├── sha256.ts                 # FIPS 180-4 SHA-256 thuần TS (0 dependency)
        │   └── northSeaActivityDirector.ts # Máy trạng thái 4 pha Living World (pure scalars)
        ├── graphics/
        │   ├── northSeaShaders.ts        # 6 Custom GLSL ShaderMaterials
        │   ├── northSeaPbrAndPmrem.ts    # 5 bộ PBR DataTexture (20 maps) + Dual PMREM
        │   └── livingNorthSeaActors.ts   # 4 3D Living World Actors (0 PointLights)
        ├── components/
        │   ├── NorthSeaDecarbStage3D.tsx # Sân khấu WebGL + Raycaster + FenceSync rAF loop
        │   ├── WorkbenchDeep.tsx         # 5 phòng kiểm toán chuyên sâu (1 deferred chunk)
        │   └── ProjectDocsDrawer.tsx     # Trình đọc tài liệu JSX thuần (lazy chunk)
        └── utils/
            ├── clientPerfTelemetryGuard.ts   # Ring-buffer FPS telemetry chuẩn Rule 14
            ├── deterministicReplayCodec.ts   # ?replay= Base64URL + SplitMix32 + SHA-256
            └── studioMotion.ts               # Phím tắt studio, exponential damping, disposal
```

### Danh Sách 9 REST Endpoints (`.NET 10 Minimal API` — `Program.cs`)
1. `GET /health` — Trạng thái dịch vụ `cbam-ledger-dotnet` v3.0.0 và thông số `EU-CBAM-2026-DEFINITIVE-IR-2026-1740`.
2. `GET /api/v1/cbam/commodities` — Danh mục CN-code, giá tham chiếu EU ETS 2026 và đường cong phase-out 2026–2034.
3. `GET /api/v1/cbam/origins` — Danh mục 5 quốc gia cung ứng cho Thép (`CN 7208`) và Nhôm (`CN 7601`).
4. `POST /api/v1/cbam/calculate` — Tính nghĩa vụ chứng chỉ CBAM, phạt mặc định và tổng phát thải Scope 1-2-3.
5. `POST /api/v1/cbam/phaseout-forecast` — Dự báo 9 năm 2026–2034 (BAU Default vs Verified vs Green CapEx ROI).
6. `POST /api/v1/cbam/supplier-benchmark` — Ma trận 5 quốc gia, khấu trừ Điều 9 VN-ETS (chặn `<= GrossCBAM`) & SHA-256 audit digest.
7. `POST /api/v1/cbam/supply-quality` — Chấm điểm PCAF 1–5, tín chỉ phế liệu tái chế (`-74%`/`-92%`), thác nước 4 bước & SHA-256 digest.
8. `POST /api/v1/supplychain/optimize` — Phân tích mức giảm phát thải khi giảm tốc độ tàu (IMO CII) & tăng điện PPA.
9. `POST /api/v1/dpp/issue` — Cấp phát hộ chiếu W3C JSON-LD, cây Merkle 4 lá, ma trận QR `25x25` và báo cáo CBAM XML.

---

## 3. Lõi Toán Học, Mật Mã & Đồ Họa 3D (Core Engines & Shaders)

### 3.1 Bộ Máy Tính Toán Tất Định & Đồng Nhất Xuyên Runtime
- **Công thức pháp định CBAM:** `CertificatesOwed = max(0, (Direct + ApplicableIndirect) * DefaultMarkupFactor - FreeAllocationAdjustment - CarbonPricePaidAbroadCredit)`.
- **Vật lý hàng hải IMO CII (Admiralty Cubic Speed-Power Law):** `VoyageFuelFactor(V) = 0.968 * (V / 20.0)^2 + 0.032 * (20.0 / V)`. Ở `14.0 kn`, nhiên liệu giảm chính xác `48.0%` và đạt xếp hạng `IMO CII A`.
- **FIPS 180-4 SHA-256 thuần TypeScript (`src/engines/sha256.ts`):** Hoạt động đồng bộ ở cả trình duyệt lẫn Node/Vitest không phụ thuộc thư viện ngoài, băm các chuỗi canonical cố định chữ số thập phân để tạo ra 3 mã digest trùng khớp `100%` với `System.Security.Cryptography.SHA256` trong `.NET 10`.
- **Tamper-Evident `?replay=` Codec (`deterministicReplayCodec.ts`):** Chuẩn hóa số thực theo đơn vị nguyên micro (`1e-6`), kiểm tra khóa cấm (`__proto__`, `constructor`, `prototype`) trong `JSON.parse` reviver chống Prototype Pollution, kèm dấu vân tay `SplitMix32 + FNV-1a` và so sánh SHA-256 thời gian hằng (`timingSafeHexEqual`).

### 3.2 6 Custom GLSL Shaders & Lò Luyện Vật Liệu PBR (`src/graphics/`)
1. **`AtmosphericSkyGLSL`:** Bầu trời tán xạ Rayleigh/Mie kèm mây fBm động 2 tầng chuyển mượt giữa `twilight_dawn` và `noon_daylight`.
2. **`WaterFresnelGLSL`:** Mặt nước cảng Rotterdam dùng đạo hàm sóng Gerstner giải tích 4 hướng, phản xạ Fresnel Schlick, 4 dải phản chiếu ánh sáng cảng và vệt sóng chữ V **Admiralty Kelvin Wake** gắn trực tiếp với `voyageFuelFactor` và hạng `IMO CII`.
3. **`CarbonPlumeEmissionGLSL`:** Cột khói CO2 thể tích trên vỏ `LatheGeometry` lồng nhau biến dạng theo `uTime`, tự đổi kích thước và sắc độ cam/xanh theo `defaultMarkupFactor` và tỷ lệ phế liệu.
4. **`SmelterFurnaceGlowGLSL`:** Đối lưu nhiệt bề mặt lõi gang nóng chảy (BF-BOF cam đỏ) và hồ quang điện phân xanh (H2-DRI-EAF xanh ngọc).
5. **`DppMerkleSealGLSL`:** Tinh thể nhị thập diện (icosahedron) với dải băm trượt và viền Fresnel đổi giữa xanh ngọc-vàng kim (`Actual`) và cam cảnh báo (`Default`).
6. **`SectionCutawayGLSL`:** Mặt phẳng cắt giải tích (`dot(vWorldPos, uClipPlane.xyz) + uClipPlane.w > 0 -> discard`) tạo viền cắt sáng và tô lòng trong (`pocheColor`) cho lò cao và tháp H2.
- **Lò PBR & PMREM (`northSeaPbrAndPmrem.ts`):** Tự sinh hoàn toàn bằng thuật toán không cần file ảnh ngoài gồm 5 bộ vật liệu (`quayConcrete`, `furnaceSteel`, `greenTitanium`, `cbamGold`, `solarPv` — tổng 20 `DataTexture` với bộ lọc Sobel tạo Normal Map và hàm `normalizeWorldBoxUVs`), kết hợp nướng sẵn 2 bản đồ môi trường `PMREMGenerator` duy nhất lúc khởi tạo.

---

## 4. Chiến Lược 60 FPS & Chống Lag Trên SwiftShader (60 FPS Anti-Lag Strategy)

Dự án áp dụng kỷ luật tối ưu hóa GPU nghiêm ngặt để giữ mượt trên cả GPU rời lẫn trình kết xuất phần mềm headless Chromium (**SwiftShader**):

- **Tuyệt đối 0 `PointLight` (`ZERO PointLights`):** Toàn bộ sân khấu và 4 Living World actors chỉ sử dụng đúng 2 `DirectionalLight` (`sunKey` + `marineRim`) và 1 `HemisphereLight`, thay ánh sáng cục bộ bằng vật liệu tự phát sáng (`emissive` / `MeshBasicMaterial`) và phản xạ PMREM để tránh nhân chi phí fragment shader.
- **Phát hiện tự động tầng kết xuất (`detectIsSwiftShader`):**
  - Trên SwiftShader: `dpr = 1.0`, bóng đổ `512x512` (chỉ cập nhật theo cơ chế bẩn `shadowMap.autoUpdate = false`), độ phân giải PBR `128x128`, tắt `castShadow` cho các actor phụ, áp dụng nhịp nghỉ `140ms` sau khi qua 2 mẫu warmup.
  - Trên GPU phần cứng: `dpr <= 1.5`, bóng đổ `2048x2048` (`PCFSoftShadowMap`), độ phân giải PBR `256x256`.
- **`preserveDrawingBuffer: false` & WebGL2 `fenceSync` không chặn:** Ngăn tràn hàng đợi lệnh GPU bằng `gl2.clientWaitSync(pendingFence, 0, 0)` không khóa luồng chính.
- **0 cấp phát bộ nhớ trên mỗi khung hình (`Zero Per-Frame Allocations`):** `evaluateNorthSeaChoreography` trả về cấu trúc số vô hướng thuần, `livingNorthSeaActors.update()` dùng biến nội bộ cấp phát sẵn và `InstancedMesh` gộp 32 cây ven biển, 24 giàn pin mặt trời, 15 cánh tuabin gió và 12 cuộn thép trên tàu.
- **Tự động dừng 0% GPU khi không hiển thị:** Lắng nghe đồng thời `document.visibilitychange`, `IntersectionObserver` (`threshold: 0.05`) và sự kiện tùy biến **`window` -> `tvt:pause-bg-webgl`** — khi mở trình đọc tài liệu **`Docs & Tech`**, vòng lặp WebGL dừng tức thì giúp CPU/GPU giảm về `0%`.
- **Đo đạc chuẩn xác (`ClientPerfTelemetryGuard`):** Bỏ qua `skipFirstN = 5` khung hình biên dịch shader đầu tiên, dùng vòng đệm `Float32Array(16)` và đảm bảo bất biến đồng bộ `FPS <= min(60, ceil(1000 / ms))` (Rule 14).
- **Chia nhỏ gói tải (`vite.config.ts`):** Tách `vendor-react`, `cbam-engine`, `northsea-stage-3d`, `workbench-deep` (chỉ tải khi bấm mở 1 trong 5 phòng chuyên sâu) và `project-docs` (tải lười qua `React.lazy`).

---

## 5. Bảo Mật OWASP & Vệ Sinh Tài Nguyên (Security & Resource Hygiene)

- **Strict OWASP CSP (`index.html`):**
  ```text
  default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
  font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self';
  object-src 'none'; base-uri 'self'; form-action 'self'
  ```
- **Zero-XSS & Zero-SAST:** Không `unsafe-eval`, không CDN font/script ngoài, không `dangerouslySetInnerHTML`, không `innerHTML`, không `eval` hay `new Function` trên toàn bộ UI, 3D graphics và trình đọc Markdown (kiểm chứng tự động qua Vitest).
- **Giải phóng tài nguyên GPU triệt để:** Khi unmount `NorthSeaDecarbStage3D`, toàn bộ geometry, material, texture, PMREM render target, `WebGLSync` fence, `ResizeObserver`, `IntersectionObserver`, event listener và `renderer.dispose()` được thu hồi sạch sẽ để đảm bảo `0` rò rỉ bộ nhớ VRAM.
