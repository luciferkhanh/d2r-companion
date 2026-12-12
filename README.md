# D2R Đồng hành

**Tra item Diablo II: Resurrected mà không cần Alt-Tab.** Trỏ chuột vào món đồ, bấm **F8**: một ô nhỏ ở góc màn hình cho biết món đó là gì, chỉ số so với mức tối đa, nên **GIỮ / CÂN NHẮC / BỎ**, ép được runeword nào, và (khi chơi online) giá trade ước lượng.

*English below.*

- Windows 10/11 64-bit, chạy offline, miễn phí, mã nguồn mở (GPL-3.0).
- Hỗ trợ **patch 3.4 (Ladder Season 16)**, kể cả Reign of the Warlock.
- Chế độ chơi: Offline, Online – Ladder, Online – Non-ladder.
- Tiếng Việt và English.

> App **chỉ chụp màn hình và đọc chữ** trên bảng thông tin món đồ. Không đọc bộ nhớ game, không chèn code, không sửa file game, không tự thao tác thay bạn, không gửi dữ liệu đi đâu.

## Tính năng

| Phần | Nội dung |
| --- | --- |
| Ô kết quả (F8) | Tên, loại, base; từng chỉ số so với min–max kèm %; GIỮ / CÂN NHẮC / BỎ và lý do; runeword ép được cho base có lỗ; giá trade (online) |
| Thư viện | Runeword, unique, set, rune; mỗi runeword có danh sách phôi xếp từ kém tới tốt |
| Build | 18 build cho 8 class: skill và stat theo level, đồ đầu game và endgame, lính đánh thuê |
| Hướng dẫn | 27 quest Act 1–5, quest ẩn, Cow Level, Pandemonium, Terror Zone, Herald, công thức Cube, cách đánh 14 boss |
| Giá trade | Bảng giá rune, unique, set, base và luật định giá charm/jewel; tự sửa ngay trong app |

## Cài đặt

1. Tải file `D2R-Dong-hanh-<phiên bản>-win-x64.zip` ở mục **[Releases](../../releases)**.
2. Giải nén vào một thư mục cố định rồi mở `D2R Dong hanh.exe`. Nếu SmartScreen cảnh báo (app chưa ký số): **More info → Run anyway**.
3. Trong game: **Options → Video → Window Mode: Windowed (Borderless)**, ngôn ngữ **English**. Khuyên dùng 2560 × 1440.
4. Trong app: tab **Cài đặt** → chọn chế độ chơi và ngôn ngữ → **Lưu**.

Hướng dẫn đầy đủ: [docs/HUONG-DAN.md](docs/HUONG-DAN.md).

## Lưu ý

- **Chơi online là tự chịu rủi ro.** Blizzard không chấp thuận chính thức phần mềm bên thứ ba nào. Cách chỉ đọc màn hình có rủi ro thấp nhưng không bằng 0.
- Đánh giá đồ, build, hướng dẫn và giá trade là **tham khảo**, tổng hợp từ dữ liệu game và các nguồn cộng đồng (Maxroll, diablo2.io, Icy Veins, Traderie, Fextralife). Giá trade thay đổi theo tuần, hãy kiểm tra lại trước khi trade món đắt.
- App không kèm hình ảnh của game. Muốn có hình item, bạn tự nạp từ bản game trên máy (xem hướng dẫn, mục 5).

## Báo lỗi và góp ý

- Mở một **[Issue](../../issues)** hoặc gửi email **Luciferkhanh@gmail.com**.
- Khi app đọc sai: chuột phải biểu tượng ở khay → **Lưu ảnh lần tra vừa rồi**, gửi ảnh đó kèm độ phân giải màn hình và phiên bản app.
- Góp giá trade: gửi tên món, Ladder/Non-ladder, giá và nguồn. Bảng giá nằm ở [src/data/prices.json](src/data/prices.json).

## Cho người phát triển

Cần Node.js 20+.

```bash
npm install
npm test        # chạy toàn bộ test (gồm ảnh tooltip mẫu)
npm start       # chạy app
npm run dist    # đóng gói zip cho Windows x64
```

Cấu trúc chính: `src/core` (đọc tooltip, so khớp, đánh giá, giá trade), `src/vision` (tìm khung tooltip, OCR), `src/app` (Electron), `src/ui` (giao diện), `src/data` (build, hướng dẫn, bảng giá), `data/build` (dữ liệu item dựng từ file game). Chi tiết ở [docs/HUONG-DAN.md](docs/HUONG-DAN.md), mục 7–8.

Nhận đóng góp qua Pull Request. Nguyên tắc cố định: app chỉ chụp màn hình và đọc chữ; mọi đề xuất đọc bộ nhớ game, chèn code hay sửa file game sẽ không được nhận.

## Giấy phép và ghi công

- Mã nguồn: **GNU GPL-3.0** ([LICENSE](LICENSE)). Bạn được dùng, sửa và chia sẻ; bản sửa đổi phát hành lại cũng phải mở mã nguồn theo GPL-3.0 và giữ ghi công.
- Dữ liệu item dựng từ [blizzhackers/d2data](https://github.com/blizzhackers/d2data). Đọc chữ bằng [Tesseract.js](https://github.com/naptha/tesseract.js). Font Be Vietnam Pro, Oswald, JetBrains Mono theo giấy phép SIL Open Font License.
- Diablo, Diablo II: Resurrected cùng tên và hình ảnh vật phẩm là tài sản của Blizzard Entertainment. D2R Đồng hành là app của người hâm mộ, không liên kết với Blizzard và không được Blizzard xác nhận.

---

## English

**Look up Diablo II: Resurrected items without Alt-Tabbing.** Hover an item and press **F8**: a small card in the screen corner shows what it is, each stat against its max roll, a **KEEP / CONSIDER / DROP** verdict, the runewords a socketed base can make, and (online) an estimated trade value.

- Windows 10/11 64-bit, works offline, free and open source (GPL-3.0).
- Supports **patch 3.4 (Ladder Season 16)**, including Reign of the Warlock.
- Game modes: Offline, Online Ladder, Online Non-ladder. Vietnamese and English UI.
- The app **only captures the screen and reads the tooltip text**. It never reads game memory, injects code, modifies game files, automates input or sends data anywhere.

**Install:** download the zip from **[Releases](../../releases)**, extract it and run `D2R Dong hanh.exe` (SmartScreen: More info → Run anyway). In game set **Window Mode: Windowed (Borderless)** and language **English**; 2560 × 1440 recommended. In the app, open **Settings**, pick your game mode and language, then Save.

**Note:** Blizzard does not officially approve any third-party software, so using it online is at your own account risk. Verdicts, builds, guides and prices are reference only. No game art is bundled; you can import item icons from your own game install.

**Feedback:** open an [Issue](../../issues) or email Luciferkhanh@gmail.com. Pull requests are welcome; changes that read game memory, inject code or modify game files will not be accepted.

Diablo and Diablo II: Resurrected are trademarks of Blizzard Entertainment. This is a fan project, not affiliated with or endorsed by Blizzard.
