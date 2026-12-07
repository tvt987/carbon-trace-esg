# 02 // Hướng Dẫn Sử Dụng — Interactive User Guide

**Hướng Dẫn Vận Hành Chi Tiết Sân Khấu 3D Biển Bắc, Đạo Diễn Hoạt Động Living World, Mô Phỏng Thuế EU CBAM / EU ETS & Cấp Phát W3C DPP**
*Step-by-Step Walkthrough for the 3D North Sea Stage, Living World Choreography, EU ETS / CBAM Controls & W3C Digital Product Passport Studio*

---

## 1. Khởi Động Nhanh & Bố Cục Giao Diện (Workspace Layout)

Khi mở **CarbonTrace ESG**, màn hình chính chia thành 4 vùng tương tác trực quan hoạt động đồng bộ tức thì (hỗ trợ chuyển đổi song ngữ **`EN / VI`** ngay trên thanh tiêu đề trên cùng hoặc bằng phím **`L`**):

1. **Thanh Tiêu Đề Tuân Thủ (`CBAM Masthead`):** Hiển thị trực tiếp giá **EU ETS** hiện hành (`EUR/t`), **Thuế CBAM/tấn**, số **Chứng chỉ phải nộp (`CERTS`)**, xếp hạng tàu **IMO CII** & tốc độ (`kn`), chế độ **MRV (`ACTUAL 1.00x` / `DEFAULT +10..30%`)**, nút **`Docs & Tech`**, nút niêm phong **`?replay=`**, công tắc **`EN / VI`** và bảng phím tắt **`?`**.
2. **Sân Khấu 3D Biển Bắc (`NorthSeaDecarbStage3D`):** Chiếm khung chính phía trên bên trái, tích hợp các nút đổi ánh sáng, cắt mặt lò nung, chọn góc camera, điều khiển 4 pha hoạt động Living World và tương tác nhấp trực tiếp lên các công trình 3D.
3. **Bảng Điều Khiển & KPI Trực Tiếp (`CBAM & Decarbonization Controls`):** Cột bên phải chứa 2 nút kịch bản nhanh, danh mục 6 mặt hàng mã CN, các thanh trượt tham số và lưới 4 thẻ KPI trực tiếp.
4. **Khu Vực Kiểm Toán Chuyên Sâu (`Deep Compliance Studios` & `Settlement Ledger`):** Nằm phía dưới màn hình, cho phép mở 5 phòng thí nghiệm chuyên sâu (tải lười `React.lazy`) và bảng đối soát 5 công đoạn từ quặng đến cảng Rotterdam.

---

## 2. Điều Khiển Sân Khấu 3D & Camera (3D Stage Controls & Presets)

### Thao Tác Chuột & Bàn Phím (Mouse & Keyboard)
- **Xoay góc nhìn (Orbit):** Giữ chuột trái và kéo trên khung 3D để xoay quanh bán đảo công nghiệp và cửa biển Rotterdam.
- **Thu phóng an toàn (Zoom):** Nhấn nút **`+`** / **`-`** trên thanh công cụ góc trên bên phải khung 3D, hoặc giữ **`Ctrl + Cuộn chuột`** (`Cmd / Alt + Scroll`) — thao tác cuộn chuột thường vẫn cuộn mượt toàn trang web mà không bị kẹt.
- **Đặt lại camera (Reset):** Nhấn nút **`RESET`** (`GÓC GỐC`) hoặc phím **`R`** để đưa camera về góc toàn cảnh chuẩn `coastal_overview`.
- **Tạm dừng / Chạy mô phỏng 3D:** Nhấn **`PAUSE` / `PLAY`** hoặc phím **`Space`**.

