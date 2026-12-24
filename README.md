# Chloe’s Snowy Adventure

給 Chloe 的英文單字複習遊戲，包含中英配對、定義辨識、情境填空、拼字和錯題複習。

## 開啟遊戲

- [線上版](https://beckiefang.com/Chloe-English-Review/)
- 本機預覽可在專案根目錄執行 `python3 -m http.server 8000 --directory dist`，再開啟 [localhost:8000](http://localhost:8000/)。
- 執行 `node tests/game-check.cjs` 驗證遊戲和教材匯入。

GitHub Pages 從 `main` 部署 `dist/`。

## 選擇篇章與教材

從「雪山嘉年華」和「雪山音樂會」中選一個篇章，再勾選「節慶與生活」（18 詞）或「音樂與表演」（15 詞），也能兩份各練 9 題。按「套用選擇」生效。只換篇章時，關卡進度和目前題目會保留。

## 新增教材

在遊戲的「學習紀錄 → 新增教材」下載 JSON 範本，填好後匯入。每份教材需要唯一的 `id`、顯示名稱 `title` 和 `words` 陣列。每筆詞彙填入英文 `word`、詞性 `pos`、中文 `zh`、英文定義 `definition`、例句 `example`、含一個 `___` 的填空 `cloze`。至少需有四個不同的英文詞彙與四種不同的中文詞義。

匯入後，回到地圖勾選一份或多份教材。每關合計最多 18 道基礎題，答錯會安排加強練習。匯入教材與學習進度存在當前的瀏覽器和網站。

## 專案資料

- [dist/](dist/) 是靜態遊戲。內建教材在 [words.js](dist/words.js) 和 [music-and-performance.js](dist/music-and-performance.js)。
- [data/vocab/](data/vocab/) 是先前整理的 Movers 詞彙、動詞變化和主詞資料。
- [logs/HANDOFF.md](logs/HANDOFF.md) 收錄 2026 年 5 月的交接紀錄，包括詞彙來源與校對備註。
