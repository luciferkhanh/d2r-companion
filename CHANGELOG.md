# Changelog

*Tiếng Việt: [xem bên dưới](#nhật-ký-thay-đổi).*

## 0.8.10 – 2027-01-02

- Fix: grey item names (socketed or ethereal bases, e.g. a 3-socket Flail) were read correctly but with low OCR confidence and thrown away, so the first stat line was taken as the name. The top line is now kept when it looks like a name.

## 0.8.9 – 2027-01-01

- Fix: Hellwarden's Will (Reign of the Warlock unique) was missing by name — the game-data dump lists it as "Unique Warlock Helm". Without a name, the verdict depended on how the OCR read the numbers that time, so the same helm came out as keep one time and drop the next.
- The game's slashed zero Ø, which the OCR returns as Q, @, O or two or three of them ("+2Q%", "+2QO@%"), is read as zeros; for uniques and sets the reading that fits the item's real range is used (+200% Enhanced Defense, not +2%).
- "+4 to Mana after each Kill" is no longer mistaken for a skill line, and "-x% to Enemy Magic / Physical Resistance" lines are no longer shown as Fire / Lightning (the game table copies the wrong tooltip there).
- A unique or set item that a build in the Builds tab uses says so on the card and is a keep.

## 0.8.8 – 2026-12-25

- Fix: a socket line garbled by the OCR ("SeckeTeED (3)") was missed, so a 3-socket base was treated as unsocketed and offered 2-socket runewords (Stealth). The line is now matched loosely, and only runewords with exactly that many sockets are listed.
- Superior bases say "Superior" on the card.

## 0.8.7 – 2026-12-24

- Fix: a tooltip cut off by the edge of the screen or game window (its left or right border missing) is now found. Before, the app read the wrong area and showed a junk name with no stats.
- A single top-roll skill line (+3 to a skill tab, +2 class skills, +1 all skills) is enough to keep jewellery; "+3 to Cold Skills" points to cold builds (Blizzard Sorceress) first.

## 0.8.6 – 2026-12-21

- Rare and crafted names garbled by the ⊕-shaped O are put right from the game's RarePrefix/RareSuffix word lists ("Deem TALISMAN" → Doom Talisman, "STeME FINGER" → Stone Finger).

## 0.8.5 – 2026-12-21

- Rings and amulets are now known bases, so rare/magic jewellery is identified (a rare ring named "Stone Finger" was "not sure" before).
- Every item is rated stat by stat (great / good / weak), even when its name can't be read; the verdict then comes from the stats and says the name is unclear.
- Jewellery, charms and jewels are graded against the highest roll the game allows on that item (from MagicPrefix/MagicSuffix.txt): a Grand Charm with All Resistances +13 (max 15) is now a keep.
- New "Suits" line: which classes, play styles (caster, melee, fire, cold…) and builds from the Builds tab the stats fit, e.g. +2 Sorceress skills and FCR → Blizzard / Lightning / Fire Sorceress.
- Stat lines read better: "+I3" and "#23%" are fixed, class skills and single skills are told apart, and lines with a garbled O ("Pe1seN LENGTH…") are matched loosely.
- If a name colour is misread as white but line two is a base, the item is treated as rare instead of an unknown base.

## 0.8.4 – 2026-12-18

- Rune upgrades: the Guides tab lists all 32 Horadric Cube rune recipes (El → Zod, from the game's CubeMain.txt), and each rune in the Library shows what it is made from, what it upgrades to, and what one costs in lower runes and gems (e.g. 1 Ber = 4 Lo + 2 Flawless Topaz + 1 Flawless Amethyst).

## 0.8.3 – 2026-12-18

- Fix: a runeword whose name the OCR mangles (Lore read as "LeRrRE") is now named from its rune line ('OrtSol'), matched only against runewords that fit the base and socket count.

## 0.8.2 – 2026-12-18

- Library: each runeword now shows its stats and the bonuses its runes add for each item type it fits (weapon, helm/armor, shield), from the game's Runes.txt and Gems.txt. Unique and set lines read better too (chance-to-cast, charges, per-level stats, skill tabs).
- Name matching treats letters the OCR often reads in place of the game's ⊕-shaped O (e, c, d, @, 0…) as near misses.
- "Save last lookup image" no longer draws a circle on the tooltip (it changed what the OCR read when replaying a bug report); the cursor position is in the file name.

## 0.8.1 – 2026-12-18

- Fix: runewords whose rune line contains an O (Lore 'OrtSol', Insight, Spirit and any other using Ort, Sol, Ko, Io, Lo, Ohm, Dol, Thul…) could be read as an unknown unique. The game's ⊕-shaped O made the OCR drop that line. The rune line is now kept, and a gold name that matches a runeword is treated as a runeword.
- The mouse cursor sitting on the tooltip's top edge no longer becomes a junk name line.

## 0.8.0 – 2026-12-17

- Much better tooltip detection: the app now finds the tooltip by its thin grey frame, so it works over bright scenes, over inventory and stash art, and in vendor/stash panels. All 7 real screenshots from bug reports are now read correctly and kept as tests.
- Socketed items: the card shows the socket count as **fixed**, lists only runewords that use exactly that many sockets, says so when none fit, and suggests what to put in (weapon, helm, armor, shield). Unsocketed bases show how many sockets they can get.
- Verdicts for socketed bases explain the fixed count, e.g. "3 fixed sockets – no Spirit, but can make Crescent Moon".
- Fixes: "Socketed (I)" is read as 1 socket; junk above a rune name is ignored; magic jewels are recognised even when "J" is read as "[".

## 0.7.1 – 2026-12-13

- Support the project on Ko-fi: button in the About tab, README section and GitHub "Sponsor" button.

## 0.7.0 – 2026-12-13

- Renamed to **D2R Companion** (`D2R Companion.exe`, `D2R-Companion-<version>-win-x64.zip`).
- English is now the default language; Vietnamese stays available in Settings.
- Settings, your edited price table and imported pictures are copied over from the old "D2R Dong hanh" folder on first start.
- English README, user guide and changelog.

## 0.6.0 – 2026-12-12

- Trade price table grows to 61 rows: about 25 more uniques (Shako, SoJ, War Traveler, Herald of Zakarum, Titan's Revenge eth, Andariel's Visage, Raven Frost, BK Ring, Windforce, Tyrael's Might…), two Tal Rasha set items, two 4-socket ethereal bases.
- Charms and jewels priced by affix rules (Small Charm 3/20/20, Grand Charm 10/76/45, Jewel 40/15…).
- Your edited price table receives new built-in rows when you update the app.

## 0.5.0 – 2026-12-12

- Estimated trade value (online modes) on the result card and in the Library; uniques/sets narrow by roll %.
- Trade prices tab to edit, add and delete prices; warning when the table is older than 45 days.

## 0.4.0 – 2026-12-11

- Game mode setting: Offline, Online – Ladder, Online – Non-ladder.
- Non-ladder: ladder-only runewords are dimmed and not used for verdicts.
- Online-specific guide content.

## 0.3.0 – 2026-12-11

- Guides tab: 27 quests, secrets and events, tactics for 14 bosses.
- Patch 3.4 (Ladder Season 16) support.

## 0.2.0 – 2026-12-11

- Builds tab: 18 builds for 8 classes, including Warlock.
- About tab: supported version, contact, support the project.

## 0.1.x – 2026-12-10/11

- First release: press F8 to look up an item; KEEP / CONSIDER / DROP card, stats vs min–max, runewords for socketed bases.
- Runeword/unique/set/rune library with the bases each runeword fits.
- Item pictures imported from your own game install; Vietnamese and English UI.
- Many fixes for real tooltips: normal, rare, socketed vendor items, charms, tall items.

---

## Nhật ký thay đổi

- **0.8.10 (02/01/2027):** sửa lỗi tên màu xám (phôi có lỗ / ethereal, vd. Flail 3 lỗ) bị bỏ vì OCR báo độ tin thấp.
- **0.8.9 (01/01/2027):** nhận ra Hellwarden's Will (unique mới của Reign of the Warlock, dữ liệu gốc ghi tên tạm); đọc đúng số 0 hình Ø (Q, @, QO@…) và chọn cách đọc khớp khoảng chỉ số của món; món unique/set mà build trong app dùng thì ghi rõ và GIỮ.
- **0.8.8 (25/12/2026):** sửa lỗi đọc sai dòng "Socketed (3)" (thành "SeckeTeED (3)") khiến phôi 3 lỗ bị coi là chưa có lỗ và gợi ý runeword 2 lỗ; phôi Superior ghi rõ trên thẻ.
- **0.8.7 (24/12/2026):** tìm được tooltip bị mép màn hình/cửa sổ game cắt mất một cạnh (trước đó ra tên rác, không có chỉ số); dây chuyền/nhẫn có dòng skill roll tối đa (vd. +3 Cold Skills) được GIỮ và gợi ý đúng build băng.
- **0.8.6 (21/12/2026):** tên đồ rare/crafted bị đọc sai chữ O được sửa lại theo bảng tên của game ("Deem TALISMAN" → Doom Talisman).
- **0.8.5 (21/12/2026):** nhận ra nhẫn/dây chuyền rare/magic; chấm từng chỉ số (tốt/khá/yếu) kể cả khi không đọc được tên; charm/jewel/nhẫn chấm theo mức roll tối đa của game (GC all res 13/15 → giữ); thêm mục "Hợp với" class, lối chơi và build; đọc chỉ số tốt hơn (+I3, #23%, chữ O bị đọc sai).
- **0.8.4 (18/12/2026):** hướng dẫn ép lên cấp rune: tab Hướng dẫn có bảng đủ 32 công thức Cube (El → Zod); mỗi rune trong Thư viện hiện ép ra từ gì, ép lên thành gì và quy đổi ra rune thấp hơn kèm gem.
- **0.8.3 (18/12/2026):** runeword bị đọc sai tên (Lore thành "LeRrRE") giờ được nhận ra qua dòng rune ('OrtSol'), chỉ so với các runeword hợp phôi và số lỗ.
- **0.8.2 (18/12/2026):** Thư viện hiện chỉ số từng runeword và phần rune cộng thêm theo loại đồ (vũ khí, mũ/giáp, khiên); dòng chỉ số unique/set dễ đọc hơn; so tên chịu được chữ O bị đọc nhầm (e, c, @, 0…); ảnh báo lỗi không còn vẽ vòng tròn đè lên tooltip.
- **0.8.1 (18/12/2026):** sửa lỗi runeword có rune chứa chữ O (Lore 'OrtSol', Insight, Spirit…) bị đọc nhầm thành unique không rõ, do chữ O hình ⊕ của game làm OCR bỏ mất dòng rune; con trỏ chuột đè mép trên tooltip không còn thành dòng tên rác.
- **0.8.0 (17/12/2026):** nhận diện tooltip theo viền xám nên đọc đúng cả khi tooltip đè lên cảnh sáng, túi đồ, rương; đồ có lỗ hiện rõ số lỗ cố định, chỉ liệt kê runeword đúng số lỗ, gợi ý nên gắn gì; sửa lỗi đọc "Socketed (I)", dòng rác trên tên rune, chữ J của jewel.
- **0.7.1 (13/12/2026):** thêm ủng hộ qua Ko-fi (nút trong tab About, README, nút Sponsor trên GitHub).
- **0.7.0 (13/12/2026):** đổi tên thành **D2R Companion**; giao diện mặc định tiếng Anh (vẫn chọn được Tiếng Việt); tự chép cài đặt, bảng giá đã sửa và hình item từ bản cũ; README, hướng dẫn và nhật ký bằng tiếng Anh.
- **0.6.0 (12/12/2026):** bảng giá 61 dòng (thêm khoảng 25 unique, 2 món set Tal Rasha, 2 base eth 4 lỗ); định giá charm/jewel theo tổ hợp chỉ số; bảng giá đã sửa tự nhận dòng mới khi cập nhật.
- **0.5.0 (12/12/2026):** giá trade ước lượng ở chế độ online; tab Giá trade để tự sửa giá; cảnh báo khi giá cũ hơn 45 ngày.
- **0.4.0 (11/12/2026):** cài đặt chế độ chơi Offline / Ladder / Non-ladder; hướng dẫn riêng cho online.
- **0.3.0 (11/12/2026):** tab Hướng dẫn (quest, bí mật, boss); hỗ trợ patch 3.4.
- **0.2.0 (11/12/2026):** tab Build (18 build, 8 class) và tab Giới thiệu.
- **0.1.x (10–11/12/2026):** bản đầu tra item bằng F8, thư viện, hình item, giao diện Việt/English và nhiều bản sửa lỗi đọc tooltip thật.
