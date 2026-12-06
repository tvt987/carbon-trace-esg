# 04 // Kỹ Năng Kỹ Thuật Đã Dùng — Engineering Skills Matrix

**Ma Trận Năng Lực Kiến Trúc Giải Pháp & Kỹ Thuật Thực Chiến Cấp Solution Architect / Principal Engineer Trong Dự Án CarbonTrace ESG**
*Solution Architect & Senior/Master Engineering Competencies Demonstrated Directly in This Codebase*

---

## 1. Tổng Quan Ma Trận Năng Lực (Competency Overview)

Dự án **CarbonTrace ESG v3.0** không chỉ là một ứng dụng demo giao diện mà là một hệ thống kỹ thuật quy chuẩn hoàn chỉnh trải dài từ **Domain Modeling (Luật EU CBAM / IMO CII / PCAF)**, **Backend `.NET 10`**, **Mật mã học ứng dụng (FIPS 180-4 SHA-256 / W3C Verifiable Credentials)**, **Đồ họa thời gian thực WebGL/GLSL** đến **Tối ưu hiệu năng và Bảo mật OWASP**.

| Nhóm Kỹ Năng (Domain) | Cấp Độ Thể Hiện (Level) | Bằng Chứng Cụ Thể Trong Mã Nguồn (Concrete Codebase Proof) |
| :--- | :--- | :--- |
| **Solution & Distributed Architecture** | Solution Architect | Kiến trúc Dual-Runtime Deterministic (`.NET 10` + `TypeScript` Browser Twin), 3 tài liệu `ADR-001..003`, đặc tả `OpenAPI 3.1.0`, khóa parity bằng `tests/golden_vectors.json`. |
| **Backend & Regulatory Engineering (.NET 10)** | Principal / Senior | `services/cbam-ledger-dotnet`: 5 singleton pure engines, immutable `record` models, Minimal API 9 endpoints, `TreatWarningsAsErrors=true`, `83` xUnit tests. |
| **Applied Cryptography & Tamper Evidence** | Senior / Master | Tự cài đặt FIPS 180-4 SHA-256 thuần TS (`sha256.ts`), cây Merkle 4 lá chuẩn W3C JSON-LD DPP, mã QR `25x25`, codec `?replay=` chống giả mạo (`deterministicReplayCodec.ts`). |
| **3D Graphics, GLSL & Procedural PBR** | Senior Graphics | `NorthSeaDecarbStage3D.tsx`, 6 Custom GLSL shaders (`northSeaShaders.ts`), 20 procedural `DataTexture` với Sobel normal maps (`northSeaPbrAndPmrem.ts`), 4 Living World actors (`livingNorthSeaActors.ts`). |
| **Performance & 60 FPS Systems Engineering** | Senior / Master | Zero `PointLight`, `InstancedMesh` batching, non-blocking `WebGL2 fenceSync`, `ClientPerfTelemetryGuard`, `tvt:pause-bg-webgl`, Vite `manualChunks` & `React.lazy`. |
| **Application Security (OWASP / Zero-XSS)** | Senior / Master | Strict CSP không `unsafe-eval`, Zero-CDN, reviver chống Prototype Pollution, constant-time hex compare, trình đọc Markdown pure React JSX (`ProjectDocsDrawer.tsx`). |
| **Testing, Verification & CI/CD Rigor** | Principal / Senior | GitHub Actions pipeline 2 tầng (`.NET 10` xUnit + `Node 22` Vitest + Pages deploy), kiểm thử hồi quy SAST/CSP/Zero-Emoji và Playwright visual QA đa kích thước (`1440x900` & `390x844`). |

---

## 2. Phân Tích Chi Tiết Từng Nhóm Kỹ Năng (Detailed Skill Breakdown)

### 2.1 Kiến Trúc Giải Pháp & Mô Hình Hóa Nghiệp Vụ Pháp Lý (Architecture & Regulatory Modeling)
- **Architectural Decision Records (ADR Discipline):** Ghi chép rõ bối cảnh pháp lý, công thức toán học, hệ quả tích cực và đánh đổi kỹ thuật qua 3 tài liệu `ADR-001` (EU CBAM 2026 & DPP), `ADR-002` (5-Origin Arbitrage & VN-ETS Điều 9) và `ADR-003` (PCAF 1–5, Scrap Quota & OWASP Hardening).
- **Biến Luật Pháp Phức Tạp Thành Kernel Thuần Khiết (Pure Functional Domain Kernel):** Chuyển hóa chính xác quy định **EU 2023/956**, **IR (EU) 2026/1740**, **Phụ lục II Scope 2**, **Nghị định 06/2022/ND-CP** và **PCAF Score 1–5** thành các hàm thuần không trạng thái (stateless, deterministic), đảm bảo đầu ra tái lập 100% ở mọi múi giờ và nền tảng.
- **Đảm Bảo Đồng Nhất Xuyên Ngôn Ngữ (`C# .NET 10 === TypeScript`):** Chuẩn hóa quy tắc làm tròn (`Round2`, `Round4`), thứ tự nối chuỗi canonical và kiểu số học micro-integer để 3 chữ ký mật mã SHA-256 trùng khớp từng ký tự giữa server và trình duyệt.

