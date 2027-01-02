# dsh-library

[![npm](https://img.shields.io/npm/v/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-library/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-library/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-library?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-library?ref=badge)

**把本地 Markdown、纯文本、PDF 与 Word 文档变成带引用编号、可逐条核验的检索库。**
*Local document knowledge base for DeepSeek Harness: hybrid semantic+keyword search, MMR diversity re-ranking, citation verification, and purge probing with zero model downloads.*

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已验证 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 社区插件，与 DeepSeek 官方无关 · 简体中文 | [English](README-en.md)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**24,391**（2026-08-16 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-08-16:2026-12-21/dsh-library)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-library
```

![dsh-library 真实工具结果卡片：DeepSeek Harness Web UI 中 library_search 展开后的输入参数与 3 条带 [n] 标记的真实命中片段](docs/assets/dsh-library-tool-card-2026-12-13.png)


### 装完后第一句试试

> 把 `./docs/spec.md` 加入 `docs` 知识库，检索并回答规范里关于重试的约定，用 `[n]` 标记引用并做引用核验。

## 简介

`dsh-library` 面向 DeepSeek Harness 提供开箱即用的本地文档知识库：按路径导入 `.md`、`.txt`、`.pdf` 与 `.docx` 文档，经滑窗切片与本地嵌入后写入宿主的 `dsh_library` 存储域；检索时融合 BM25 与语义打分、MMR 多样性重排与中段规避，返回带 `[n]` 来源标记的结果页，并配套引用逐条核验（`library_cite_check`）与删除残留探针（`library_remove`）。

> **说明：** 默认零模型下载、零网络请求——内置确定性哈希与词法数学引擎，可在完全离线环境下运行。

## 快速上手

```sh
# 1. 安装（三选一）
dsh plugin --profile web add dsh-library
# 或 git 通道：dsh plugin --profile web add github:PerryLink/dsh-library
# 或 tarball：dsh plugin --profile web add ./dsh-library-<version>.tgz

# 2. 验证 profile 行已挂载（macOS / Linux）
dsh --profile web --dump-config | grep -A2 'id: dsh-library'
# Windows PowerShell
dsh --profile web --dump-config | Select-String 'id: dsh-library' -Context 0,2
```

安装后即可直接让 agent 导入文档并带引用编号提问：

```text
> 把 ./docs/spec.md 加入 docs 知识库，然后回答：规范里关于重试是怎么说的？用 [n] 标记引用。
```

> **提示：** 也可在 DSH Desktop 内置市场中添加目录源 `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` 浏览安装。若 pnpm 提示 `ERR_PNPM_IGNORED_BUILDS`，按 `dsh` CLI 输出在 `pnpm-workspace.yaml` 中允许 `esbuild` 即可。

### 权限、外联与成本速览

| 项目 | 说明 |
|---|---|
| **本地权限** | `fs:read`、`subprocess:spawn`、`session:append`、`storage:write`、`network:none`、`native-code:none`；受工作区路径门禁约束，不写工作区源文件 |
| **模型与上下文** | 切片、检索、MMR 重排与引用核验均为纯本地计算（0 模型调用）；内容与参数未变时自动复用索引 |
| **外部调用与费用** | `Free`（默认零网络请求；可选配本地 Ollama 或 OpenAI 兼容 `/embeddings` 端点） |
| **卸载命令** | `dsh plugin --profile web remove dsh-library` |

## 核心能力

- **文档管理与清除验证**：`library_add` 按路径导入（自动抽取 PDF/docx 文本，内容与参数未变时复用索引，超 `maxSyncChunks` 默认 360 自动转后台任务）；`library_remove` 删除后用确定性签名探测剩余索引并如实报告残留；`library_list` 返回元数据（不含正文）。
- **高质量混合检索**：`library_search` 默认采用 **BM25 + 语义倒数排名融合（RRF）**、可审计的中英查询桥、MMR 多样性重排、相关性阈值过滤与**中段丢失规避**（最强切片钉在首尾）；`inject: true` 时注入带 `[n]` 标记的结果页。
- **引用逐条核验**：`library_cite_check` 结合模糊词面匹配与语义相似度，对回答中的 `[n]` 引用输出逐条有效/无效判定。
- **索引质量诊断**：`library_diagnose` 输出切片大小直方图、近似重复切片对、自检索探针与中段惩罚信号；`/library` 提供各知识库一行摘要。

## 工作原理

![dsh-library 结构图：中间为 dsh_library 存储域（documents / chunks / purges），上方为路径门禁、滑窗切片与嵌入写入通路，下方为混合打分、MMR 重排、相关性过滤与首尾锚定检索通路，外侧为引用与清除验证探针](docs/assets/dsh-library-flow-v5-light.svg)

所有文档经宿主 `ctx.fs` 路径门禁读取后完成文本抽取与滑窗切片，按内容哈希去重写入宿主 `dsh_library` 存储域（支持 JSON 与 SQLite 后端，批处理设计见 [docs/storage-batching.md](docs/storage-batching.md)）。检索结果页与清除判定均可通过 `library/inject`、`library/purge`（或宿主工具调用日志）完整审计重建。

## 命令、工具与界面

### 工具与命令清单

| 表面 | 参数 / 入口 | 说明 |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | 导入 `.md`/`.txt`/`.pdf`/`.docx`，返回 `documentId` 或后台 `jobId` |
| `library_remove` | `{ library, documentId }` | 删除文档并执行清除验证探针 |
| `library_list` | `{ library? }` | 列出各库文档元数据（绝不含正文） |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | 混合检索返回 `[n]` 编号命中；`inject: true` 注入当前 agent |
| `library_cite_check` | `{ library, query, answer }` | 逐条核验回答中的 `[n]` 引用 |
| `library_diagnose` | `{ library }` | 切片分布、近似重复、自检索与中段惩罚诊断 |
| `/library [name]` | 命令 | 每个知识库一行文档/切片摘要 |

### 调用示例

检索示例 `library_search({ library: "docs", query: "what is the harness built on", inject: true })` 输出：

```text
Library docs: 2 result(s) for "what is the harness built on"
[1] DeepSeek Harness is a plugin-based agent harness built on vendored Cordis. Everything in the harness is a plugin row inside a cordis.yml composition. The tools/pre-execute waterfall lets plugins gate…
[2] The recipe for sourdough starts with a levain fed the night before. Bulk fermentation takes four to six hours at room temperature. Bake in a dutch oven at 230 degrees Celsius for the first twenty min…
```

不可读路径失败分支 `{"path":"/nonexistent/dsh-library-missing.txt","library":"docs"}` 输出：

```text
isError=true; error.message=cannot read "/nonexistent/dsh-library-missing.txt": not found; error.info={"name":"FsError","code":"FS_NOT_FOUND"}
```

## 配置

所有可调项均为 Schemastery `Config` 字段。以下为最常用的 10 项，全部 **21 组配置键**与 `cordis.patch.yml` 示例见 [完整配置参考](docs/configuration.md)。

| 键 | 默认值 | 含义 |
|---|---|---|
| `chunkSize` | `900` | 滑窗切片大小（字符，≤ 4000） |
| `chunkOverlap` | `120` | 相邻窗口重叠（须小于 `chunkSize`） |
| `maxFileBytes` | `5242880` | 单文件大小上限，超限拒绝导入 |
| `maxSyncChunks` | `360` | 超过该切片数的导入自动转后台任务（需 `ctx.jobs` 与 agent owner） |
| `embedding.preset` | `custom` | `hash` / `ollama` / `openai` / `custom` 快捷预设 |
| `embedding.provider` | `hash` | 嵌入后端：`hash`（内置）、`command`、`ollama`、`openai` |
| `search.topK` | `8` | 完整管线后返回的最终结果数 |
| `search.fusion` | `rrf` | `rrf`（BM25 + 语义倒数排名融合）或 `weighted`（旧权重） |
| `search.minRelevance` | `0.15` | 低于该相关性阈值的切片被过滤 |
| `injection.enabled` | `true` | 控制 `library_search` 注入开关（预算由 `injection.maxChars` 控制） |

## 安全边界、权限与已知限制

- **适用范围**：适合为本地 Markdown、文本、PDF 与 Word 资料构建离线可核验检索库，并对 agent 回答进行 `[n]` 引用校验与删除验证。
- **不适用边界（Non-goals）**：不做扫描件/纯图片 PDF 的 OCR；不支持旧版二进制 `.doc`（需先转为 `.docx`）；不对宿主存储域额外加密。
- **数据与审计**：文档路径与嵌入向量绝不进入会话日志；`library/inject` 与 `library/purge` 仅记录轻量审计元数据，受宿主事件门控保护（无信封旧宿主自动回退为 `tool/call` + `tool/result` 审计链）。详见 [PRIVACY.md](PRIVACY.md) 与 [SECURITY.md](SECURITY.md)。
- **已知限制**：内置哈希嵌入偏词法相似度，对深度改写语义弱于真实嵌入模型（可切换 `ollama` / `command` / `openai` 提升语义）；`library_cite_check` 仅核验带 `[n]` 编号的结果页引用。

## 兼容性

| 维度 | 说明 |
|---|---|
| **宿主版本** | DeepSeek Harness `>=0.3.0-rc.4 <0.4.0-0 \|\| >=0.4.0-rc.1 <0.5.0-0`（历史 peer 范围见 [docs/compatibility.md](docs/compatibility.md)） |
| **Node.js** | `^24.22.3 || >=26.13.1` |
| **存储后端** | 任意宿主 `storage-domain` 后端（JSON 或 SQLite） |
| **模型依赖** | 零模型依赖（默认确定性哈希嵌入，零下载） |

## 扩展与进阶

- **升级语义嵌入**：可在 `cordis.patch.yml` 中将 `embedding.provider` 设为 `ollama`（本地 `nomic-embed-text`，不可用时自动降级回 `hash`）、`command`（任意无 shell 子进程嵌入）或 `openai`（通过 `embedding.openaiApiKeyEnv` 读取环境变量，密钥不落盘）。
- **大文档后台入库**：当文档切片数超过 `maxSyncChunks`（默认 360）且宿主提供 `ctx.jobs` 时，自动返回 `{ kind: "background", jobId }`，可用 `job_output` / `job_list` / `job_kill` 追踪与取消。

## FAQ

1. **文档内容和索引存在哪里？会进会话日志吗？**
   切片与嵌入存于宿主的 `dsh_library` 存储域（JSON/SQLite），文档路径与嵌入向量绝不进入会话日志。
2. **没有模型、没有网络能用吗？**
   可以。默认确定性哈希嵌入零下载、零网络请求，需要更强语义时再切本地 Ollama 或外部子进程嵌入。
3. **删除文档真的删干净了吗？**
   `library_remove` 会用被删内容的确定性签名探测剩余索引，有残留即如实报告，绝不假定成功。
4. **会和其他插件抢工具名或服务吗？**
   不会。所有工具均带 `library_` 前缀，命令为 `/library`，不注册任何 waterfall 监听器。

## 生态与互操作

- 社区分发与文档：[Gitee 镜像](https://gitee.com/perrylink/dsh-library) · [dshfind 插件页](https://dshfind.com/plugins/PerryLink/dsh-library) · [OpenSSF Scorecard](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-library) · [DSH Market](https://dsh.market/) · [生态实测知识库](https://perrylink.github.io/dsh-plugin-guide/)
- PerryLink 完整插件家族目录见 [插件家族列表](docs/family.md)（总数以 `perrylink-dsh-kit/data/repos.json` 与 `dsh-family-catalog` 实时数据为准）。

## 开发与许可证

```sh
pnpm install
pnpm run typecheck && pnpm run typecheck:ci && pnpm test && pnpm run build
pnpm run verify:self-contained && pnpm run verify:artifacts && pnpm run check:readmes && pnpm pack
```

<!-- automd:footer -->
参见 [CONTRIBUTING](CONTRIBUTING.md)、[SECURITY](SECURITY.md)、[PRIVACY](PRIVACY.md) 与 [CHANGELOG](CHANGELOG.md)。基于 [Apache-2.0](LICENSE) 协议开源。
<!-- /automd:footer -->
