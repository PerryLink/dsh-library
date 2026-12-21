# dsh-library 完整配置参考

所有可调项均为 Schemastery `Config` 字段，可在 `cordis.yml` / `cordis.patch.yml` 中修改。按 `id` 定向覆盖会替换整行，请重述所有需要的键。

## 全部 21 组配置键

| 键 | 默认值 | 含义 |
|---|---|---|
| `chunkSize` | `900` | 滑窗切片大小（字符，≤ 4000） |
| `chunkOverlap` | `120` | 相邻窗口重叠；必须小于 `chunkSize` |
| `maxFileBytes` | `5242880` | 超过该大小的文件在 `library_add` 被拒绝 |
| `maxSyncChunks` | `360` | 超过该切片数的 `library_add` 自动转后台任务（需 `ctx.jobs` 与 agent owner）；`background: false` 强制同步 |
| `embedding.dims` | `256` | 哈希嵌入维度（≥ 8） |
| `embedding.preset` | `custom` | `hash` / `ollama` / `openai` / `custom`；只填默认值，显式字段优先 |
| `embedding.provider` | `hash` | 嵌入后端：`hash`（内置，零下载）、`command`（外部子进程）、`ollama`（本地，不可用降级回 hash）、`openai`（OpenAI 兼容 `/embeddings`） |
| `embedding.openaiBaseUrl` / `openaiModel` | `https://api.openai.com/v1` / `text-embedding-3-small` | OpenAI 兼容端点与模型 |
| `embedding.openaiApiKeyEnv` | `OPENAI_API_KEY` | 存 key 的环境变量名；key 不落配置 |
| `embedding.command` | `''` | 可选外部嵌入命令（空格分隔 argv、无 shell）走 `ctx.subprocess`；设置后即选择 `command` 后端 |
| `embedding.ollamaUrl` / `ollamaModel` | `http://127.0.0.1:11434` / `nomic-embed-text` | `ollama` 后端的本地 Ollama 端点与模型（零云端） |
| `embedding.timeoutMs` / `graceMs` / `maxOutputBytes` / `maxBatchItems` | `30000` / `1000` / `1048576` / `64` | 嵌入子进程预算 |
| `search.topK` | `8` | 完整管线后返回的结果数 |
| `search.fusion` | `rrf` | `rrf` = BM25 + 语义倒数排名融合（按最佳命中归一）；`weighted` = 旧 hybridWeight |
| `search.hybridWeight` | `0.6` | 旧权重，仅在 `search.fusion = weighted` 时使用 |
| `search.minRelevance` | `0.15` | 低于该相关性阈值的切片被过滤 |
| `search.diversityLambda` | `0.5` | MMR 权衡：1 = 纯相关，0 = 纯多样 |
| `search.mmrPoolSize` | `96` | MMR 多样性重排的候选池上限（1–500）；先按相关性预筛，再只对池内候选做二次方重排 |
| `search.lostMiddleHead` / `lostMiddleTail` | `1` / `1` | 最强切片钉在首 / 尾 |
| `search.maxResultChars` | `16000` | 模型可见结果页字符预算 |
| `injection.enabled` / `maxChars` | `true` / `12000` | `library_search` 注入行为与预算 |
| `citation.windowChars` / `minScore` / `minSemantic` | `150` / `40` / `0.1` | `library_cite_check` 阈值 |
| `purge.signatureLength` / `maxProbes` | `4` / `24` | 清除验证签名与探测预算 |
| `diagnose.maxDuplicatePairs` / `sampleCap` / `positionBins` | `24` / `200` / `5` | `library_diagnose` 预算上限 |
| `libraryDescriptions` | `{}` | 每个库的一句话简介（库名 → 描述），用于 `library_list` 分组视图与 `/library` 命令 |

## Profile Patch 覆盖示例

```yaml
- insert:
    - id: dsh-library
      name: dsh-library
      config:
        chunkSize: 900
        embedding:
          provider: ollama
          ollamaModel: nomic-embed-text
        search:
          hybridWeight: 0.7
```
