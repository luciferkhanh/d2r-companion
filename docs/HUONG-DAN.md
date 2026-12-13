# D2R Companion – Hướng dẫn sử dụng

*English: [USER-GUIDE.md](USER-GUIDE.md).*

App chạy nền trên Windows. Trong game, trỏ chuột vào một món đồ cho hiện bảng thông tin, rồi bấm **F8**: một ô nhỏ hiện ở góc màn hình cho biết món đó là gì, chỉ số so với mức tối đa, nên **GIỮ / CÂN NHẮC / BỎ**, và ép được runeword nào.

App chỉ chụp màn hình và đọc chữ. Nó không đọc bộ nhớ game, không chèn gì vào game, không sửa file game.

## 1. Cài đặt

1. Giải nén file `D2R-Companion-<phiên bản>-win-x64.zip` vào một thư mục cố định, ví dụ `D:\Apps\D2R Companion\`.
2. Mở `D2R Companion.exe`. Lần đầu Windows có thể hiện cảnh báo SmartScreen (vì app chưa được ký số): bấm **More info → Run anyway**.
3. Cửa sổ Thư viện hiện ra, và một biểu tượng nhỏ xuất hiện ở khay hệ thống (góc phải thanh taskbar). Đóng cửa sổ thì app vẫn chạy ở khay; muốn tắt hẳn thì chuột phải biểu tượng → **Thoát**.
4. (Tùy chọn) Tạo shortcut ra Desktop: chuột phải file `.exe` → **Send to → Desktop**.

5. Giao diện mặc định là tiếng Anh. Muốn dùng tiếng Việt: tab **Settings** → **Language** → **Tiếng Việt** → **Save**. Các tên nút trong hướng dẫn này là tên ở giao diện tiếng Việt.

Từ bản 0.7.0 app đổi tên từ "D2R Đồng hành" thành **D2R Companion**. Lần đầu mở bản mới, app tự chép cài đặt, bảng giá đã sửa và hình item từ bản cũ sang.

## 2. Chỉnh game cho đúng

- **Options → Video → Window Mode: Windowed (Borderless)**. Ở chế độ Fullscreen, ô kết quả không nổi lên trên game được.
- Ngôn ngữ game: **English**.
- Độ phân giải: app được chỉnh cho 2560 × 1440. Độ phân giải khác vẫn chạy nhưng có thể đọc kém hơn.

## 3. Dùng trong game

1. Trỏ chuột vào món đồ (trong túi, rương, hoặc dưới đất khi giữ Alt) cho bảng thông tin hiện ra.
2. Bấm **F8**.
3. Ô kết quả hiện ở góc trên phải, tự ẩn sau 8 giây. Muốn ẩn ngay thì bấm **Esc** (trong lúc ô đang hiện, Esc chỉ dùng để tắt ô).

Ý nghĩa nhãn:

| Nhãn | Nghĩa |
| --- | --- |
| GIỮ | Đồ tốt hoặc base tốt cho runeword mạnh |
| CÂN NHẮC | Dùng được tùy build, hoặc cần xem kỹ chỉ số |
| BỎ | Không đáng giữ |
| KHÔNG CHẮC | App đọc chữ chưa chắc. Bấm **Tìm tay** để tra trong Thư viện |

Thanh vàng cạnh mỗi chỉ số cho biết chỉ số đó đạt bao nhiêu % so với mức tối đa của món đồ.

## 4. Thư viện và cài đặt

- **Thư viện**: gõ tên runeword, unique, set hoặc rune (gõ `ber` sẽ ra các runeword dùng rune Ber). Bấm vào một dòng để xem chi tiết.
- **Cài đặt**: đổi phím tắt (bấm vào ô rồi nhấn phím muốn dùng), vị trí ô kết quả, độ đậm, thời gian tự ẩn. Bấm **Lưu**. Nếu phím đã bị chương trình khác giữ, app báo lỗi và giữ phím cũ.

## 4b. Build và Giới thiệu

- **Build**: 18 hướng dẫn build cho 8 class (kể cả Warlock), mỗi build có cộng điểm skill cuối cùng, cộng điểm theo level, cộng điểm stat, đồ giai đoạn đầu và endgame (runeword kèm rune, unique kèm base), lính đánh thuê. Lọc theo class bằng các nút trên cùng. Nội dung tham khảo cho patch 3.4; build Warlock theo Icy Veins (patch 3.2).
- **Giới thiệu**: phiên bản app, bản game được hỗ trợ, email liên hệ, thông tin ủng hộ (bấm **Chép** để chép số tài khoản). Email và thông tin ủng hộ sửa trong `src/data/about.json`.

- **Hướng dẫn**: 27 quest của 5 Act (cách làm và phần thưởng, đánh dấu các phần thưởng vĩnh viễn như +skill, +stat, +máu, +kháng), các bí mật và sự kiện (Cow Level, Pandemonium/Uber Tristram, Diablo Clone khi chơi offline, Token of Absolution, Terror Zone, Herald, Worldstone Shard, Colossal Ancients, công thức đục lỗ và nâng rune bằng Cube) và cách đánh 14 boss. Lọc theo nhóm bằng các nút trên cùng hoặc gõ tên vào ô tìm kiếm.

- **Chế độ chơi** (trong Cài đặt): Offline, Online – Ladder hoặc Online – Non-ladder. Ở Non-ladder, runeword đang là ladder-only bị làm mờ, gắn nhãn "chỉ Ladder" và không dùng để chấm điểm đồ. Ở chế độ online, tab Hướng dẫn hiện nội dung riêng cho online (Diablo Clone, Terror Zone, Pandemonium, giá trị trade). Lưu ý: app chỉ chụp màn hình và đọc chữ, nhưng Blizzard không chấp thuận chính thức phần mềm bên thứ ba nào, nên dùng khi chơi online là tự chịu rủi ro về tài khoản.

- **Giá trade** (chỉ dùng ở chế độ online): ô kết quả hiện thêm dòng "Giá trade", ví dụ "7–12 Ist · Ladder · 2026-12-12". Với unique/set, khoảng giá thu hẹp theo % roll của món đồ. Nếu món đó có giá từ 1 Ist trở lên mà app đang chấm "Bỏ", app đổi thành "Cân nhắc" để bạn giữ lại trade. Khi bảng giá cũ hơn 45 ngày, app ghi thêm "giá đã cũ".
- **Cập nhật bảng giá**: mở tab **Giá trade**, sửa số trong cột Non-ladder/Ladder (đơn vị Ist; "thường" là giá hay gặp, "đẹp" là giá món roll cao, có thể bỏ trống), bấm **+ Thêm dòng** để thêm món mới (tên gõ đúng như trong game; base thì điền số lỗ và tick Eth nếu cần), rồi bấm **Lưu bảng giá**. Ngày cập nhật tự đổi thành hôm nay. Bảng đã sửa nằm ở `%APPDATA%\D2R Companion\prices.json`, cập nhật app không làm mất. Bấm **Khôi phục bảng gốc** để quay về bảng có sẵn.
- **Charm và jewel** được định giá theo luật (dòng có nhãn CHARM/JEWEL trong tab Giá trade): món magic/rare cùng loại có đủ các dòng chỉ số ở mức ghi thì nhận giá của luật đó, ví dụ Small Charm có +3 Maximum Damage, +20 Attack Rating, +20 Life. Bạn sửa được tên và giá của luật; muốn đổi điều kiện thì nhờ Claude sửa file bảng giá. Charm/jewel không khớp luật nào và các món rare khác thì chưa có giá.
- Khi cập nhật app mà bảng giá gốc có dòng mới, app tự thêm các dòng đó vào bảng bạn đã sửa và giữ nguyên các dòng bạn đã chỉnh.

## 5. Nạp hình ảnh item (làm một lần)

App không kèm sẵn hình của game (hình thuộc bản quyền Blizzard). App lấy hình từ chính bản game trên máy, và hình chỉ lưu trên máy này.

1. Mở CascView, **Open Storage** → thư mục cài D2R (có file `.build.info`).
2. Trong cây bên trái mở `data` → `data` → `hd` → `global` → `ui`, chuột phải thư mục **`items`** → **Extract**, chọn một thư mục trống (ví dụ `Desktop\D2R-hinh`).
3. Mở `data` → `data` → `hd` → `items`, chọn file **`items.json`** → **Extract** vào cùng thư mục đó.
4. Trong app: tab **Cài đặt** → **Nạp hình từ game** → chọn thư mục `D2R-hinh`. Chờ vài chục giây.

Sau đó hình hiện trong Thư viện (rune, unique, set, các phôi runeword) và trong ô kết quả khi bấm phím tắt.

## 6. Khi có vấn đề

| Hiện tượng | Cách xử lý |
| --- | --- |
| Bấm F8 không thấy gì | Kiểm tra game đang ở Borderless; kiểm tra app còn ở khay hệ thống |
| “Không thấy item dưới con trỏ” | Bảng thông tin phải đang hiện khi bấm F8; thử lại khi bảng đã hiện hẳn |
| Hay ra “KHÔNG CHẮC” hoặc đọc sai | Chụp màn hình (PrintScreen) lúc bảng đang hiện và gửi lại để chỉnh |
| SmartScreen chặn | More info → Run anyway |

## 7. Cập nhật dữ liệu game (khi game có patch mới)

App đi kèm dữ liệu item dựng từ kho d2data (cập nhật 11/2026, đã có Reign of the Warlock). Khi game có patch, có thể nạp lại dữ liệu từ chính bản game trên máy:

1. Tải **CascView** (Ladik's CASC Viewer) tại zezula.net, giải nén, chạy `CascView.exe`.
2. **Open Storage** → trỏ tới thư mục cài Diablo II Resurrected (thư mục có file `.build.info`).
3. Mở `data:data` → `global` → `excel`, chọn và **Extract**: `UniqueItems.txt`, `SetItems.txt`, `Runes.txt`, `Armor.txt`, `Weapons.txt`, `Misc.txt`, `ItemTypes.txt`, `ItemStatCost.txt`, `Properties.txt`, `MagicPrefix.txt`, `MagicSuffix.txt`.
4. Mở `data:data` → `local` → `lng` → `strings`, **Extract**: `item-names.json`, `item-runes.json`, `item-modifiers.json`.
5. Gửi các file này lại để dựng bản dữ liệu mới (hoặc, nếu có Node.js: chép vào `data/raw/` của mã nguồn rồi chạy `npm run build-data`).

## 8. Cho người phát triển

```bash
npm install
npm test                 # 100+ test, gồm cả ảnh tooltip mẫu
npm start                # chạy app (Electron)
npm run build-data       # data/raw → data/build
node scripts/rules/make-rules.js         # dựng lại rules/rules.json
node scripts/fixtures/make-synthetic.js  # vẽ lại ảnh tooltip mẫu
npm run dist             # đóng gói zip cho Windows x64
npm run dist:installer   # bộ cài NSIS (chạy trên Windows)
```

Thêm ảnh tooltip thật: chép PNG vào `tests/fixtures/screens/` và thêm một mục vào `expected.json` (`cursor`, `box`, `quality`, `name`, `verdict`). Test sẽ tự chạy trên ảnh đó.
