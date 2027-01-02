# dsh-library

**Verwandelt lokale Markdown-, Text-, PDF- und Word-Dokumente in eine zitierfähige, prüfbare Wissensbibliothek.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-library
```

![Echte Tool-Ergebniskarte von dsh-library in der DSH Web UI mit library_search und 3 [n]-Treffern](docs/assets/dsh-library-tool-card-2026-12-13.png)

## Einführung

`dsh-library` bietet eine Offline-First-Dokumentenbibliothek für DeepSeek Harness: `.md`, `.txt`, `.pdf` und `.docx` per Pfad einlesen, in Sliding-Window-Chunks zerlegen, lokal einbetten und im Host-Speicherbereich `dsh_library` ablegen. Die Suche kombiniert BM25 + semantisches RRF, MMR-Diversitäts-Reranking und Lost-in-the-Middle-Vermeidung samt Zitatprüfung (`library_cite_check`) und Lösch-Residuen-Probe (`library_remove`). Standardmäßig ohne Modell-Download und ohne Netzwerkzugriff.

## Schnellstart

```sh
dsh plugin --profile web add dsh-library
```

Bitten Sie danach den Agenten, ein Dokument hinzuzufügen und mit `[n]`-Zitaten zu antworten, oder prüfen Sie den Bestand mit `/library`.

## Kernfunktionen

- **Dokumentverwaltung & Löschprüfung**: `library_add` nutzt unveränderte Indizes wieder und wechselt über `maxSyncChunks` (360) in den Hintergrund; `library_remove` prüft nach dem Löschen per deterministischer Signatur auf Rückstände; `library_list` liefert nur Metadaten.
- **Hybride Suchpipeline**: `library_search` vereint BM25 + semantisches RRF, zh-en-Abfragebrücke, MMR-Reranking, Relevanzfilter und Kopf/Ende-Verankerung.
- **Einzelzitat-Prüfung**: `library_cite_check` validiert jedes `[n]`-Zitat per Fuzzy-Lexik und semantischer Ähnlichkeit.
- **Index-Diagnose**: `library_diagnose` zeigt Chunk-Verteilung, Fast-Duplikate, Selbstsuche und Positions-Bias; `/library` fasst jede Bibliothek einzeilig zusammen.

## Funktionsweise

![Architekturdiagramm dsh-library: Speicherbereich dsh_library, Ingestion-Pipeline, hybride Suche und Prüf-Proben](docs/assets/dsh-library-flow-v5-light.svg)

Dateien werden über `ctx.fs` gelesen, extrahiert, gechunkt und per Inhalts-Hash dedupliziert in `dsh_library` gespeichert (JSON oder SQLite, siehe [docs/storage-batching.md](docs/storage-batching.md)). Injektionen und Löschungen bleiben auditierbar.

## Befehle, Tools & Oberfläche

| Oberfläche | Argumente / Einstieg | Beschreibung |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | Liest `.md`/`.txt`/`.pdf`/`.docx` ein, liefert `documentId` oder `jobId` |
| `library_remove` | `{ library, documentId }` | Löscht ein Dokument und führt die Lösch-Probe aus |
| `library_list` | `{ library? }` | Listet Dokument-Metadaten (niemals Volltext) |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | Liefert `[n]`-Treffer; `inject: true` injiziert in den Agenten |
| `library_cite_check` | `{ library, query, answer }` | Prüft jedes `[n]`-Zitat einer Antwort |
| `library_diagnose` | `{ library }` | Chunk-Statistik, Duplikate, Selbstsuche und Positions-Bias |
| `/library [name]` | Befehl | Einzeilige Zusammenfassung pro Bibliothek |

## Konfiguration

Unten stehen die 10 wichtigsten Schlüssel; alle 21 Gruppen sind in [docs/configuration.md](docs/configuration.md) beschrieben.

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `chunkSize` | `900` | Sliding-Window-Chunkgröße in Zeichen (<= 4000) |
| `chunkOverlap` | `120` | Überlappung benachbarter Chunks (< `chunkSize`) |
| `maxFileBytes` | `5242880` | Maximale Dateigröße für `library_add` |
| `maxSyncChunks` | `360` | Chunk-Schwelle für automatische Hintergrund-Ingestion |
| `embedding.preset` | `custom` | Schnell-Preset `hash` / `ollama` / `openai` / `custom` |
| `embedding.provider` | `hash` | Embedding-Backend: `hash` (eingebaut), `command`, `ollama`, `openai` |
| `search.topK` | `8` | Endgültige Anzahl zurückgegebener Treffer |
| `search.fusion` | `rrf` | `rrf` (BM25 + semantisches RRF) oder `weighted` |
| `search.minRelevance` | `0.15` | Minimaler Relevanz-Schwellenwert |
| `injection.enabled` | `true` | Schaltet `library_search`-Injektion um (Budget über `injection.maxChars`) |

## Sicherheitsgrenzen, Berechtigungen & Einschränkungen

- **Berechtigungen**: `fs:read`, `subprocess:spawn`, `session:append`, `storage:write`, `network:none`, `native-code:none`; unterliegt dem Workspace-Pfadgate und verändert keine Quelldateien.
- **Nicht-Ziele**: Kein OCR für gescannte PDFs, kein altes binäres `.doc` (vorher nach `.docx` konvertieren), keine Zusatzverschlüsselung über den Host-Speicher hinaus.
- **Datenschutz**: Dateipfade und Vektoren gelangen nie in Sitzungslogs ([PRIVACY.md](PRIVACY.md), [SECURITY.md](SECURITY.md)).

## Kompatibilität

DSH `>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Speicher JSON / SQLite · Kein Modell-Download · Lizenz `Apache-2.0`

## Erweiterungen & Fortgeschrittene Nutzung

- **Semantische Embeddings**: `embedding.provider` in `cordis.patch.yml` auf lokales `ollama` (automatischer Fallback auf `hash`), shellfreien Subprozess `command` oder `openai` (Key aus Umgebungsvariable) umstellen.
- **Hintergrund-Ingestion**: Über `maxSyncChunks` (360) liefert `library_add` `{ kind: "background", jobId }` zur Überwachung mit `job_output`/`job_list`/`job_kill`.

## FAQ

1. **Wo liegen Chunks und Indizes? Landen sie in Sitzungslogs?** Im Host-Speicher `dsh_library`; Pfade und Vektoren werden nie geloggt.
2. **Funktioniert es komplett offline?** Ja, das eingebaute deterministische Hash-Embedding läuft ohne Downloads und ohne Netz.
3. **Wie stelle ich sicher, dass gelöschte Dokumente wirklich entfernt wurden?** `library_remove` sucht mit deterministischen Signaturen nach Resten und meldet jeden Fund.

## Ökosystem & Interoperabilität

`dsh-library` ist Teil der PerryLink-DSH-Plugin-Familie; alle Tools nutzen das Präfix `library_` ohne Konflikte ([docs/family.md](docs/family.md)).

## Entwicklung & Lizenz

```sh
pnpm install
pnpm run check
```

Lizenziert unter [Apache-2.0](LICENSE).
