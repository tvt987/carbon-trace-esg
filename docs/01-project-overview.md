# 01 // Tổng Quan Dự Án — Project Overview: CarbonTrace ESG v3.0

**Hệ Thống Sổ Cái Carbon EU CBAM 2026, Bản Sao Số 3D Biển Bắc (Living World), Hộ Chiếu Sản Phẩm Số W3C DPP, VN-ETS & Kiểm Toán PCAF**
*EU CBAM 2026 Definitive Carbon Ledger, Living North Sea 3D Decarbonization Twin, W3C Digital Product Passport, VN-ETS & PCAF Audit Studio*

---

## 1. Bối Cảnh & Bài Toán Kinh Doanh Thực Tế (Real-World Domain Problem)

### Tiếng Việt
Từ ngày **01/01/2026**, Cơ chế Điều chỉnh Biên giới Carbon của Liên minh Châu Âu (**EU CBAM**) chính thức chuyển từ giai đoạn chuyển tiếp sang **Giai đoạn Chính thức (Definitive Period)** theo **Quy định (EU) 2023/956** và **Quy định Thực thi (EU) 2026/1740**. Các doanh nghiệp nhập khẩu vào EU và các nhà máy xuất khẩu công nghiệp nặng tại Việt Nam, Ấn Độ, Trung Quốc, Thổ Nhĩ Kỳ thuộc nhóm mã hàng **CN 7208** (Thép cuộn cán nóng), **CN 7601** (Nhôm thỏi), **CN 2523** (Clinker Xi măng Portland) và **CN 2814** (Amoniac phân bón) phải đối mặt đồng thời với 4 rủi ro tài chính sống còn:

1. **Án phạt Hệ số Mặc định lũy tiến (IR (EU) 2026/1740):** Nếu nhà cung cấp thiếu dữ liệu đo đạc trực tiếp đã thẩm định (MRV), hải quan EU áp dụng giá trị mặc định kèm hệ số phạt **`+10%` (2026)**, **`+20%` (2027)** và **`+30%` (từ 2028 trở đi)** — thổi phồng hóa đơn thuế biên giới thêm hàng trăm nghìn EUR trên mỗi lô hàng `10,000` tấn.
2. **Vách đá xóa bỏ hạn ngạch miễn phí (2026–2034):** Tỷ lệ chịu thuế CBAM tăng phi tuyến từ **`2.5%` (2026)** lên **`48.5%` (2030)** và **`100.0%` (2034)** (`freeAllocationRetention` giảm từ `97.5%` xuống `0.0%`), tạo ra cú sốc chi phí hàng triệu EUR cho các dây chuyền lò cao BF-BOF và luyện nhôm nhiệt điện than.
3. **Chảy máu nguồn thu Carbon nếu thiếu thị trường ETS nội địa (Điều 9 CBAM):** Nếu Việt Nam không áp dụng cơ chế định giá carbon nội địa theo Nghị định 06/2022/ND-CP, `100%` tiền thuế CBAM (`EUR 471,150.72` cho mỗi lô `10,000` tấn thép HRC năm 2026) sẽ chảy thẳng vào ngân sách EU thay vì giữ lại tài trợ cho chuyển đổi xanh trong nước.
4. **Rủi ro gian lận hồ sơ & chuỗi cung ứng hàng hải:** Hải quan Cảng Rotterdam (Maasvlakte II) đòi hỏi bằng chứng mật mã bất biến nối liền nguồn quặng, dữ liệu MRV tại nhà máy, phát thải tàu biển theo luật **IMO CII** và nghĩa vụ chứng chỉ CBAM trong một **Hộ chiếu Sản phẩm Số (W3C DPP)** duy nhất.

### English
As of **January 1, 2026**, the European Union Carbon Border Adjustment Mechanism (**EU CBAM**) entered its **Definitive Period** under **Regulation (EU) 2023/956** and **Implementing Regulation (EU) 2026/1740**. Authorized CBAM Declarants importing covered CN-code goods—**CN 7208** (Steel HRC), **CN 7601** (Unwrought Aluminium), **CN 2523** (Portland Cement Clinker), and **CN 2814** (Anhydrous Ammonia)—confront four compounding financial and compliance hazards:

1. **Escalating Default-Value Mark-Ups:** Without accredited third-party verified installation telemetry, EU customs enforces punitive default mark-ups of **`+10%` in 2026**, **`+20%` in 2027**, and **`+30%` from 2028 onward**.
2. **Non-Linear Free-Allocation Phase-Out Cliff (2026–2034):** The statutory CBAM factor climbs from **`2.5%` (2026)** to **`48.5%` (2030)** and **`100.0%` (2034)**, exposing coal-based BF-BOF steel and coal-smelted aluminium importers to multi-million EUR tariff cliffs.
3. **Cross-Border Carbon Revenue Leakage (Article 9):** Exporting economies without domestic carbon pricing surrender 100% of gross CBAM tariffs to the EU Treasury instead of retaining carbon revenue domestically through Article 9 deductions (`Art9Credit <= GrossCBAM`).
4. **Audit Provenance & Maritime Scope 3 Blind Spots:** Customs brokers and ESG auditors require tamper-evident cryptographic provenance linking upstream ore extraction, plant MRV verification, maritime bunker physics (IMO CII), and CBAM certificate settlement.

