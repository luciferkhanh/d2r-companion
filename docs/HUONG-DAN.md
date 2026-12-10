# D2R Đồng hành – Hướng dẫn

## Cập nhật dữ liệu game (làm khi game có patch mới)

App đi kèm sẵn dữ liệu item của D2R (bản dựng từ kho d2data, cập nhật 11/2026, đã có Reign of the Warlock). Khi game có patch mới, làm các bước sau để dữ liệu khớp đúng bản game trên máy:

1. Tải **CascView** (Ladik's CASC Viewer) tại zezula.net, giải nén, chạy `CascView.exe`.
2. Chọn **Open Storage** → trỏ tới thư mục cài Diablo II Resurrected (thư mục có file `.build.info`).
3. Trong cây thư mục bên trái, mở `data:data` → `global` → `excel`. Chọn các file sau, bấm **Extract**:
   `UniqueItems.txt`, `SetItems.txt`, `Runes.txt`, `Armor.txt`, `Weapons.txt`, `Misc.txt`, `ItemTypes.txt`, `ItemStatCost.txt`, `Properties.txt`, `MagicPrefix.txt`, `MagicSuffix.txt`
4. Mở `data:data` → `local` → `lng` → `strings`. Extract `item-names.json`, `item-runes.json`, `item-modifiers.json`.
5. Chép tất cả vào thư mục `data/raw/` của app (giữ hay bỏ thư mục con đều được).
6. Chạy `npm run build-data`. Màn hình in số lượng; bình thường khoảng 420+ unique, 99 runeword.
