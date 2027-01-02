# dsh-library

**ローカルの Markdown・テキスト・PDF・Word 文書を、引用番号付きで検証可能な検索ライブラリへ変換します。**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-library
```

![DSH Web UI における dsh-library の実機ツール結果カード：library_search の引数と [n] 付きヒット断片 3 件](docs/assets/dsh-library-tool-card-2026-12-13.png)

## 概要

`dsh-library` は DeepSeek Harness 向けのオフライン優先ローカル文書ナレッジベースです。`.md`・`.txt`・`.pdf`・`.docx` をパス指定で取り込み、スライディングウィンドウ分割とローカル埋め込みを経てホストの `dsh_library` ストレージへ保存します。検索では BM25 と意味スコアの RRF 統合、MMR 多様性再ランク、中盤欠落回避を実行し、`[n]` 付き結果を返却します。既定ではモデルダウンロード不要・通信ゼロで動作します。

## クイックスタート

```sh
dsh plugin --profile web add dsh-library
```

インストール後、チャットからドキュメント取り込みと `[n]` 引用付き質問を実行するか、`/library` で各ライブラリの要約を確認できます。

## 主な機能

- **文書管理と削除検証**：`library_add` は未変更文書のインデックスを再利用し、`maxSyncChunks`（既定 360）超過時は自動でバックグラウンド実行します。`library_remove` は削除後に決定的署名で残留を検査し、`library_list` はメタデータのみ返します。
- **ハイブリッド検索パイプライン**：`library_search` は BM25 + 意味 RRF、中日英クエリ橋渡し、MMR 多様性再ランク、関連度フィルタ、先頭／末尾アンカー配置を組み合わせます。
- **引用の逐条検証**：`library_cite_check` はファジー語彙一致と意味類似度で回答中の各 `[n]` 引用を検証します。
- **インデックス診断**：`library_diagnose` でチャンク分布・近似重複・自己検索・位置バイアスを診断し、`/library` で一覧要約を表示します。

## 仕組み

![dsh-library アーキテクチャ図：dsh_library ストレージ、取り込みパイプライン、ハイブリッド検索パイプライン、引用・削除検証プローブ](docs/assets/dsh-library-flow-v5-light.svg)

文書はホストの `ctx.fs` 経路ガード経由で読み込まれ、内容ハッシュで重複排除しつつ `dsh_library` ストレージ（JSON または SQLite、[docs/storage-batching.md](docs/storage-batching.md) 参照）へ書き込まれます。注入・削除は監査ログに残ります。

## コマンド・ツール・UI

| サーフェス | 引数 / 入口 | 説明 |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | `.md`/`.txt`/`.pdf`/`.docx` を取り込み `documentId` または `jobId` を返却 |
| `library_remove` | `{ library, documentId }` | 文書を削除し残留検証プローブを実行 |
| `library_list` | `{ library? }` | 文書メタデータのみ一覧表示（本文非露出） |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | `[n]` 付き検索結果を返却（`inject: true` でエージェントへ注入） |
| `library_cite_check` | `{ library, query, answer }` | 回答中の `[n]` 引用を逐条検証 |
| `library_diagnose` | `{ library }` | チャンク統計・重複・自己検索・位置バイアス診断 |
| `/library [name]` | コマンド | 各ライブラリの文書数・チャンク数を 1 行要約 |

## 設定

代表的な 10 個の設定キーを以下に示します。全 21 グループは [docs/configuration.md](docs/configuration.md) を参照してください。

| キー | 既定値 | 説明 |
|---|---|---|
| `chunkSize` | `900` | スライディングウィンドウのチャンクサイズ（文字数、<= 4000） |
| `chunkOverlap` | `120` | 隣接チャンクの重複文字数（`chunkSize` 未満） |
| `maxFileBytes` | `5242880` | 単一ファイルの上限サイズ（超過時は拒否） |
| `maxSyncChunks` | `360` | 超過時にバックグラウンドジョブへ切り替えるチャンク数閾値 |
| `embedding.preset` | `custom` | `hash` / `ollama` / `openai` / `custom` プリセット |
| `embedding.provider` | `hash` | 埋め込みバックエンド：`hash`（内蔵）・`command`・`ollama`・`openai` |
| `search.topK` | `8` | 最終返却件数 |
| `search.fusion` | `rrf` | `rrf`（BM25 + 意味 RRF）または `weighted` |
| `search.minRelevance` | `0.15` | 関連度スコア下限しきい値 |
| `injection.enabled` | `true` | `library_search` 注入の有効化（文字数上限は `injection.maxChars`） |

## セキュリティ境界・権限・既知の制限

- **権限**：`fs:read`、`subprocess:spawn`、`session:append`、`storage:write`、`network:none`、`native-code:none`。ワークスペース経路ガードに従い元ファイルを変更しません。
- **対象外**：スキャン画像 PDF の OCR、旧バイナリ `.doc`（`.docx` へ変換が必要）、ホストストレージ外の独自暗号化は行いません。
- **プライバシー**：ファイルパスと埋め込みベクトルはセッションログに記録されません（[PRIVACY.md](PRIVACY.md) / [SECURITY.md](SECURITY.md)）。

## 互換性

DSH `>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · ストレージ JSON / SQLite · モデルダウンロード不要 · ライセンス `Apache-2.0`

## 拡張と応用

- **意味埋め込みの強化**：`cordis.patch.yml` で `embedding.provider` をローカル `ollama`（不可時は自動で `hash` へフォールバック）、シェル不要サブプロセス `command`、または環境変数キー利用の `openai` へ切替可能。
- **大規模文書のバックグラウンド取り込み**：`maxSyncChunks`（360）超過時は `{ kind: "background", jobId }` を返し `job_output` / `job_list` / `job_kill` で監視できます。

## FAQ

1. **チャンクとインデックスはどこに保存されますか？** ホストの `dsh_library` ストレージ域に保存され、パスやベクトルはセッションログに入りません。
2. **完全オフラインで利用できますか？** はい。既定の決定的ハッシュ埋め込みはダウンロード・通信ゼロで動作します。
3. **削除した文書が本当に消えたか確認できますか？** `library_remove` が削除内容の署名で残余チャンクを検査し、残留があれば明示報告します。

## エコシステムと相互運用

`dsh-library` は PerryLink DSH プラグインファミリーの一員です。全ツールは `library_` 接頭辞を持ち他プラグインと競合しません（[docs/family.md](docs/family.md)）。

## 開発とライセンス

```sh
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) ライセンスの下で公開されています。