---

## 2. Mục Tiêu Hệ Thống & Kiến Trúc Song Hành (System Goals)

CarbonTrace ESG v3.0 được thiết kế như một **Nền tảng Kỹ thuật Quy chuẩn Tất định (Deterministic Regulatory Engineering Platform)** với 4 mục tiêu cốt lõi:

- **Đồng nhất Bit-for-Bit giữa Backend `.NET 10` và Browser Twin `TypeScript`:** Mọi công thức thuế CBAM, lịch lộ trình 2026–2034, vật lý hàng hải IMO CII, mô hình 5 quốc gia VN-ETS, chấm điểm chất lượng dữ liệu PCAF Score 1–5 và 3 chuỗi băm **FIPS 180-4 SHA-256** đều khớp chính xác tuyệt đối đến từng bit giữa `services/cbam-ledger-dotnet` và `web/carbon-trace-console`.
- **Trực quan hóa Thời gian Thực trên Sân khấu 3D Biển Bắc (North Sea Decarbonization Twin):** Biến các con số kiểm toán khô khan thành một thế giới 3D sống động gắn trực tiếp với vật lý phát thải (khói lò cao BF-BOF, tuabin gió ngoài khơi, sóng tàu Panamax Kelvin wake, tinh thể Merkle 4 lá tại cổng Hải quan Rotterdam).
- **Bảo mật Cấp Doanh nghiệp (Zero-XSS & Strict OWASP CSP):** Vận hành không cần CDN ngoài, không `unsafe-eval`, không `dangerouslySetInnerHTML`, hỗ trợ liên kết tái lập trạng thái chống giả mạo `?replay=<Base64URL>` có niêm phong SHA-256.
- **Song ngữ Hoàn chỉnh Anh / Việt (EN / VI):** Phục vụ đồng thời ban giám đốc / tổ chức kiểm định châu Âu và các nhà máy xuất khẩu, cơ quan quản lý tại Việt Nam.

---

## 3. Năng Lực Cốt Lõi (Flagship Capabilities)

| Mô-đun / Module | Phạm Vi Nghiệp Vụ (Domain Scope) | Giá Trị Thực Tiễn (Business & Audit Output) |
| :--- | :--- | :--- |
| **01 // 3D North Sea Twin & CBAM Live Inspector** | 6 mặt hàng mã CN (`7208`, `7601`, `2523`, `2814`), giá EU ETS 2026 (`Q1 EUR 75.36`, `Q2 EUR 75.28`, `Q3 EUR 82.32`, tùy chỉnh `EUR 50–160`), luật lập phương IMO CII (`12–22 kn`), tuyến Suez vs Mũi Hảo Vọng (`+34%` hải lý). | Tính thuế CBAM/tấn, tổng chứng chỉ phải nộp, xếp hạng `IMO CII A–E`, trực quan hóa mặt cắt lò nung & luồng phát thải theo thời gian thực. |
| **02 // Scope 1-2-3 Sankey & Ledger** | Bóc tách 5 công đoạn từ khai thác quặng -> luyện kim (Scope 1) -> điện nhà máy PPA (Scope 2 / Phụ lục II) -> vận tải biển (Scope 3) -> thông quan Rotterdam Maasvlakte II. | Minh bạch từng phần trăm đóng góp phát thải và công thức quyết toán chứng chỉ CBAM theo thời gian thực. |
| **03 // 2026–2034 Phase-Out & CapEx ROI** | So sánh kịch bản BAU Mặc định vs BAU Thẩm định vs Chuyển đổi Xanh (`H2-DRI-EAF` / `Hydro Smelter`) trên chuỗi 9 năm 2026–2034. | Xác định năm hoàn vốn CapEx (Payback Year), tổng tiết kiệm 9 năm và tỷ suất ROI khử carbon cho CFO. |
| **04 // W3C Digital Product Passport Studio** | Cấp phát Hộ chiếu Sản phẩm Số chuẩn **W3C Verifiable Credential JSON-LD**, cây **SHA-256 Merkle 4 lá** (`ORIGIN`, `MRV`, `MARITIME`, `CBAM`), ma trận QR `25x25`. | Xuất 1-click file `.jsonld`, báo cáo quý **EU CBAM XML** (`urn:eu:ec:taxud:cbam:2026:v1`) và mã `?replay=` chống sửa đổi. |
| **05 // 5-Origin Arbitrage & Vietnam Pilot ETS** | Đối chiếu 5 quốc gia cung ứng tới Rotterdam (`Vietnam`, `India BF-BOF`, `Turkey EAF`, `China Coal`, `Norway Hydro EEA`) & thuế carbon nội địa Việt Nam (`EUR 8–45/t`). | Chứng minh bất biến chủ quyền tài khóa: giữ lại tới `EUR 281,340` / lô `10,000` tấn (`59.71%` CBAM gộp) trong nước mà không làm tăng giá CIF+Carbon tại Rotterdam; xuất CSV (UTF-8 BOM) & JSON hải quan. |
| **06 // PCAF Score 1–5 & Recycled Scrap Quota** | Phân tầng BOM nhà cung cấp theo chuẩn **PCAF 1–5** kết hợp hạn mức phế liệu tái chế (`0–90%` thép giảm `-74%`; `0–85%` nhôm giảm `-92%`). | Biểu đồ thác nước 4 bước chứng minh chỉ dữ liệu **PCAF-1** mới mở khóa hoàn toàn tín chỉ phế liệu, đưa thuế CBAM thép 2026 về **`EUR 0.00`**; xuất JSON Verification Dossier. |

