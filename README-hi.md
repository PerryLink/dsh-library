# dsh-library

[![npm](https://img.shields.io/npm/v/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-library/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-library/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-library?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-library?ref=badge)

**स्थानीय Markdown, सादे टेक्स्ट, PDF और Word दस्तावेज़ों को उद्धरण योग्य और सत्यापन योग्य रिट्रीवल लाइब्रेरी में बदलें।**
*把本地 Markdown、纯文本、PDF 与 Word 文档变成带引用编号、可逐条核验的检索库。*

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (सत्यापित `v0.4.0-rc.1`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · कम्युनिटी प्लगइन, DeepSeek से संबद्ध नहीं · [简体中文](README.md) | [English](README-en.md) | [Español](README-es.md) | [Português](README-pt.md) | हिन्दी
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **24,391** (2026-08-16 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-08-16:2026-12-21/dsh-library); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-library
```

![Real tool-result card of dsh-library in DSH Web GUI showing library_search inputs and 3 [n]-marked result snippets](docs/assets/dsh-library-tool-card-2026-12-13.png)

## अवलोकन

`dsh-library` DeepSeek Harness के लिए एक ऑफ़लाइन-प्रथम स्थानीय दस्तावेज़ नॉलेज बेस प्रदान करता है: पथ द्वारा `.md`, `.txt`, `.pdf` और `.docx` फ़ाइलें इनजेस्ट करें, उन्हें होस्ट के `dsh_library` स्टोरेज डोमेन में चंक और एम्बेड करें, BM25 + सिमेंटिक फ़्यूज़न, MMR डाइवर्सिटी री-रैंकिंग और lost-in-the-middle बचाव के साथ खोजें, तथा `[n]` उद्धरणों (`library_cite_check`) और विलोपन पूर्णता (`library_remove`) दोनों को सत्यापित करें।

> **नोट:** डिफ़ॉल्ट रूप से शून्य मॉडल डाउनलोड और शून्य नेटवर्क अनुरोध — स्कोरिंग निर्धारक स्थानीय हैश एम्बेडिंग और शाब्दिक गणित पर चलती है।

## त्वरित शुरुआत

```sh
# 1. इंस्टॉल करें (एक चुनें)
dsh plugin --profile web add dsh-library
# या git चैनल: dsh plugin --profile web add github:PerryLink/dsh-library
# या स्थानीय tarball: dsh plugin --profile web add ./dsh-library-<version>.tgz

# 2. सत्यापित करें कि प्रोफ़ाइल पंक्ति माउंट है
dsh --profile web --dump-config | grep -A2 'id: dsh-library'
# Windows PowerShell
dsh --profile web --dump-config | Select-String 'id: dsh-library'
```

फिर एजेंट से दस्तावेज़ इनजेस्ट करने और उद्धरणों के साथ उत्तर देने के लिए कहें:

```text
> Add ./docs/spec.md to the docs library, then explain what the spec says about retries using [n] citations.
```

> **सुझाव:** आप कैटलॉग स्रोत `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` का उपयोग करके DSH Desktop Market से भी इंस्टॉल कर सकते हैं। यदि pnpm `esbuild` के लिए `ERR_PNPM_IGNORED_BUILDS` रिपोर्ट करता है, तो `dsh` CLI द्वारा प्रिंट किए गए स्निपेट को `pnpm-workspace.yaml` में जोड़ें।

### अनुमतियाँ, नेटवर्क और लागत एक नज़र में

| मद | विवरण |
|---|---|
| **स्थानीय अनुमतियाँ** | `fs:read`, `subprocess:spawn`, `session:append`, `storage:write`, `network:none`, `native-code:none`; पठन वर्कस्पेस पथ नियमों द्वारा नियंत्रित है और स्रोत फ़ाइलों को कभी नहीं लिखता |
| **मॉडल और संदर्भ** | चंकिंग, खोज, MMR री-रैंकिंग और उद्धरण जांच स्थानीय हैं (0 LLM कॉल); अपरिवर्तित दस्तावेज़ स्वतः अपने इंडेक्स का पुन: उपयोग करते हैं |
| **बाहरी कॉल और लागत** | `Free` (डिफ़ॉल्ट रूप से शून्य नेटवर्क; वैकल्पिक स्थानीय Ollama या OpenAI-संगत `/embeddings` एंडपॉइंट) |
| **अनइंस्टॉल** | `dsh plugin --profile web remove dsh-library` |

## मुख्य क्षमताएँ

- **दस्तावेज़ प्रबंधन और पर्ज सत्यापन**: `library_add` पथ से इनजेस्ट करता है (PDF/docx टेक्स्ट निकालता है, अपरिवर्तित इंडेक्स पुन: उपयोग करता है, और `maxSyncChunks`, डिफ़ॉल्ट 360 से ऊपर बैकग्राउंड जॉब पर स्विच करता है); `library_remove` किसी भी अवशेष का पता लगाने के लिए निर्धारक सिग्नेचर से शेष चंक की जांच करता है; `library_list` केवल मेटाडेटा लौटाता है।
- **हाइब्रिड रिट्रीवल पाइपलाइन**: `library_search` **BM25 + सिमेंटिक Reciprocal Rank Fusion (RRF)**, ऑडिटेबल zh-en क्वेरी ब्रिज, MMR डाइवर्सिटी री-रैंकिंग, प्रासंगिकता फ़िल्टरिंग और **lost-in-the-middle बचाव** (शीर्ष परिणामों को शुरुआत और अंत में पिन करना) को जोड़कर `[n]`-क्रमांकित पृष्ठ लौटाता है।
- **उद्धरण सत्यापन**: `library_cite_check` फ़ज़ी लेक्सिकल मिलान और सिमेंटिक समानता का उपयोग करके उत्तर में प्रत्येक `[n]` उद्धरण को सत्यापित करता है।
- **इंडेक्स निदान**: `library_diagnose` चंक-आकार हिस्टोग्राम, लगभग-डुप्लिकेट जोड़े, स्व-रिट्रीवल प्रोब और स्थिति पूर्वाग्रह रिपोर्ट करता है; `/library` प्रत्येक लाइब्रेरी को एक पंक्ति में सारांशित करता है।

## यह कैसे काम करता है

![dsh-library architecture diagram showing the dsh_library storage domain in the center, ingestion pipeline above, hybrid search and re-ranking pipeline below, and external citation/purge verification probes](docs/assets/dsh-library-flow-v5-light.svg)

फ़ाइलें `ctx.fs` के माध्यम से पढ़ी जाती हैं, निकाली जाती हैं, चंक की जाती हैं और सामग्री हैश द्वारा होस्ट `dsh_library` स्टोरेज डोमेन (JSON या SQLite; देखें [docs/storage-batching.md](docs/storage-batching.md)) में डी-डुप्लिकेट की जाती हैं। इंजेक्शन और पर्ज `library/inject` व `library/purge` सत्र इवेंट (या होस्ट टूल-कॉल लॉग) के माध्यम से ऑडिट करने योग्य रहते हैं।

## कमांड, टूल और UI

### टूल और कमांड सतह

| सतह | तर्क / प्रविष्टि | विवरण |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | `.md`/`.txt`/`.pdf`/`.docx` इनजेस्ट करें; `documentId` या बैकग्राउंड `jobId` लौटाता है |
| `library_remove` | `{ library, documentId }` | दस्तावेज़ हटाएं और पर्ज-सत्यापन प्रोब चलाएं |
| `library_list` | `{ library? }` | दस्तावेज़ मेटाडेटा सूचीबद्ध करें (कभी मुख्य टेक्स्ट नहीं) |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | रैंक किए गए `[n]`-चिह्नित परिणाम; `inject: true` कॉल करने वाले एजेंट में इंजेक्ट करता है |
| `library_cite_check` | `{ library, query, answer }` | प्रति-उद्धरण मान्य/अमान्य निर्णय (फ़ज़ी + सिमेंटिक) |
| `library_diagnose` | `{ library }` | चंक आँकड़े, डुप्लिकेट, स्व-रिट्रीवल और स्थिति पूर्वाग्रह |
| `/library [name]` | कमांड | प्रति लाइब्रेरी एक-पंक्ति दस्तावेज़/चंक सारांश |

### उदाहरण आउटपुट

`library_search({ library: "docs", query: "what is the harness built on", inject: true })` चलाने पर:

```text
Library docs: 2 result(s) for "what is the harness built on"
[1] DeepSeek Harness is a plugin-based agent harness built on vendored Cordis. Everything in the harness is a plugin row inside a cordis.yml composition. The tools/pre-execute waterfall lets plugins gate…
[2] The recipe for sourdough starts with a levain fed the night before. Bulk fermentation takes four to six hours at room temperature. Bake in a dutch oven at 230 degrees Celsius for the first twenty min…
```

अपठनीय पथ विफलता शाखा `{"path":"/nonexistent/dsh-library-missing.txt","library":"docs"}`:

```text
isError=true; error.message=cannot read "/nonexistent/dsh-library-missing.txt": not found; error.info={"name":"FsError","code":"FS_NOT_FOUND"}
```

## कॉन्फ़िगरेशन

सभी विकल्प Schemastery `Config` फ़ील्ड हैं। 10 सबसे सामान्य कुंजियाँ नीचे दी गई हैं; सभी **21 कुंजी समूहों** और पूर्ण पैच उदाहरण के लिए [docs/configuration.md](docs/configuration.md) देखें।

| कुंजी | डिफ़ॉल्ट | अर्थ |
|---|---|---|
| `chunkSize` | `900` | वर्णों में स्लाइडिंग-विंडो चंक आकार (<= 4000) |
| `chunkOverlap` | `120` | आसन्न चंक के बीच ओवरलैप (`chunkSize` से कम होना चाहिए) |
| `maxFileBytes` | `5242880` | `library_add` द्वारा स्वीकृत अधिकतम फ़ाइल आकार |
| `maxSyncChunks` | `360` | चंक सीमा जिसके ऊपर `library_add` बैकग्राउंड जॉब पर स्विच होता है |
| `embedding.preset` | `custom` | `hash` / `ollama` / `openai` / `custom` प्रीसेट डिफ़ॉल्ट |
| `embedding.provider` | `hash` | एम्बेडिंग बैकएंड: `hash` (अंतर्निहित), `command`, `ollama`, या `openai` |
| `search.topK` | `8` | लौटाए जाने वाले रैंक परिणामों की अंतिम संख्या |
| `search.fusion` | `rrf` | `rrf` (BM25 + सिमेंटिक RRF) या `weighted` (विरासती hybridWeight) |
| `search.minRelevance` | `0.15` | न्यूनतम प्रासंगिकता स्कोर सीमा |
| `injection.enabled` | `true` | `library_search` इंजेक्शन टॉगल (`injection.maxChars` द्वारा नियंत्रित बजट) |

## सुरक्षा सीमाएँ, अनुमतियाँ और सीमाएँ

- **सर्वोत्तम उपयोग**: `[n]` उद्धरण जांच और पर्ज प्रोब के साथ Markdown, टेक्स्ट, PDF और Word फ़ाइलों पर एक ऑफ़लाइन, सत्यापन योग्य स्थानीय रिट्रीवल लाइब्रेरी बनाना।
- **गैर-लक्ष्य**: स्कैन किए गए या केवल-छवि PDF के लिए OCR नहीं; पुराने बाइनरी `.doc` का समर्थन नहीं (पहले `.docx` में बदलें); होस्ट स्टोरेज बैकएंड के बाहर कोई अतिरिक्त एन्क्रिप्शन परत नहीं।
- **डेटा और ऑडिटेबिलिटी**: फ़ाइल पथ और एम्बेडिंग वेक्टर कभी सत्र लॉग में प्रवेश नहीं करते; `library/inject` और `library/purge` होस्ट एनवलप समर्थन के अधीन हल्का मेटाडेटा लिखते हैं (स्वच्छ रूप से `tool/call` + `tool/result` लॉग पर फ़ॉलबैक करते हुए)। देखें [PRIVACY.md](PRIVACY.md) और [SECURITY.md](SECURITY.md)।
- **ज्ञात सीमाएँ**: अंतर्निहित हैश एम्बेडिंग गहरे पैराफ़्रेज़ अर्थ की तुलना में शाब्दिक समानता को प्राथमिकता देते हैं (मजबूत सिमेंटिक्स के लिए `ollama`, `command`, या `openai` कॉन्फ़िगर करें); `library_cite_check` केवल खोज परिणाम पृष्ठों के विरुद्ध `[n]` उद्धरणों को सत्यापित करता है।

## संगतता

| आयाम | स्थिति |
|---|---|
| **होस्ट** | DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (`v0.4.0-rc.1` पर सत्यापित; देखें [docs/compatibility.md](docs/compatibility.md)) |
| **Node.js** | `>=24.9.0 <25 || >=26.13.1` (ऐतिहासिक रूप से `^22.19.0 \|\| >=24.9.0` पर भी परीक्षित) |
| **स्टोरेज** | कोई भी होस्ट `storage-domain` बैकएंड (JSON या SQLite) |
| **मॉडल** | शून्य मॉडल डाउनलोड आवश्यक (अंतर्निहित निर्धारक हैश एम्बेडिंग) |

## एक्सटेंशन और उन्नत उपयोग

- **सिमेंटिक एम्बेडिंग बैकएंड**: `cordis.patch.yml` में `embedding.provider` को `ollama` (स्थानीय `nomic-embed-text`, अनुपलब्ध होने पर स्वतः `hash` पर फ़ॉलबैक), `command` (शेल के बिना argv-only सबप्रोसेस), या `openai` (API कुंजी `embedding.openaiApiKeyEnv` से पढ़ी जाती है, कॉन्फ़िग में कभी संग्रहीत नहीं) पर स्विच करें।
- **बैकग्राउंड इनजेशन**: `maxSyncChunks` (360) से अधिक बड़े दस्तावेज़ `ctx.jobs` मौजूद होने पर स्वतः `{ kind: "background", jobId }` लौटाते हैं; `job_output`, `job_list` और `job_kill` से निगरानी या रद्द करें।

## सामान्य प्रश्न (FAQ)

1. **चंक और इंडेक्स कहाँ संग्रहीत होते हैं? क्या वे सत्र लॉग में जाते हैं?**
   चंक और एम्बेडिंग होस्ट `dsh_library` स्टोरेज डोमेन (JSON/SQLite) में रहते हैं। फ़ाइल पथ और वेक्टर कभी सत्र लॉग में नहीं जाते।
2. **क्या यह बिना किसी मॉडल को डाउनलोड किए पूरी तरह ऑफ़लाइन काम करता है?**
   हाँ। अंतर्निहित हैश एम्बेडिंग के लिए शून्य डाउनलोड और शून्य नेटवर्क पहुंच चाहिए; ज़रूरत पड़ने पर स्थानीय Ollama या सबप्रोसेस एम्बेडिंग पर अपग्रेड करें।
3. **मुझे कैसे पता चलेगा कि हटाया गया दस्तावेज़ वास्तव में हट गया है?**
   `library_remove` हटाई गई सामग्री के निर्धारक सिग्नेचर से शेष चंक की जांच करता है और किसी भी अवशेष मिलान की स्पष्ट रिपोर्ट करता है।
4. **क्या यह अन्य प्लगइन के टूल नामों या सेवाओं के साथ टकराएगा?**
   नहीं। प्रत्येक टूल `library_` उपसर्ग का उपयोग करता है, कमांड `/library` है, और कोई वॉटरफ़ॉल हुक पंजीकृत नहीं है।

## पारिस्थितिकी तंत्र और अंतर-संचालनीयता

- वितरण और गाइड: [Gitee मिरर](https://gitee.com/perrylink/dsh-library) · [dshfind](https://dshfind.com/plugins/PerryLink/dsh-library) · [OpenSSF Scorecard](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-library) · [DSH Market](https://dsh.market/) · [प्लगइन गाइड](https://perrylink.github.io/dsh-plugin-guide/)
- सभी 99 PerryLink प्लगइन का पूर्ण कैटलॉग: [प्लगइन परिवार](docs/family.md)।

## विकास और लाइसेंस

```sh
pnpm install
pnpm run typecheck && pnpm run typecheck:ci && pnpm test && pnpm run build
pnpm run verify:self-contained && pnpm run verify:artifacts && pnpm run check:readmes && pnpm pack
```

<!-- automd:footer -->
देखें [CONTRIBUTING](CONTRIBUTING.md), [SECURITY](SECURITY.md), [PRIVACY](PRIVACY.md), और [CHANGELOG](CHANGELOG.md)। [Apache-2.0](LICENSE) के तहत लाइसेंस प्राप्त।
<!-- /automd:footer -->
