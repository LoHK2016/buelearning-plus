# BUeLearning Plus

[English](README.md)

在香港浸會大學 Moodle 月曆上直接查看功課是否已提交。這個 Tampermonkey 使用者腳本會按提交狀態，為功課截止日期旁的圓點上色。

## 效果預覽

![示範月曆。紅圈代表未提交，綠圈代表已提交，灰圈代表正在查詢或未能取得狀態。](docs/calendar-preview.png)

| 圓點 | 意思 |
| --- | --- |
| 紅圈 | 未提交，包括草稿及已重新開放提交的功課 |
| 綠圈 | 已提交評分 |
| 灰圈 | 正在查詢，或未能取得提交狀態 |

將滑鼠指標移至功課名稱上，即可查看提交狀態的文字說明。

## 安裝及使用

本腳本已在桌面版 Firefox 配合 Tampermonkey 測試。

1. 安裝 Tampermonkey。 [Firefox 附加元件](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/)
2. 從 GitHub 開啟使用者腳本，待 Tampermonkey 顯示提示後，按「安裝」。 [安裝 BUeLearning Plus](./buelearning-plus.user.js?raw=true)
3. 登入 HKBU Moodle，並重新載入控制台。查詢期間，月曆上的功課圓點會顯示為灰色。取得提交狀態後，圓點便會轉為紅色或綠色。 [HKBU Moodle 控制台](https://buelearning.hkbu.edu.hk/my/)

## 運作方式及私隱

腳本使用你現有的 Moodle 登入狀態查詢月曆事件及課程總覽。課程總覽可能包含成績，腳本只從總覽擷取功課識別碼及提交狀態，並將資料暫存在分頁記憶體。查詢只會傳送至 HKBU Moodle。

Moodle 可能會將背景查詢記錄為瀏覽課程總覽。 [Moodle 原始碼](https://github.com/moodle/moodle/blob/main/public/course/overview.php#L40-L45)

## 常見問題

### 為甚麼圓點一直是灰色？

灰色代表正在查詢，或未能取得提交狀態。如果圓點一直是灰色，請確認你仍然登入 Moodle，然後重新載入控制台。

### 為甚麼看不到圓點？

請確認 Tampermonkey 已啟用 **BUeLearning Plus — Calendar submission status**，然後開啟 Moodle 控制台上的月曆。如果 Firefox 視窗太窄，Moodle 會隱藏功課名稱及圓點。拉闊視窗即可查看。
