# App đồng hành Diablo II: Resurrected: bối cảnh dự án

Tài liệu tổng hợp những gì đã bàn và chốt (cập nhật 10/12/2026). Dùng làm kiến thức nền cho Project.

## 1. Người dùng và mục đích

- Khanh chơi Diablo II: Resurrected **offline (single player)** trên PC Windows.
- Việc khiến anh phải Alt-Tab ra khỏi game nhiều nhất là **tra item**.
- Mục đích: nhặt đồ, trỏ chuột vào, bấm phím là biết ngay món đó là gì, tốt hay không, nên giữ hay bỏ, ép được runeword gì.

## 2. Các quyết định đã chốt

| Chủ đề | Quyết định |
| --- | --- |
| Cách đánh giá | **A trước:** đánh giá chung kiểu loot filter, chưa xét char. **B sau:** đánh giá theo char đang chơi, làm thành lớp bổ sung trên nền A |
| Công nghệ | App desktop **Electron** (giao diện HTML/CSS), đọc chữ bằng **Tesseract**, chạy hoàn toàn offline |
| Cách app "thấy" item | **Chụp màn hình rồi đọc chữ trên tooltip.** Tuyệt đối không đọc bộ nhớ game, không chèn code, không sửa file game (tránh rủi ro khóa tài khoản Battle.net) |
| Cách kích hoạt | Trỏ vào item rồi bấm **phím tắt** (mặc định F8). Không tự phát hiện lúc hover vì quá khó làm ổn định |
| Hiển thị | Ô nổi ở **góc màn hình** (không chạy theo con trỏ để khỏi che tooltip). Game phải chạy **Windowed hoặc Borderless** |
| Ladder / non-ladder | Chơi single player nên **mọi runeword đều ép được**. "Ladder-only" chỉ là ghi chú, không phải điều kiện lọc |
| Kết luận | 3 mức: **Giữ / Cân nhắc / Bỏ**, kèm 1 dòng lý do |
| AI | Sau này thêm nút phụ "Hỏi AI": gửi ảnh tooltip cho Claude khi app đọc không ra hoặc khó đánh giá |

## 3. Phương án đã cân nhắc

| Phương án | Được | Mất | Kết luận |
| --- | --- | --- | --- |
| 1. Electron + Tesseract | Giao diện HTML dễ làm đẹp, offline, miễn phí | Bản cài ~150 MB; font tooltip cách điệu nên phải tinh chỉnh đọc chữ | **Chọn** |
| 2. Python (PyQt + Tesseract) | Nhẹ, xử lý ảnh mạnh | Giao diện khó làm đẹp | Không chọn |
| 3. Gửi ảnh cho AI | Đọc gần như không sai | Cần mạng, API key, tốn phí, 2–4 giây | Thêm sau làm nút phụ |
| Đọc bộ nhớ game | Chính xác tuyệt đối | Rủi ro khóa tài khoản | Loại |

## 4. Phạm vi bản đầu

**Làm:**

- Nhận diện item: loại (unique, set, rune, base trắng/xám, magic, rare, craft), tên, base.
- Hiện từng chỉ số biến thiên so với khoảng min–max của game, kèm % so với mức tối đa.
- Kết luận Giữ / Cân nhắc / Bỏ.
- Base có lỗ (hoặc đục lỗ được): liệt kê runeword ép được theo loại đồ và số lỗ.
- Tab thư viện: tìm runeword theo tên, rune, loại base; tìm unique/set.
- Ô tìm tay khi đọc chữ hỏng.

**Chưa làm:** đánh giá theo char, hướng dẫn build và cộng điểm, tự phát hiện hover, giá trade trực tuyến.

**Coi là thất bại nếu:** app đụng vào bộ nhớ game; bấm phím mà quá ~1 giây mới ra kết quả; app phán chắc nịch trong khi đọc sai (đọc không chắc thì phải nói rõ là không chắc).

## 5. Luồng tra item

