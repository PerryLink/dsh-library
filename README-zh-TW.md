# dsh-library

**把本地 Markdown、純文字、PDF 與 Word 文件變成帶引用編號、可逐條核驗的檢索庫。**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-library
```

![dsh-library 真實工具結果卡片：DeepSeek Harness Web UI 中 library_search 展開後的輸入參數與 3 條帶 [n] 標記的真實命中片段](docs/assets/dsh-library-tool-card-2026-12-13.png)

## 簡介

`dsh-library` 為 DeepSeek Harness 提供開箱即用的本地文件知識庫：依路徑匯入 `.md`、`.txt`、`.pdf` 與 `.docx`，經滑窗切片與本地嵌入寫入宿主 `dsh_library` 儲存域；檢索時融合 BM25 與語義分數、MMR 多樣性重排與中段遺忘規避，回傳帶 `[n]` 來源標記的結果頁，並提供逐條引用核驗（`library_cite_check`）與刪除殘留探針（`library_remove`）。預設零模型下載、零網路請求。

## 快速上手

```sh
dsh plugin --profile web add dsh-library
```

安裝後即可在對話中要求 Agent 匯入文件並以 `[n]` 標記引用回答問題，或使用 `/library` 查看各知識庫摘要。

## 核心能力

- **文件管理與清除驗證**：`library_add` 依路徑匯入（內容與參數未變時複用索引，超過 `maxSyncChunks` 預設 360 自動轉背景任務）；`library_remove` 刪除後以確定性簽章探測殘留；`library_list` 僅回傳中繼資料。
- **混合檢索管線**：`library_search` 融合 BM25 + 語義 RRF、中英查詢橋、MMR 多樣性重排、相關性門檻過濾與首尾錨定（中段規避）。
- **引用逐條核驗**：`library_cite_check` 結合模糊詞面比對與語義相似度，逐條判定回答中的 `[n]` 引用是否有效。
- **索引品質診斷**：`library_diagnose` 輸出切片分佈、近似重複與自檢索探針；`/library` 提供各庫一行摘要。

## 工作原理

![dsh-library 結構圖：dsh_library 儲存域、匯入管線、混合檢索重排管線與引用/清除驗證探針](docs/assets/dsh-library-flow-v5-light.svg)

文件經宿主 `ctx.fs` 路徑閘門讀取、抽取與滑窗切片，依內容雜湊去重寫入 `dsh_library` 儲存域（支援 JSON 與 SQLite，批處理設計見 [docs/storage-batching.md](docs/storage-batching.md)）。注入與清除事件均保留審計軌跡。

## 指令、工具與介面

| 入口 | 參數 | 說明 |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | 匯入 `.md`/`.txt`/`.pdf`/`.docx`，回傳 `documentId` 或背景 `jobId` |
| `library_remove` | `{ library, documentId }` | 刪除文件並執行清除驗證探針 |
| `library_list` | `{ library? }` | 列出各庫文件中繼資料（不含正文） |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | 混合檢索並回傳 `[n]` 命中；`inject: true` 注入目前 Agent |
| `library_cite_check` | `{ library, query, answer }` | 逐條核驗回答中的 `[n]` 引用 |
| `library_diagnose` | `{ library }` | 切片統計、近似重複、自檢索與位置偏差診斷 |
| `/library [name]` | 指令 | 每個知識庫一行文件與切片摘要 |

## 設定

下表為最常用的 10 項設定鍵；完整 21 組設定鍵見 [docs/configuration.md](docs/configuration.md)。

| 設定鍵 | 預設值 | 說明 |
|---|---|---|
| `chunkSize` | `900` | 滑窗切片大小（字元，<= 4000） |
| `chunkOverlap` | `120` | 相鄰視窗重疊字元數（須小於 `chunkSize`） |
| `maxFileBytes` | `5242880` | 單檔大小上限，超限拒絕匯入 |
| `maxSyncChunks` | `360` | 超過此切片數自動轉背景任務（需 `ctx.jobs`） |
| `embedding.preset` | `custom` | `hash` / `ollama` / `openai` / `custom` 快捷預設 |
| `embedding.provider` | `hash` | 嵌入後端：`hash`（內建）、`command`、`ollama`、`openai` |
| `search.topK` | `8` | 管線最終回傳結果數 |
| `search.fusion` | `rrf` | `rrf`（BM25 + 語義 RRF）或 `weighted` |
| `search.minRelevance` | `0.15` | 低於此相關性門檻的切片會被過濾 |
| `injection.enabled` | `true` | 控制 `library_search` 注入開關（上限由 `injection.maxChars` 控制） |

## 安全邊界、權限與已知限制

- **權限**：`fs:read`、`subprocess:spawn`、`session:append`、`storage:write`、`network:none`、`native-code:none`；受工作區路徑閘門約束，不改寫原始檔。
- **不適用邊界**：不對掃描件/純圖 PDF 做 OCR；不支援舊版二進位 `.doc`（請先轉 `.docx`）；不額外加密宿主儲存域。
- **資料與隱私**：文件路徑與嵌入向量絕不寫入工作階段日誌。詳見 [PRIVACY.md](PRIVACY.md) 與 [SECURITY.md](SECURITY.md)。

## 相容性

DSH `>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 儲存後端 JSON / SQLite · 零模型下載 · 授權 `Apache-2.0`

## 擴展與進階

- **升級語義嵌入**：可於 `cordis.patch.yml` 將 `embedding.provider` 切換為本地 `ollama`（不可用時自動降級 `hash`）、無 shell 子程序 `command` 或 `openai`（金鑰由環境變數讀取，不落盤）。
- **大文件背景入庫**：超過 `maxSyncChunks`（360）自動回傳 `{ kind: "background", jobId }`，可搭配 `job_output` / `job_list` / `job_kill` 追蹤。

## FAQ

1. **文件內容與索引存放在哪裡？會進工作階段日誌嗎？** 存於宿主 `dsh_library` 儲存域，路徑與向量絕不寫入日誌。
2. **離線無模型也能用嗎？** 可以，內建確定性雜湊嵌入零下載、零連網。
3. **如何確認刪除的文件真的清乾淨？** `library_remove` 會以確定性簽章探測剩餘索引並如實回報殘留。

## 生態與互操作

`dsh-library` 屬於 PerryLink DSH 外掛家族，所有工具均以 `library_` 為前綴不與其他外掛衝突。完整目錄見 [docs/family.md](docs/family.md)。

## 開發與授權

```sh
pnpm install
pnpm run check
```

基於 [Apache-2.0](LICENSE) 授權開源。
