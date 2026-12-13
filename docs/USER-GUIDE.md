# D2R Companion – User guide

*Tiếng Việt: [HUONG-DAN.md](HUONG-DAN.md).*

D2R Companion runs in the background on Windows. In game, hover an item so its tooltip shows, then press **F8**: a small card appears in the corner of the screen telling you what the item is, how each stat compares to its max roll, whether to **KEEP / CONSIDER / DROP** it, and which runewords it can make.

The app only captures the screen and reads text. It never reads game memory, injects anything into the game or modifies game files.

## 1. Install

1. Extract `D2R-Companion-<version>-win-x64.zip` to a permanent folder, for example `D:\Apps\D2R Companion\`.
2. Run `D2R Companion.exe`. The first time, Windows may show a SmartScreen warning because the app is not code-signed: click **More info → Run anyway**.
3. The main window opens and a small icon appears in the system tray (right end of the taskbar). Closing the window keeps the app running in the tray; to quit, right-click the icon → **Quit**.
4. (Optional) Desktop shortcut: right-click the `.exe` → **Send to → Desktop**.
5. Open **Settings**, choose your **Game mode** (Offline, Online – Ladder or Online – Non-ladder) and **Language**, then **Save**. The interface is English by default.

Updating: quit the app and extract the new version over the old folder. Your settings, edited price table and imported pictures are kept.

## 2. Game settings

| Setting | Value | Why |
| --- | --- | --- |
| Options → Video → Window Mode | **Windowed (Borderless)** or Windowed | In Fullscreen the result card cannot appear over the game |
| Game language | **English** | The app reads English tooltip text |
| Resolution | 2560 × 1440 recommended | The app is tuned for it; other resolutions work but may read worse |

## 3. Using it in game

1. Hover the item (inventory, stash, vendor, or on the ground while holding Alt) until its tooltip is fully shown.
2. Press **F8**.
3. The result card appears top-right and hides after 8 seconds. Press **Esc** to hide it at once (Esc only does this while the card is showing).

| Label | Meaning |
| --- | --- |
| KEEP | A good item, or a good base for a strong runeword |
| CONSIDER | Useful for some builds, worth a closer look, or has trade value |
| DROP | Not worth keeping |
| NOT SURE | The app could not read the text reliably; click **Search** to look it up in the Library |

The gold bar next to each stat shows how close that stat is to the item's maximum roll.

## 4. Tabs

- **Library**: type a runeword, unique, set or rune name. Typing `ber` lists the runewords that use Ber. Every runeword shows the bases it fits, weakest to best.
- **Builds**: 18 builds for 8 classes (including Warlock): final skill points, skills by level, stat points, early and endgame gear (runewords with their runes, uniques with their base), mercenary. Filter by class with the buttons at the top. Reference for patch 3.4; Warlock builds follow Icy Veins (patch 3.2).
- **Guides**: the 27 quests of Acts 1–5 (how to do them and their rewards, with permanent bonuses marked: +skills, +stats, +life, +resistances), secrets and events (Cow Level, Pandemonium/Uber Tristram, Diablo Clone, Token of Absolution, Terror Zones, Heralds, Worldstone Shards, Colossal Ancients, Cube socket and rune recipes) and tactics for 14 bosses. Filter by group or search by name.
- **Trade prices**: view and edit the price table (section 4c).
- **Settings**: hotkey (click the box and press the key you want), game mode, language, result card position, opacity, hide delay, item pictures. Click **Save**. If another program already uses the key, the app tells you and keeps the old one.
- **About**: app version, supported game version, contact, support the project.

## 4b. Game modes

| Mode | Ladder-only runewords | Trade value | Guides |
| --- | --- | --- | --- |
| Offline (single player) | Can be made; shown as a note | Hidden | Offline version (e.g. Diablo Clone needs a single SoJ sold) |
| Online – Ladder | Can be made | Ladder column | Online version |
| Online – Non-ladder | Dimmed, tagged "Ladder only", not used for verdicts | Non-ladder column | Online version |

Note: the app only captures the screen and reads text, but Blizzard does not officially approve any third-party software, so using it online is at your own account risk.

## 4c. Trade prices

- In online modes the result card shows a line such as "Trade value: 7–12 Ist · Non-ladder · 2026-12-12". For uniques and sets the range narrows with the item's roll %.
- Charms and jewels are priced by affix rules (rows tagged CHARM/JEWEL in the Trade prices tab): a magic/rare item of that type with every listed stat line at or above the number gets that rule's price, e.g. a Small Charm with +3 Maximum Damage, +20 Attack Rating, +20 Life.
- Items worth 1 Ist or more are raised from DROP to CONSIDER so you keep them for trading.
- When the table is more than 45 days old, the card adds "prices are old".
- **Editing**: open **Trade prices**, change the numbers (in Ist; "typical" is the usual price, "top" is for high or perfect rolls and may stay empty), add items with **+ Add row** (name exactly as in game; for bases fill in sockets and tick Eth if needed), then click **Save prices**. The update date changes to today. Your table is stored in `%APPDATA%\D2R Companion\prices.json` and survives app updates. **Restore built-in table** goes back to the original. Rule conditions for charms/jewels are read-only in the app; ask for changes in an Issue.
- When an app update adds rows to the built-in table, they are added to your edited table and your own changes are kept.

## 5. Item pictures (optional, once)

The app does not ship game art (it belongs to Blizzard). It takes pictures from your own game install, and they stay on your PC.

1. Open CascView (Ladik's CASC Viewer, from zezula.net) → **Open Storage** → your D2R install folder (the one with `.build.info`).
2. In the tree open `data` → `data` → `hd` → `global` → `ui`, right-click the **`items`** folder → **Extract** into an empty folder, e.g. `Desktop\D2R-icons`.
3. Open `data` → `data` → `hd` → `items`, select **`items.json`** → **Extract** into the same folder.
4. In the app: **Settings** → **Load pictures from game** → choose `D2R-icons`. Wait a few dozen seconds.

Pictures then show in the Library, Builds and the result card.

## 6. Troubleshooting

| Symptom | Fix |
| --- | --- |
| F8 does nothing | Check the game is Windowed/Borderless and the app icon is in the tray. If the app says F8 is taken, choose another key in Settings |
| "No item under the cursor" | The tooltip must be showing when you press F8; try again once it is fully shown |
| Often NOT SURE or misread | Right-click the tray icon → **Save last lookup image (for bug reports)** and send it with the log (**Open log file**) |
| SmartScreen blocks the app | **More info → Run anyway** |
| Antivirus false positive | The app is not code-signed, so this can happen; download only from the official Releases page |

## 7. Updating game data (after a game patch)

The app ships item data built from d2data (updated 11/2026, includes Reign of the Warlock). After a patch you can rebuild it from your own game files:

1. Download **CascView** from zezula.net, extract it and run `CascView.exe`.
2. **Open Storage** → your Diablo II Resurrected folder (with `.build.info`).
3. Open `data:data` → `global` → `excel` and **Extract**: `UniqueItems.txt`, `SetItems.txt`, `Runes.txt`, `Armor.txt`, `Weapons.txt`, `Misc.txt`, `ItemTypes.txt`, `ItemStatCost.txt`, `Properties.txt`, `MagicPrefix.txt`, `MagicSuffix.txt`.
4. Open `data:data` → `local` → `lng` → `strings` and **Extract**: `item-names.json`, `item-runes.json`, `item-modifiers.json`.
5. Send these files in an Issue, or (with Node.js) copy them into `data/raw/` of the source and run `npm run build-data`.

## 8. For developers

```bash
npm install
npm test                 # full test suite, including sample tooltip screenshots
npm start                # run the app (Electron)
npm run build-data       # data/raw → data/build
node scripts/rules/make-rules.js         # rebuild rules/rules.json
node scripts/fixtures/make-synthetic.js  # redraw synthetic tooltip screenshots
npm run dist             # Windows x64 zip
npm run dist:installer   # NSIS installer (build on Windows)
```

To add a real tooltip screenshot as a test: copy the PNG into `tests/fixtures/screens/` and add an entry to `expected.json` (`cursor`, `box`, `quality`, `name`, `verdict`).

When you add rows to `src/data/prices.json`, increase its `rev` so existing users receive them.