1. Bấm F8: chụp vùng quanh con trỏ.
2. Tìm khung tooltip (nền tối, có viền) và cắt riêng khung đó.
3. Phóng to, tách nền, chạy Tesseract. Màu dòng tên cho biết loại: vàng sẫm = unique, xanh lá = set, vàng = rare, xanh dương = magic, cam = rune/craft, trắng/xám = base.
4. So khớp gần đúng tên và chỉ số với dữ liệu game, để chịu được lỗi đọc chữ nhỏ.
5. Hiện ô kết quả; tự ẩn sau vài giây hoặc khi bấm Esc.

## 6. Nguồn dữ liệu

- **Dữ liệu gốc lấy từ file game (nguồn chính xác nhất):** dùng CascView giải nén các bảng `.txt` trong thư mục cài D2R: `UniqueItems`, `SetItems`, `Runes`, `Armor`, `Weapons`, `Misc`, `ItemStatCost`, `Properties`, `MagicPrefix`, `MagicSuffix`. Viết script chuyển sang JSON để đóng gói cùng app. Mỗi lần game cập nhật thì giải nén lại.
- **JSON dựng sẵn trên GitHub** (vd. blizzhackers/d2data): đỡ công nhưng phải kiểm tra đã cập nhật tới patch nào.
- **Quy tắc đánh giá** (`rules.json`, viết tay, ghi rõ áp dụng cho patch nào), lấy từ:
  - **Maxroll.gg (D2R)**: build, tier list, đồ nên giữ. Nguồn chính.
  - **diablo2.io**: kho item và giá trade.
  - **Reddit r/diablo2, D2JSP**: chỉ để kiểm tra chéo.
- **YouTube**: dùng để học build và meta, không làm nguồn dữ liệu.
- **Không dùng** Arreat Summit hay blog đời 2021 làm nguồn: đã lỗi thời.

## 7. Bối cảnh phiên bản game (tới 12/2026)

- Tháng 2/2026: DLC **Reign of the Warlock** (patch 3.0) thêm class **Warlock**, 5 runeword ladder-only mới (Authority, Coven, Void, Vigilance, Ritual) và bộ lọc đồ có sẵn trong game.
- Tháng 8/2026: **patch 3.3** (Ladder Season 15) buff vài unique (Bloodletter, The Battlebranch, Rogue's Bow, Blinkbat's Form, Angelic Raiment) và chuyển 8 runeword ladder-only sang non-ladder.
- Dữ liệu app phải khớp bản game Khanh đang cài, nên luôn ưu tiên file game.

## 8. Giao diện

- Tiếng Việt; tên item giữ nguyên như trong game.
- Theme tối, font Be Vietnam Pro / Oswald / JetBrains Mono.
- Ô nổi: tên theo màu chất lượng, nhãn Giữ / Cân nhắc / Bỏ, bảng chỉ số có thanh min–max, danh sách runeword (nếu là base).
- Cửa sổ chính: tab Thư viện (runeword, unique, set, rune) và tab Cài đặt (phím tắt, vị trí và độ trong suốt của ô nổi).

## 9. Lộ trình

1. **Tra item**: bản đầu, theo tài liệu này.
2. **Hỏi AI**: nút gửi ảnh cho Claude khi app đọc không ra.
3. **Theo char**: khai báo char, chấm item theo build đang chơi.
4. **Build và điểm**: hướng dẫn build, cộng stat/skill.

## 10. Câu hỏi còn mở

- Khanh chơi D2R bằng ngôn ngữ nào (tiếng Anh hay ngôn ngữ khác)? Câu này quyết định cấu hình Tesseract và cách khớp tên item.
- Độ phân giải màn hình và chế độ hiển thị đang dùng?

## 11. Bước tiếp theo

1. Trả lời 2 câu hỏi còn mở.
2. Duyệt thiết kế.
3. Lập kế hoạch triển khai từng bước, rồi làm Giai đoạn 1.