### 4 Góc Camera & Chế Độ Hiển Thị (Camera Presets & Modes)
| Nút Trên Thanh 3D HUD | Mã Preset / Trạng Thái | Công Dụng Trực Quan (Visual Purpose) |
| :--- | :--- | :--- |
| **`Noon Daylight` / `Twilight Dawn`** | `lightingMode` | Chuyển tức thì giữa hai bản đồ ánh sáng PMREM & bầu trời GLSL: Bình minh Biển Bắc sâu lắng và Ban ngày Biển Bắc sáng rõ. |
| **`Smelter Cutaway` (`Mặt Cắt Lò`)** | `smelter_cutaway` | Bật shader cắt mặt **`SectionCutawayGLSL`** mổ xẻ vỏ lò cao BF-BOF và tháp H2-DRI-EAF để quan sát trực tiếp bể gang nóng chảy, lớp than cốc và lõi plasma hydro bên trong. |
| **`Customs Gate` (`Cổng Hải Quan`)** | `customs_arch` | Đưa camera lại gần cổng hải quan **EU Rotterdam CBAM Portal (`NL-RTM`)** và tinh thể **4-Leaf W3C SHA-256 DPP Merkle Seal** đang xoay phía trên đỉnh cổng. |
| **`H2 Wind` (`Điện Gió H2`)** | `green_h2_wind` | Quan sát cận cảnh tổ hợp thép xanh **H2-DRI-EAF**, nhà máy điện phân PEM, bồn cầu hydro, 24 giàn pin mặt trời và 5 tuabin điện gió ngoài khơi. |

### Nhấp Tương Tác Trực Tiếp Lên Công Trình 3D (3D Raycast Picking)
Di chuột qua các khu vực trên sân khấu 3D sẽ hiển thị thẻ thông số sống động (`hoverCallout`), nhấp chuột trái sẽ kích hoạt hành động trực tiếp:
- **Lò cao BF-BOF (bán đảo trái):** Chuyển đổi nhanh giữa chế độ báo cáo **Thực tế (`Actual 1.00x`)** và **Mặc định (`Default +10..30%`)** — quan sát ngay cột khói `CarbonPlumeEmissionGLSL` phình to và chuyển cam rực khi bị phạt mặc định.
- **Tổ hợp H2-DRI-EAF & Điện gió (bán đảo phải):** Kích hoạt ngay cấu hình **Thép Xanh H2-DRI-EAF** (`85%` điện gió PPA, `65%` phế liệu tái chế) — cột khói giảm tối thiểu và tốc độ quay của 15 cánh tuabin gió tăng tốc mạnh.
- **Tàu Panamax (luồng giữa):** Chuyển đổi tốc độ chạy chậm tiết kiệm nhiên liệu giữa **`14 kn` (IMO CII Hạng A)** và **`20 kn` (Hạng D)** — vệt sóng Kelvin phía sau đuôi tàu chuyển từ màu hổ phách sang xanh ngọc lục bảo.
- **Cổng Hải quan Rotterdam & Tinh thể Merkle:** Phóng camera tới `customs_arch` và tự động mở ngay mô-đun **W3C Digital Product Passport Studio**.
- **Nhấp trực tiếp vào 4 Tác nhân Living World:** Nhấp vào tàu **MV Northern Lights**, giàn bơm dưới đáy biển, drone phổ IR hoặc cánh tay robot điện bờ & cột Telemetry CBAM sẽ lập tức chuyển Đạo diễn Hoạt động sang đúng pha tương ứng.

---

## 3. Điều Phối 4 Pha Hoạt Động Living World (`NORTH SEA OPS`)

Thanh điều khiển **Biển Bắc Ops (`stage-ops-director-bar`)** ở cạnh dưới khung 3D cho phép theo dõi chu trình tự động (**`Auto-Cycle`**, mỗi pha kéo dài **`8.0` giây**) hoặc bấm chọn cố định bất kỳ pha nào trong 4 pha:

1. **Pha `01` — `CO2 Tanker` (`Tàu CO2 & Bến Điện`):**
   - *Telemetry:* `MV NORTHERN LIGHTS // BERTHING 11.4 KT · SHORE-ARM STANDBY`.
   - *Diễn biến 3D:* Tàu chở CO2 hóa lỏng **"MV Northern Lights"** mang 4 bồn áp suất cao lướt mượt từ góc trái cận cảnh vào vị trí cập mạn bên giàn bơm ngoài khơi với vệt bọt sóng lớn; cánh tay robot điện bờ Cold-Ironing quay tháp theo dõi mạn tàu Panamax.
2. **Pha `02` — `Subsea Inject` (`Bơm CO2 & Điện Bờ`):**
   - *Telemetry:* `COLD-IRONING 4.8 MW // WELLHEAD 148 BAR · 1.82 MtCO2/YR`.
   - *Diễn biến 3D:* Cánh tay nạp đông lạnh (**Cryogenic Loading Arm**) hạ khớp nối trực tiếp vào tàu `"MV Northern Lights"` với áp suất đầu giếng **`148 BAR`** và **7 vòng xung xanh ngọc-cyan** đi xuống tầng ngậm nước, đồng thời **Cánh Tay Robot Điện Bờ Cold-Ironing** vươn sang nối nguồn `11 kV / 4.8 MW` và green-methanol vào mạn tàu Panamax cùng **6 vòng xung năng lượng xanh ngọc**.
