# D2R Companion

**Look up Diablo II: Resurrected items without Alt-Tabbing.** Hover an item and press **F8**: a small card in the corner of the screen shows what it is, each stat against its max roll, a **KEEP / CONSIDER / DROP** verdict, the runewords a socketed base can make, and (online) an estimated trade value.

*Tiếng Việt: [xem bên dưới](#tiếng-việt).*

- Windows 10/11 64-bit, works offline, free and open source (GPL-3.0).
- Supports **patch 3.4 (Ladder Season 16)**, including Reign of the Warlock.
- Game modes: Offline, Online – Ladder, Online – Non-ladder.
- English UI by default; Vietnamese available in Settings.

> The app **only captures the screen and reads the text** of the item tooltip. It never reads game memory, injects code, modifies game files, automates input or sends data anywhere.

## Features

| Part | What it does |
| --- | --- |
| Result card (F8) | Name, quality, base; each variable stat vs its min–max with %; KEEP / CONSIDER / DROP with a reason; runewords for socketed bases; trade value (online) |
| Library | Runewords, uniques, sets, runes; every runeword lists the bases it fits, weakest to best |
| Builds | 18 builds for 8 classes: skills and stats by level, early and endgame gear, mercenary |
| Guides | 27 Act 1–5 quests, hidden quests, Cow Level, Pandemonium, Terror Zones, Heralds, Cube recipes, tactics for 14 bosses |
| Trade prices | Price table for runes, uniques, sets, bases, plus charm/jewel affix rules; editable in the app |

## Install

1. Download `D2R-Companion-<version>-win-x64.zip` from **[Releases](../../releases)**.
2. Extract it to a permanent folder and run `D2R Companion.exe`. If SmartScreen warns you (the app is not code-signed): **More info → Run anyway**.
3. In game: **Options → Video → Window Mode: Windowed (Borderless)**, game language **English**. 2560 × 1440 recommended.
4. In the app: **Settings** → pick your game mode (and language) → **Save**.

Full guide: [docs/USER-GUIDE.md](docs/USER-GUIDE.md).

## Good to know

- **Online use is at your own risk.** Blizzard does not officially approve any third-party software. Screen reading only is low risk, but not zero.
- Verdicts, builds, guides and trade prices are **for reference**, compiled from game data and community sources (Maxroll, diablo2.io, Icy Veins, Traderie, Fextralife). Prices move every week; double-check before an expensive trade.
- No game art is bundled. To see item icons, import them from your own game install (user guide, section 5).

## Bug reports and feedback

- Open an **[Issue](../../issues)** or email **Luciferkhanh@gmail.com**.
- When the app misreads an item: right-click the tray icon → **Save last lookup image**, and send that image with your screen resolution and app version.
- Price updates: send the item, Ladder/Non-ladder, the price and your source. The table lives in [src/data/prices.json](src/data/prices.json).

## Support the project

D2R Companion is free. If it saves you some Alt-Tabs and you'd like to support updates, you can buy me a coffee on **[Ko-fi](https://ko-fi.com/luciferkhanh)** (card or PayPal, from any country). Thank you!

## For developers

Requires Node.js 20+.

```bash
npm install
npm test        # full test suite (includes sample tooltip screenshots)
npm start       # run the app
npm run dist    # build the Windows x64 zip
```

Layout: `src/core` (tooltip parsing, matching, evaluation, trade prices), `src/vision` (tooltip detection, OCR), `src/app` (Electron), `src/ui` (interface), `src/data` (builds, guides, price table), `data/build` (item data built from game files). More in [docs/USER-GUIDE.md](docs/USER-GUIDE.md), sections 7–8.

Pull requests are welcome. One fixed rule: the app only captures the screen and reads text; anything that reads game memory, injects code or modifies game files will not be accepted.

## License and credits

- Code: **GNU GPL-3.0** ([LICENSE](LICENSE)). You may use, modify and share it; redistributed modifications must stay open source under GPL-3.0 and keep the credits.
- Item data built from [blizzhackers/d2data](https://github.com/blizzhackers/d2data). OCR by [Tesseract.js](https://github.com/naptha/tesseract.js). Fonts Be Vietnam Pro, Oswald and JetBrains Mono under the SIL Open Font License.
- Diablo, Diablo II: Resurrected and their item names and images are property of Blizzard Entertainment. D2R Companion is a fan project, not affiliated with or endorsed by Blizzard.

---

## Tiếng Việt

**Tra item Diablo II: Resurrected mà không cần Alt-Tab.** Trỏ chuột vào món đồ, bấm **F8**: một ô nhỏ ở góc màn hình cho biết món đó là gì, chỉ số so với mức tối đa, nên **GIỮ / CÂN NHẮC / BỎ**, ép được runeword nào, và (khi chơi online) giá trade ước lượng.

- Windows 10/11 64-bit, chạy offline, miễn phí, mã nguồn mở (GPL-3.0).
- Hỗ trợ **patch 3.4 (Ladder Season 16)**, kể cả Reign of the Warlock.
- Chế độ chơi: Offline, Online – Ladder, Online – Non-ladder.
- Giao diện mặc định tiếng Anh; chọn **Tiếng Việt** trong Settings → Language.
- App **chỉ chụp màn hình và đọc chữ** trên bảng thông tin món đồ. Không đọc bộ nhớ game, không chèn code, không sửa file game, không tự thao tác thay bạn, không gửi dữ liệu đi đâu.

**Cài đặt:** tải `D2R-Companion-<phiên bản>-win-x64.zip` ở mục **[Releases](../../releases)**, giải nén rồi mở `D2R Companion.exe` (nếu SmartScreen cảnh báo: More info → Run anyway). Trong game chỉnh **Window Mode: Windowed (Borderless)** và ngôn ngữ **English**; khuyên dùng 2560 × 1440. Trong app vào **Settings**, chọn chế độ chơi và ngôn ngữ rồi **Save**. Hướng dẫn đầy đủ: [docs/HUONG-DAN.md](docs/HUONG-DAN.md).

**Lưu ý:** Blizzard không chấp thuận chính thức phần mềm bên thứ ba nào, nên chơi online là tự chịu rủi ro. Đánh giá đồ, build, hướng dẫn và giá trade chỉ để tham khảo. App không kèm hình ảnh của game; muốn có hình item thì tự nạp từ bản game trên máy.

**Ủng hộ:** app miễn phí. Nếu thấy có ích, bạn có thể ủng hộ qua **[Ko-fi](https://ko-fi.com/luciferkhanh)** hoặc chuyển khoản trong nước (thông tin trong tab About của app).

**Báo lỗi, góp ý:** mở [Issue](../../issues) hoặc gửi email Luciferkhanh@gmail.com, kèm ảnh lưu bằng **Save last lookup image** (chuột phải biểu tượng ở khay), độ phân giải màn hình và phiên bản app.

Diablo và Diablo II: Resurrected là tài sản của Blizzard Entertainment. D2R Companion là app của người hâm mộ, không liên kết với Blizzard và không được Blizzard xác nhận.
