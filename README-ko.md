# dsh-library

**로컬 Markdown, 일반 텍스트, PDF, Word 문서를 인용 번호와 검증 기능이 포함된 검색 라이브러리로 전환합니다.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-library
```

![DSH Web UI의 실제 dsh-library 도구 결과 카드: library_search 입력과 [n] 표시된 3개 검색 스니펫](docs/assets/dsh-library-tool-card-2026-12-13.png)

## 소개

`dsh-library`는 DeepSeek Harness용 오프라인 우선 로컬 문서 지식 베이스입니다. 경로로 `.md`, `.txt`, `.pdf`, `.docx` 파일을 가져와 슬라이딩 윈도우 청킹과 로컬 임베딩을 거쳐 호스트 `dsh_library` 스토리지에 저장하며, BM25 + 시맨틱 RRF 융합, MMR 다양성 재정렬, 중간 손실 회피를 적용해 `[n]` 출처가 붙은 결과를 반환합니다. 기본값은 모델 다운로드 0, 네트워크 요청 0입니다.

## 빠른 시작

```sh
dsh plugin --profile web add dsh-library
```

설치 후 채팅에서 문서 추가 및 `[n]` 인용 기반 질문을 실행하거나 `/library` 명령으로 라이브러리 요약을 확인할 수 있습니다.

## 핵심 기능

- **문서 관리 및 삭제 검증**: `library_add`는 변경 없는 문서의 인덱스를 재사용하며 `maxSyncChunks`(기본 360) 초과 시 백그라운드 작업으로 전환합니다. `library_remove`는 삭제 후 결정적 서명으로 잔여 청크를 탐지하고 `library_list`는 메타데이터만 반환합니다.
- **하이브리드 검색 파이프라인**: `library_search`는 BM25 + 시맨틱 RRF, 중영 쿼리 브리지, MMR 다양성 재정렬, 관련성 임계 필터, 선두/말미 고정 배치를 결합합니다.
- **인용 개별 검증**: `library_cite_check`는 퍼지 어휘 일치와 시맨틱 유사도로 답변의 모든 `[n]` 인용 유효성을 판정합니다.
- **인덱스 진단**: `library_diagnose`가 청크 분포·근사 중복·자가 검색·위치 편향을 보고하며 `/library`가 한 줄 요약을 제공합니다.

## 동작 원리

![dsh-library 아키텍처 다이어그램: dsh_library 스토리지, 수집 파이프라인, 하이브리드 검색·재정렬 파이프라인, 인용 및 삭제 검증 프로브](docs/assets/dsh-library-flow-v5-light.svg)

문서는 호스트 `ctx.fs` 경로 가드를 거쳐 텍스트 추출·청킹·해시 중복 제거 후 `dsh_library` 스토리지(JSON 또는 SQLite, [docs/storage-batching.md](docs/storage-batching.md))에 저장되며, 주입과 삭제는 감사 로그로 추적됩니다.

## 명령, 도구 및 UI

| 항목 | 인수 / 진입점 | 설명 |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | `.md`/`.txt`/`.pdf`/`.docx` 수집 후 `documentId` 또는 `jobId` 반환 |
| `library_remove` | `{ library, documentId }` | 문서 삭제 및 잔여 검증 프로브 실행 |
| `library_list` | `{ library? }` | 문서 메타데이터만 나열(본문 미포함) |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | `[n]` 표시된 순위 결과 반환(`inject: true` 시 에이전트 주입) |
| `library_cite_check` | `{ library, query, answer }` | 답변 내 `[n]` 인용별 유효/무효 판정 |
| `library_diagnose` | `{ library }` | 청크 통계, 중복, 자가 검색, 위치 편향 진단 |
| `/library [name]` | 명령 | 라이브러리별 문서/청크 한 줄 요약 |

## 설정

가장 자주 쓰는 10개 핵심 키입니다. 전체 21개 키 그룹은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

| 키 | 기본값 | 설명 |
|---|---|---|
| `chunkSize` | `900` | 슬라이딩 윈도우 청크 크기(문자 수, <= 4000) |
| `chunkOverlap` | `120` | 인접 청크 중첩 길이(`chunkSize`보다 작아야 함) |
| `maxFileBytes` | `5242880` | 단일 파일 최대 크기(초과 시 거부) |
| `maxSyncChunks` | `360` | 초과 시 백그라운드 작업으로 전환되는 청크 수 기준 |
| `embedding.preset` | `custom` | `hash` / `ollama` / `openai` / `custom` 프리셋 |
| `embedding.provider` | `hash` | 임베딩 백엔드: `hash`(내장), `command`, `ollama`, `openai` |
| `search.topK` | `8` | 최종 반환 결과 수 |
| `search.fusion` | `rrf` | `rrf`(BM25 + 시맨틱 RRF) 또는 `weighted` |
| `search.minRelevance` | `0.15` | 최소 관련성 점수 임계값 |
| `injection.enabled` | `true` | `library_search` 주입 토글(예산은 `injection.maxChars` 제어) |

## 보안 경계, 권한 및 알려진 제한

- **권한**: `fs:read`, `subprocess:spawn`, `session:append`, `storage:write`, `network:none`, `native-code:none`. 워크스페이스 경로 가드를 준수하며 원본 파일을 수정하지 않습니다.
- **비적용 범위**: 스캔/이미지 PDF OCR, 구형 바이너리 `.doc`(먼저 `.docx`로 변환), 호스트 스토리지 외 별도 암호화는 지원하지 않습니다.
- **개인정보 및 감사**: 파일 경로와 임베딩 벡터는 세션 로그에 기록되지 않습니다([PRIVACY.md](PRIVACY.md), [SECURITY.md](SECURITY.md)).

## 호환성

DSH `>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 스토리지 JSON / SQLite · 모델 다운로드 불필요 · 라이선스 `Apache-2.0`

## 확장 및 고급 활용

- **시맨틱 임베딩 업그레이드**: `cordis.patch.yml`에서 `embedding.provider`를 로컬 `ollama`(불가 시 자동 `hash` 폴백), 셸 없는 서브프로세스 `command`, 또는 환경 변수 키를 쓰는 `openai`로 전환할 수 있습니다.
- **대용량 문서 백그라운드 수집**: `maxSyncChunks`(360) 초과 시 `{ kind: "background", jobId }`를 반환하며 `job_output`/`job_list`/`job_kill`로 관리합니다.

## FAQ

1. **청크와 인덱스는 어디에 저장되며 세션 로그에 남나요?** 호스트 `dsh_library` 스토리지에 저장되며 파일 경로와 벡터는 세션 로그에 남지 않습니다.
2. **모델 다운로드나 네트워크 없이 동작하나요?** 네, 기본 결정적 해시 임베딩은 완전 오프라인으로 동작합니다.
3. **삭제된 문서가 완전히 지워졌는지 어떻게 확인하나요?** `library_remove`가 삭제 내용의 결정적 서명으로 잔여 청크를 탐지해 그대로 보고합니다.

## 생태계 및 상호운용성

`dsh-library`는 PerryLink DSH 플러그인 제품군의 일부이며 모든 도구에 `library_` 접두사를 사용해 충돌하지 않습니다([docs/family.md](docs/family.md)).

## 개발 및 라이선스

```sh
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) 라이선스로 배포됩니다.