3. **Pha `03` — `Drone Audit` (`Drone Quét Phổ IR`):**
   - *Telemetry:* `IR PLUME SNIFFER DRONE // 0.00 PPM FUNNEL & H2-CCS AUDIT`.
   - *Diễn biến 3D:* **Drone Quét Khí Thải 4 Cánh Quạt** hạ độ cao bay lượn qua ống khói tàu Panamax, giàn bơm và tổ hợp H2-CCS, quét song song chùm quạt **Cyan Optical LiDAR + Amber IR Plume Spectrometer** xác nhận **`0.00 PPM`** rò rỉ phát thải.
4. **Pha `04` — `CBAM Verified` (`Chứng Nhận CBAM EU`):**
   - *Telemetry:* `ROTTERDAM CBAM PIER // COLD-IRONING & CH3OH BUNKERING SEALED`.
   - *Diễn biến 3D:* Cánh tay robot điện bờ khóa cố định truyền năng lượng xanh ở công suất cực đại, vòng hào quang kép xanh ngọc-vàng kim (**CBAM Verified Halo**) bừng sáng xoay tròn phía trên đỉnh giàn bơm và trên đỉnh **Cột Telemetry CBAM Rotterdam**, toàn bộ tuabin gió đạt mức tăng tốc `1.45x`.

---

## 4. Quy Trình Mô Phỏng Thuế EU CBAM, EU ETS & Khử Carbon (Core Workflows)

### Kịch Bản 1: So Sánh Rủi Ro Mặc Định vs Lộ Trình Xanh (2 Nút Nhanh)
- Nhấn **`BF-BOF Default`** (`Lò Than + Mặc Định`): Nạp kịch bản rủi ro cao — Thép lò cao `CN 7208`, chế độ **Default (`+10%` năm 2026)**, giá EU ETS quý Q3 (`EUR 82.32/t`), tàu chạy `20 kn` vòng qua Mũi Hảo Vọng (`+34%` hải lý). Quan sát ngay khoản phạt mặc định hiển thị rõ trong thẻ KPI `Total CBAM Tax`.
- Nhấn **`Decarb Simulator & DPP`** (`Mô Phỏng H2 & DPP`): Chuyển sang **Thép Xanh H2-DRI-EAF**, dữ liệu thẩm định `Actual (1.00x)`, `85%` điện PPA tái tạo, `65%` phế liệu, tàu chạy chậm `14 kn` qua kênh Suez (`-48.0%` CO2 hàng hải), tự động hướng camera về cổng Hải quan EU, mở **W3C DPP Studio** và cấp mã niêm phong **`?replay=`** SHA-256 trên thanh địa chỉ trình duyệt.

### Kịch Bản 2: Tinh Chỉnh Thanh Trượt Thông Số Quy Chuẩn (Right Inspector)
- **Covered CN Commodity:** Chọn 1 trong 6 mặt hàng (`steel-bf-bof`, `steel-green-eaf`, `aluminium-coal`, `aluminium-hydro`, `cement-clinker`, `ammonia-fertilizer`).
- **MRV Regime (`IR 2026/1740`):** Bật/tắt `Actual (1.00x)` vs `Default (+10% / +20% / +30%)`.
- **Reporting Year (`2026–2034`):** Kéo thanh trượt năm để chứng kiến hệ số CBAM tăng dần từ `2.5%` (2026) đến `100.0%` (2034).
- **EU ETS Price (`EUR 50–160/t`):** Chọn nhanh mức tham chiếu quý 2026 (`Q1 75.36`, `Q2 75.28`, `Q3 82.32`) hoặc kéo thanh trượt tự do để kiểm thử kịch bản giá carbon tăng sốc.
- **Renewable PPA Share (`0–100%`) & Secondary Scrap (`0–90%`):** Điều chỉnh đồng thời tỷ lệ điện tái tạo và phế liệu tái chế.
- **Panamax Speed (`12–22 kn`) & Maritime Route (`Suez` / `Cape`):** Quan sát trực tiếp hạng **IMO CII (`A`–`E`)** và mức tiết kiệm nhiên liệu CO2 so với mốc `20 kn`.
- **Tonnes (`1,000–100,000 t`) & Art. 9 Foreign Carbon Credit (`EUR 0–80/t`):** Kiểm tra quy mô lô hàng và khoản khấu trừ thuế carbon đã nộp tại nước xuất khẩu theo Điều 9 CBAM.
- **Annex II Scope 2 Override:** Tùy chọn stress-test đưa phát thải gián tiếp điện năng (Scope 2) vào phạm vi chịu thuế đối với thép và nhôm.

