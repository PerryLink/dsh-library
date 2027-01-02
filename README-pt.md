# dsh-library

[![npm](https://img.shields.io/npm/v/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-library/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-library/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-library?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-library?ref=badge)

**Transforme documentos locais Markdown, texto puro, PDF e Word em uma biblioteca de recuperação citável e verificável.**
*把本地 Markdown、纯文本、PDF 与 Word 文档变成带引用编号、可逐条核验的检索库。*

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (verificado `v0.4.0-rc.1`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Plugin comunitário, sem afiliação com a DeepSeek · [简体中文](README.md) | [English](README-en.md) | [Español](README-es.md) | Português | [हिन्दी](README-hi.md)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **24,391** (2026-08-16 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-16:2026-12-21/dsh-library); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-library
```

![Real tool-result card of dsh-library in DSH Web GUI showing library_search inputs and 3 [n]-marked result snippets](docs/assets/dsh-library-tool-card-2026-12-13.png)

## Visão geral

`dsh-library` oferece uma base local de conhecimento offline-first para o DeepSeek Harness: ingere arquivos `.md`, `.txt`, `.pdf` e `.docx` por caminho, fragmenta e gera embeddings no domínio de armazenamento `dsh_library` do host, consulta com fusão BM25 + semântica, reclassificação de diversidade MMR e mitigação de *lost-in-the-middle*, além de verificar citações `[n]` (`library_cite_check`) e integridade de remoção (`library_remove`).

> **Nota:** Zero downloads de modelos e zero requisições de rede por padrão — a pontuação usa embeddings hash locais determinísticos e cálculo léxico.

## Início rápido

```sh
# 1. Instalar (escolha uma opção)
dsh plugin --profile web add dsh-library
# ou canal git: dsh plugin --profile web add github:PerryLink/dsh-library
# ou tarball local: dsh plugin --profile web add ./dsh-library-<version>.tgz

# 2. Verificar se a linha do perfil está montada
dsh --profile web --dump-config | grep -A2 'id: dsh-library'
# Windows PowerShell
dsh --profile web --dump-config | Select-String 'id: dsh-library'
```

Depois peça ao agente para ingerir um documento e responder com citações:

```text
> Add ./docs/spec.md to the docs library, then explain what the spec says about retries using [n] citations.
```

> **Dica:** Você também pode instalar pelo DSH Desktop Market usando a fonte de catálogo `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json`. Se o pnpm reportar `ERR_PNPM_IGNORED_BUILDS` para `esbuild`, adicione o trecho exibido pela CLI `dsh` em `pnpm-workspace.yaml`.

### Permissões, rede e custo em resumo

| Item | Detalhes |
|---|---|
| **Permissões locais** | `fs:read`, `subprocess:spawn`, `session:append`, `storage:write`, `network:none`, `native-code:none`; leituras seguem as regras de caminho do workspace e nunca gravam arquivos-fonte |
| **Modelo e contexto** | Fragmentação, busca, reclassificação MMR e checagem de citações são locais (0 chamadas LLM); documentos inalterados reutilizam o índice automaticamente |
| **Chamadas externas e custo** | `Free` (zero rede por padrão; Ollama local opcional ou endpoint `/embeddings` compatível com OpenAI) |
| **Desinstalar** | `dsh plugin --profile web remove dsh-library` |

## Recursos principais

- **Gestão de documentos e verificação de expurgo**: `library_add` ingere por caminho (extrai texto de PDF/docx, reutiliza índices inalterados e muda para jobs em segundo plano acima de `maxSyncChunks`, padrão 360); `library_remove` sonda fragmentos remanescentes com assinaturas determinísticas para detectar resíduos; `library_list` retorna apenas metadados.
- **Pipeline de recuperação híbrida**: `library_search` combina **BM25 + Reciprocal Rank Fusion (RRF) semântica**, ponte de consulta zh-en auditável, reclassificação de diversidade MMR, filtragem de relevância e **mitigação de *lost-in-the-middle*** (fixando os melhores acertos no início e no fim), retornando páginas numeradas `[n]`.
- **Verificação de citações**: `library_cite_check` valida cada citação `[n]` em uma resposta usando correspondência léxica difusa e similaridade semântica.
- **Diagnóstico de índice**: `library_diagnose` gera histogramas de tamanho de fragmentos, pares quase duplicados, sondas de autorrecuperação e viés de posição; `/library` resume cada biblioteca em uma linha.

## Como funciona

![dsh-library architecture diagram showing the dsh_library storage domain in the center, ingestion pipeline above, hybrid search and re-ranking pipeline below, and external citation/purge verification probes](docs/assets/dsh-library-flow-v5-light.svg)

Os arquivos são lidos via `ctx.fs`, extraídos, fragmentados e deduplicados por hash de conteúdo no domínio de armazenamento `dsh_library` do host (JSON ou SQLite; veja [docs/storage-batching.md](docs/storage-batching.md)). Injeções e expurgos permanecem auditáveis pelos eventos de sessão `library/inject` e `library/purge` (ou logs de chamada de ferramenta do host).

## Comandos, ferramentas e interface

### Superfície de ferramentas e comandos

| Superfície | Argumentos / Entrada | Descrição |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | Ingere `.md`/`.txt`/`.pdf`/`.docx`; retorna `documentId` ou `jobId` em segundo plano |
| `library_remove` | `{ library, documentId }` | Remove um documento e executa a sonda de verificação de expurgo |
| `library_list` | `{ library? }` | Lista metadados de documentos (nunca o texto completo) |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | Resultados ranqueados com `[n]`; `inject: true` injeta no agente chamador |
| `library_cite_check` | `{ library, query, answer }` | Vereditos de validade por citação (difuso + semântico) |
| `library_diagnose` | `{ library }` | Estatísticas de fragmentos, duplicados, autorrecuperação e viés de posição |
| `/library [name]` | Comando | Resumo de documentos/fragmentos em uma linha por biblioteca |

### Exemplo de saída

Executando `library_search({ library: "docs", query: "what is the harness built on", inject: true })`:

```text
Library docs: 2 result(s) for "what is the harness built on"
[1] DeepSeek Harness is a plugin-based agent harness built on vendored Cordis. Everything in the harness is a plugin row inside a cordis.yml composition. The tools/pre-execute waterfall lets plugins gate…
[2] The recipe for sourdough starts with a levain fed the night before. Bulk fermentation takes four to six hours at room temperature. Bake in a dutch oven at 230 degrees Celsius for the first twenty min…
```

Ramo de falha por caminho ilegível `{"path":"/nonexistent/dsh-library-missing.txt","library":"docs"}`:

```text
isError=true; error.message=cannot read "/nonexistent/dsh-library-missing.txt": not found; error.info={"name":"FsError","code":"FS_NOT_FOUND"}
```

## Configuração

Todos os parâmetros são campos `Config` do Schemastery. As 10 chaves mais comuns estão abaixo; veja [docs/configuration.md](docs/configuration.md) para todos os **21 grupos de chaves** e um exemplo completo de patch.

| Chave | Padrão | Significado |
|---|---|---|
| `chunkSize` | `900` | Tamanho da janela deslizante por fragmento em caracteres (<= 4000) |
| `chunkOverlap` | `120` | Sobreposição entre fragmentos adjacentes (deve ser < `chunkSize`) |
| `maxFileBytes` | `5242880` | Tamanho máximo de arquivo aceito por `library_add` |
| `maxSyncChunks` | `360` | Limite de fragmentos acima do qual `library_add` muda para job em segundo plano |
| `embedding.preset` | `custom` | Padrões de preset `hash` / `ollama` / `openai` / `custom` |
| `embedding.provider` | `hash` | Backend de embedding: `hash` (embutido), `command`, `ollama` ou `openai` |
| `search.topK` | `8` | Número final de resultados ranqueados retornados |
| `search.fusion` | `rrf` | `rrf` (BM25 + RRF semântica) ou `weighted` (hybridWeight legado) |
| `search.minRelevance` | `0.15` | Limiar mínimo de pontuação de relevância |
| `injection.enabled` | `true` | Ativa a injeção de `library_search` (orçamento controlado por `injection.maxChars`) |

## Limites de segurança, permissões e limitações

- **Melhor uso**: Construir uma biblioteca local de recuperação offline e verificável sobre Markdown, texto, PDF e Word com checagem de citações `[n]` e sondas de expurgo.
- **Não objetivos**: Sem OCR para PDFs digitalizados ou só de imagem; sem suporte ao `.doc` binário legado (converta para `.docx` antes); sem camada extra de criptografia além do backend de armazenamento do host.
- **Dados e auditabilidade**: Caminhos de arquivo e vetores de embedding nunca entram nos logs de sessão; `library/inject` e `library/purge` gravam metadados leves conforme suporte de envelope do host (caindo com segurança nos logs `tool/call` + `tool/result`). Veja [PRIVACY.md](PRIVACY.md) e [SECURITY.md](SECURITY.md).
- **Limitações conhecidas**: Os embeddings hash embutidos favorecem similaridade léxica em vez de paráfrases semânticas profundas (configure `ollama`, `command` ou `openai` para semântica mais forte); `library_cite_check` verifica citações `[n]` apenas contra páginas de resultados de busca.

## Compatibilidade

| Dimensão | Status |
|---|---|
| **Host** | DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (verificado em `v0.4.0-rc.1`; veja [docs/compatibility.md](docs/compatibility.md)) |
| **Node.js** | `>=24.9.0 <25 || >=26.13.1` (também testado historicamente em `^22.19.0 \|\| >=24.9.0`) |
| **Armazenamento** | Qualquer backend `storage-domain` do host (JSON ou SQLite) |
| **Modelos** | Zero downloads de modelos necessários (embeddings hash determinísticos embutidos) |

## Extensões e recursos avançados

- **Backends de embeddings semânticos**: Altere `embedding.provider` em `cordis.patch.yml` para `ollama` (`nomic-embed-text` local, com fallback automático para `hash` se indisponível), `command` (subprocesso somente argv sem shell) ou `openai` (chave API lida de `embedding.openaiApiKeyEnv`, nunca salva na configuração).
- **Ingestão em segundo plano**: Documentos acima de `maxSyncChunks` (360) retornam automaticamente `{ kind: "background", jobId }` quando `ctx.jobs` está presente; monitore ou cancele com `job_output`, `job_list` e `job_kill`.

## Perguntas frequentes (FAQ)

1. **Onde os fragmentos e índices ficam armazenados? Eles entram nos logs de sessão?**
   Os fragmentos e embeddings ficam no domínio de armazenamento `dsh_library` do host (JSON/SQLite). Caminhos de arquivo e vetores nunca entram nos logs de sessão.
2. **Funciona totalmente offline sem baixar nenhum modelo?**
   Sim. Os embeddings hash embutidos exigem zero downloads e zero acesso à rede; evolua para Ollama local ou embeddings por subprocesso quando precisar.
3. **Como sei que um documento removido realmente sumiu?**
   `library_remove` sonda os fragmentos restantes com assinaturas determinísticas do conteúdo removido e relata explicitamente qualquer acerto residual.
4. **Haverá conflito com nomes de ferramentas ou serviços de outros plugins?**
   Não. Toda ferramenta usa o prefixo `library_`, o comando é `/library` e nenhum hook em cascata é registrado.

## Ecossistema e interoperabilidade

- Distribuição e guias: [Espelho Gitee](https://gitee.com/perrylink/dsh-library) · [dshfind](https://dshfind.com/plugins/PerryLink/dsh-library) · [OpenSSF Scorecard](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-library) · [DSH Market](https://dsh.market/) · [Guia de plugins](https://perrylink.github.io/dsh-plugin-guide/)
- Catálogo completo de todos os 99 plugins PerryLink: [Família de plugins](docs/family.md).

## Desenvolvimento e licença

```sh
pnpm install
pnpm run typecheck && pnpm run typecheck:ci && pnpm test && pnpm run build
pnpm run verify:self-contained && pnpm run verify:artifacts && pnpm run check:readmes && pnpm pack
```

<!-- automd:footer -->
Veja [CONTRIBUTING](CONTRIBUTING.md), [SECURITY](SECURITY.md), [PRIVACY](PRIVACY.md) e [CHANGELOG](CHANGELOG.md). Licenciado sob [Apache-2.0](LICENSE).
<!-- /automd:footer -->