### 2.2 Toán Học, Vật Lý & Đồ Họa Thời Gian Thực (Math, Physics & 3D Graphics)
- **Vật lý Thủy động lực & Hàng hải:** Áp dụng luật lập phương công suất chân vịt Admiralty (`0.968*(V/20)^2 + 0.032*(20/V)`) vào cả lõi tính phát thải lẫn trường đồng nhất `uVesselState` điều khiển độ rộng và độ sáng vệt sóng Kelvin trong shader `WaterFresnelGLSL`.
- **Lập trình GLSL Chuyên sâu:** Xây dựng 6 shader từ đầu: đạo hàm giải tích sóng Gerstner 4 sóng, phản xạ Fresnel Schlick, khói thể tích fBm biến dạng đỉnh, đối lưu hồ quang điện, tinh thể Merkle và mặt phẳng cắt giải tích (`discard` + `gl_FrontFacing` poche shading).
- **Kỹ thuật Procedural Asset Generation:** Tự tạo 20 bản đồ PBR (`albedo`, `Sobel normalMap`, `roughness`, `metalness`, `emissive`) ngay trong RAM bằng value noise tuần hoàn (periodic hash noise) và chuẩn hóa tọa độ bản đồ hộp không gian thế giới (`normalizeWorldBoxUVs`), loại bỏ hoàn toàn 100% chi phí tải file texture tĩnh.
- **Thiết kế Hệ thống Đạo diễn Chuyển động (`northSeaActivityDirector.ts`):** Tách hoàn toàn logic chuyển pha, hàm nội suy `smoothstep01`, khóa bước thời gian `dt <= 0.05s` và tính tọa độ tác nhân thành mô-đun thuần TypeScript có thể kiểm thử đơn vị độc lập với WebGL.

### 2.3 Kỹ Thuật Hiệu Năng & Quản Trị Tài Nguyên (Performance Engineering)
- **Tối ưu Draw Call & Bộ nhớ Khung Hình:** Sử dụng `InstancedMesh` cho các cụm lặp (rừng thông ven biển, giàn pin mặt trời, cánh tuabin gió, thanh chống lò, cuộn thép) và loại bỏ hoàn toàn `new THREE.Vector3()` trong vòng lặp `renderTick`.
- **Chiến lược Thích nghi Phần cứng (`high-gpu` vs `balanced-swiftshader`):** Tự động điều chỉnh DPR, kích thước Shadow Map (`2048px` vs `512px`), kích thước PBR texture (`256px` vs `128px`) và nhịp `requestAnimationFrame` kết hợp `WebGL2 fenceSync` để chống nghẽn hàng đợi lệnh GPU.
- **Kiến trúc Tách Gói & Tiết Kiệm Tài Nguyên Nền:** Tách mã bằng `React.lazy` + `Suspense` + `vite.config.ts` `manualChunks`, kết hợp dừng vòng lặp render khi khuất khung nhìn (`IntersectionObserver`), chuyển tab (`visibilitychange`) hoặc mở cửa sổ đọc tài liệu (`tvt:pause-bg-webgl`).
- **Xử lý Phản hồi UI chuẩn UX:** Damping camera theo hàm mũ bất biến khung hình (`1 - Math.exp(-k * dt)`), bảo toàn cuộn trang tự nhiên bằng cách chỉ thu phóng 3D khi giữ phím bổ trợ (`Ctrl/Meta/Alt + Wheel`), và cập nhật bộ đếm FPS bằng thao tác trực tiếp `textContent` tránh ép React re-render 60 lần/giây.

### 2.4 Bảo Mật Ứng Dụng & Kiểm Thử Tự Động (Security & Quality Rigor)
- **Phòng thủ Nhiều Lớp (Defense-in-Depth):** Thiết lập Strict OWASP CSP trong `index.html`, chặn Prototype Pollution khi giải mã URL `?replay=`, kiểm tra độ dài tối đa token (`MAX_TOKEN_LEN = 4096`), xác thực protocol URL (`https://` / `http://`) trong trình đọc Markdown và loại trừ tuyệt đối các hàm nguy hiểm (`dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`).
- **Tự động hóa Kiểm thử & Cổng Chất Lượng (Quality Gates):**
  - Backend `.NET 10`: `dotnet test CarbonTrace.sln -c Release` với `TreatWarningsAsErrors=true` xác minh `83` ca kiểm thử xUnit.
  - Frontend `Vitest`: kiểm thử đồng thời công thức CBAM, vector vàng xuyên runtime, telemetry guard Rule 14, replay codec, Living World director, bảo mật CSP/SAST và tính toàn vẹn của 4 tài liệu độc lập.
  - Visual & Responsive QA: Kiểm chứng tự động qua Playwright Chromium ở cả độ phân giải Desktop (`1440x900`) và Mobile (`390x844`) với tiêu chí `0` lỗi console/pageerror và `0px` tràn ngang (`horizontal overflow`).

---

## 3. Khả Năng Mở Rộng Sản Xuất (Production Readiness Signals)

Các kỹ năng thể hiện trong `carbon-trace-esg` ánh xạ trực tiếp sang các hệ thống doanh nghiệp chịu tải cao:
- **ERP / FinTech / ESG Compliance Ledger:** Thiết kế công cụ tính toán thuế, đối soát sổ cái bất biến và báo cáo XML/CSV/JSON-LD phục vụ kiểm toán quốc tế.
- **Digital Twin & Industrial Telemetry:** Xây dựng bảng điều khiển 3D thời gian thực kết nối dữ liệu cảm biến nhà máy/cảng biển nhưng vẫn đảm bảo tốc độ tải nhanh và ổn định trên máy trạm không có GPU chuyên dụng.
- **Enterprise CI/CD & Cross-Platform Parity:** Duy trì hợp đồng OpenAPI 3.1.0, container Docker kèm healthcheck và bộ kiểm thử tự động khóa chặt logic giữa Backend `.NET` và Frontend `React/TypeScript`.
