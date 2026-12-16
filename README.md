# 1142928-HW07 — Pixel Othello

像素風格黑白棋 Web 遊戲，使用原生 HTML、CSS、JavaScript 製作，不需要安裝套件或建置工具。

## 功能
- 開場動畫與像素風主選單
- 玩家自訂名稱
- 下一步提示開關：合法位置提示及建議落子
- 一般模式／技能模式
- 棋盤四種配色、棋子三種配色
- AI 三種難度：簡單（隨機）、困難（Minimax）、地獄（較深層 Minimax + Alpha-Beta）
- 8×8 黑白棋規則、合法落子、多方向翻棋、自動跳過回合、勝負判定
- 技能模式三種技能，每種每局限用一次：
  - 捷足先登：本回合額外落子一次
  - 悔到過去：撤銷上一手棋
  - 顛倒是非：交換棋盤上所有玩家與電腦棋子
- 像素風字體、棋盤、棋子、介面與動畫
- Web Audio API 合成背景音樂與音效，可分別切換
- 手機與桌面 RWD

## 本機執行
直接以 Chrome 開啟 `index.html` 即可。背景音樂會在使用者第一次互動後啟動，這是瀏覽器的自動播放限制。

## GitHub Pages 部署
1. 將 `index.html`、`style.css`、`game.js`、`README.md` 放在 Repository 根目錄。
2. GitHub Repository → Settings → Pages。
3. Source 選擇 `Deploy from a branch`。
4. Branch 選 `main`，資料夾選 `/(root)`，按 Save。
5. 等待部署完成後，開啟 GitHub Pages 顯示的網址。

## 更新 GitHub
若已經有 Repository，將這四個檔案上傳並覆蓋同名舊檔，Commit changes 即可觸發重新部署。
