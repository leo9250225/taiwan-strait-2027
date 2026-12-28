# 台海風雲 2027

瀏覽器 3D 策略空戰遊戲。架空虛構，人物、事件與數值皆非真實。

不需要編譯。用任何靜態伺服器開啟根目錄即可，例如 `npx serve .`。

- 開工前先讀 [兩條線的分工與介面](docs/分工與介面.md)
- 生圖與影片提示詞見 [武器單位提示詞](docs/武器單位提示詞.md)
- 裝備的型號、武器與存疑處見 [裝備依據](docs/裝備依據.md)

## 測試（需要 Playwright 與 Chromium，截圖存到 `tests/out/`）

| 指令 | 用途 |
|---|---|
| `node tests/run.js tests/autopilot.js x A_BLITZ 1` | 自動駕駛跑第一階段（另有 B_BLOCKADE、C_DIVERSION；末碼 2 為第二、三階段） |
| `node tests/run.js tests/blue.js x TW A 1` | 台灣（TW）、美國（US）飛行關卡；關卡 1–3，US 4 是航艦決戰 |
| `node tests/run.js tests/near.js x f16v` | 近距離纏鬥、血條與擊落標示 |
| `node tests/run.js tests/gallery.js` | 所有機艦模型的總覽圖 |
| `node tests/run.js tests/field.js x BLUE` | 聯合戰場三種載具的操作（RED 為紅方） |
| `node tests/run.js tests/field2.js x` | 戰場規模、雙機纏鬥、從戰役進出聯合戰場 |
| `node tests/field.mjs 4`、`node tests/room.mjs` | 戰場規則；房間與介入判定 |
| `node tests/field-bot.mjs BLUE idle 8 DUEL_ONLY` | 各介入程度的勝率（`idle` 不操作、`bot` 自動操作） |
| `node tests/dog.mjs f16v su35 6` | 雙機纏鬥的勝負與距離 |
| `node tests/balance.mjs` | 海峽之盾的平衡統計 |

第二個參數改成 `m` 就是手機直式畫面。自動駕駛會補血補彈，只能證明流程跑得通，不能代表難度。
