# dsh-library — 本地文档知识库

把本地 Markdown、纯文本、PDF 与 Word（`.docx`）文档变成离线优先、带 `[n]` 引用编号、可逐条核验引用与删除残留的检索库；默认零模型下载、零网络请求。

## 核心亮点

- **混合检索与中段规避**：`library_search` 融合 BM25 + 语义 RRF、中英查询桥、MMR 多样性重排、相关性过滤与首尾锚定，可选 `inject: true` 注入带 `[n]` 标记的结果页。
- **引用与删除双重核验**：`library_cite_check` 逐条校验回答中的 `[n]` 引用；`library_remove` 删除后用确定性签名探针检查残留并如实报告。
- **可扩展嵌入后端**：默认确定性哈希嵌入零依赖运行，也支持切换本地 `ollama`、无 shell 子进程 `command` 或环境变量密钥的 `openai` 后端。

## 30 秒上手

1. 安装：`dsh plugin --profile web add dsh-library`。
2. 在对话中要求 Agent 调用 `library_add` 导入 `./docs/spec.md`，再用 `library_search` 带 `[n]` 引用回答问题。
3. 使用 `/library` 查看各库文档与切片一行摘要，或运行 `library_diagnose` 诊断索引质量。

## 安全边界与限制

- 声明权限：`fs:read`、`subprocess:spawn`、`session:append`、`storage:write`、`network:none`、`native-code:none`；受工作区路径门禁约束，不写工作区源文件。
- 文档路径与嵌入向量绝不进入会话日志；不做扫描件/纯图片 PDF 的 OCR，不支持旧版二进制 `.doc`。