---

## 4. Thế Giới Sống 3D Biển Bắc (Wave 18 Living World 3D Actors)

Sân khấu 3D `NorthSeaDecarbStage3D` kết hợp 4 tổ hợp kiến trúc ven biển cùng **4 Tác nhân Sống (Living World Actors)** được dựng hoàn toàn bằng hình học 3D PBR (`livingNorthSeaActors.ts`) và điều phối tự động theo 4 pha bởi `northSeaActivityDirector.ts`:

1. **Cánh Tay Robot Điện Bờ Cold-Ironing, Giàn Bơm Green-Methanol & Cột Telemetry CBAM Rotterdam (`Automated Shore-Power Cold-Ironing Arm & CBAM Pier`):** Lắp đặt trên cầu cảng thép-bê tông liền kề tàu Panamax, kết hợp giàn bình đệm **Green-Methanol (`CH3OH`)**, tủ biến tần `11 kV / 4.8 MW`, cánh tay robot đa khớp tự động vươn nối nguồn điện bờ với các vòng xung năng lượng xanh ngọc lục bảo và cột hiển thị `ROTTERDAM NL-RTM // SHORE-POWER & CBAM` phát sáng.
2. **Tàu Chở CO2 Lỏng `"MV Northern Lights"` (`LCO2 Sequestration Tanker`):** Thiết kế theo chuẩn tàu thu gom CO2 Bắc Âu với 4 bồn trụ cao áp titanium, buồng lái toàn cảnh kính cyan, biển tên `MV NORTHERN LIGHTS // LCO2`, chuyển động bập bềnh theo sóng (heave/roll/pitch) và vệt bọt sóng động.
3. **Giàn Phân phối & Giếng Bơm Lưu trữ CO2 Dưới Đáy Biển (`Subsea CO2 Injection Manifold`):** Gồm 2 bình tích áp, cánh tay nạp đông lạnh (cryogenic loading arm) khớp nối trực tiếp vào tàu với 3 hạt dòng chảy phát sáng, trục giếng bọc kính cường lực cùng **7 vòng xung áp suất cao (`148 BAR // 1.82 MtCO2/YR`)** đi xuống tầng ngậm nước dưới đáy biển và **3 vòng sóng địa chất** lan tỏa.
4. **Drone Quét Khí Thải Hàng Hải 4 Cánh Quạt tích hợp Quang Phổ Hồng Ngoại IR (`Autonomous Maritime Emissions-Sniffer Drone`):** Bay tuần tra quanh ống khói tàu hàng, cầu cảng điện bờ và tổ hợp H2-CCS, gắn đầu hút Pitot đo khí và gimbal quét song song chùm **Cyan Optical LiDAR + Amber IR Plume Spectrometer** xác nhận **`0.00 PPM`** rò rỉ phát thải.

---

## 5. Giá Trị Đầu Tư & ROI Kỹ Thuật (Business & Engineering ROI)

- **Triệt tiêu 100% rủi ro lệch số giữa API doanh nghiệp và Console trình duyệt:** 3 vector kiểm chứng SHA-256 đồng nhất bit-for-bit trong CI (`.NET 10` xUnit + `Vitest`):
  - DPP 4-Leaf Merkle Root: `3cfd4575a480af263965324ee5552ab46f3b9fc82b26489a539696b3ac4d256c`
  - 5-Origin Benchmark Audit Digest: `c16ecd3c8109861930e27cf5cf342d4b3e00f38be176aedce6c0a4d160aa5ec7`
  - PCAF & Recycled Scrap Quality Audit Digest: `fe4829f42af16d8bf933c1049accd164af3f4982fccb91b2c6e20ac86afca146`
- **Tối ưu hóa chi phí tuân thủ thực tế:** Chuyển từ dữ liệu mặc định sang `PCAF-1` kết hợp `65%` phế liệu tái chế hoặc chuyển sang hành lang `H2-DRI-EAF` + chạy chậm hàng hải `14 kn` (`-48.0%` CO2 nhiên liệu biển) giúp doanh nghiệp tiết kiệm từ **`EUR 470,000+`** ngay trong năm 2026 đến hàng triệu EUR giai đoạn 2026–2034.
- **Sẵn sàng triển khai Production tức thì:** Backend `.NET 10` đóng gói gọn qua `Dockerfile` và `docker-compose.yml` (cổng `5090:8080`, tích hợp `/health` check) song song với bản tĩnh tối ưu tải nhanh triển khai qua GitHub Actions lên GitHub Pages.