---

## 5. Vận Hành 5 Phòng Kiểm Toán Chuyên Sâu (Deep Compliance Studios)

Nhấn vào 5 nút ở dải `DEEP COMPLIANCE STUDIOS` bên dưới sân khấu 3D (hoặc nhấn phím tắt số **`1`–`5`**) để mở:

1. **Phím `1` — `W3C Digital Product Passport Studio`:** Nhập mã `Importer EORI` (mặc định `NL821495023B01`), `Installation ID` (`INST-VN-HT-0042`), `Verifier Accreditation ID` (`EU-CBAM-VER-2026-DE-091`). Kiểm tra 4 lá băm SHA-256 (`ORIGIN`, `MRV`, `MARITIME`, `CBAM`), mã QR `25x25` và tải xuống 1-click file **W3C JSON-LD** hoặc **EU CBAM Quarterly XML**.
2. **Phím `2` — `Scope 1-2-3 Sankey Diagram`:** Di chuột qua từng dải dòng chảy SVG để soi chi tiết tỷ trọng `Scope 1`, `Scope 2`, `Scope 3 Thượng nguồn / Hàng hải / Cảng EU` và trạng thái tính thuế theo Phụ lục II.
3. **Phím `3` — `2026–2034 Phase-Out & CapEx ROI`:** Chỉnh sản lượng năm (`annualTonnes`), tốc độ tăng giá EU ETS hằng năm (`etsEscalationPct`) và mục tiêu PPA xanh (`greenTargetPpaPct`) để đọc biểu đồ quỹ đạo thuế 9 năm và năm hoàn vốn đầu tư lò xanh.
4. **Phím `4` — `5-Origin Benchmark & Vietnam Pilot ETS`:** Chọn nhóm hàng `Steel` hoặc `Aluminium`, kéo thanh trượt giá **Vietnam Pilot ETS (`EUR 0–95/t`)** để thấy rõ số EUR được giữ lại trong ngân sách Việt Nam so với thuế phải nộp cho EU và giá landed tại Rotterdam; nhấn nút xuất **Customs Broker CSV (UTF-8 BOM)** hoặc **JSON**.
5. **Phím `5` — `PCAF Score 1–5 & Recycled Scrap Quota`:** Phân bổ tỷ trọng 5 tầng dữ liệu nhà cung cấp (`PCAF-1` đến `PCAF-5`, tổng = `100%`) và kéo thanh trượt phế liệu tái chế. Nhấn nút 1-click **`VERIFY TIER-1 METERS & BOOST 65% RECYCLED SCRAP`** để xem biểu đồ thác nước 4 bước triệt tiêu thuế CBAM 2026 về `EUR 0.00`, rồi tải về **JSON Verification Dossier**.

---

## 6. Phím Tắt Studio & Mã Niêm Phong `?replay=` (Shortcuts & Replay Proofs)

| Phím Tắt / Nút | Chức Năng (Action) |
| :--- | :--- |
| **`1` – `5`** | Mở nhanh 5 phòng kiểm toán chuyên sâu (`DPP`, `Sankey`, `ROI 2034`, `5-Origin VN-ETS`, `PCAF Scrap`). |
| **`Space`** | Tạm dừng / Tiếp tục chuyển động sân khấu 3D. |
| **`R`** | Đặt lại góc camera về `coastal_overview` và tắt mặt cắt lò. |
| **`L`** | Chuyển đổi nhanh ngôn ngữ hiển thị Anh (`EN`) / Việt (`VI`). |
| **`?`** | Bật / Tắt bảng nhắc phím tắt Studio. |
| **`?replay=`** (trên Masthead) | Tạo chuỗi token Base64URL niêm phong toàn bộ trạng thái mô phỏng bằng SHA-256 và gắn vào URL để chia sẻ kiểm chứng độc lập (tự động báo `VERIFIED` hoặc `TAMPERED` nếu URL bị sửa dù chỉ 1 ký tự). |
| **`Esc`** | Đóng nhanh cửa sổ Tài liệu (`Docs & Tech`) hoặc bảng phím tắt. |
