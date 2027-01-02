# dsh-library

**Transformez vos documents locaux Markdown, texte, PDF et Word en bibliothèque de recherche citable et vérifiable.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-library
```

![Carte de résultat réelle dsh-library dans DSH Web UI montrant library_search et 3 extraits numérotés [n]](docs/assets/dsh-library-tool-card-2026-12-13.png)

## Introduction

`dsh-library` offre une base documentaire locale hors ligne pour DeepSeek Harness : importez des fichiers `.md`, `.txt`, `.pdf` et `.docx` par chemin, découpez-les et indexez-les dans le domaine de stockage hôte `dsh_library`, puis interrogez-les avec fusion BM25 + sémantique (RRF), réordonnancement MMR, évitement du « lost-in-the-middle », vérification de citations `[n]` (`library_cite_check`) et sonde de purge (`library_remove`). Par défaut : zéro téléchargement de modèle et zéro requête réseau.

## Démarrage rapide

```sh
dsh plugin --profile web add dsh-library
```

Demandez ensuite à l'agent d'ajouter un document et de répondre avec des citations `[n]`, ou utilisez `/library` pour résumer chaque bibliothèque.

## Fonctionnalités clés

- **Gestion documentaire et vérification de purge** : `library_add` réutilise les index inchangés et passe en tâche d'arrière-plan au-delà de `maxSyncChunks` (360) ; `library_remove` sonde les fragments restants par signature déterministe ; `library_list` ne renvoie que les métadonnées.
- **Pipeline de recherche hybride** : `library_search` combine BM25 + RRF sémantique, pont de requête zh-en, diversité MMR, seuil de pertinence et ancrage tête/queue.
- **Vérification de citations** : `library_cite_check` vérifie chaque citation `[n]` par correspondance lexicale floue et similarité sémantique.
- **Diagnostics d'index** : `library_diagnose` rapporte la distribution des fragments, les quasi-doublons, l'auto-recherche et le biais de position ; `/library` affiche un résumé sur une ligne.

## Fonctionnement

![Diagramme d'architecture dsh-library : domaine dsh_library, pipeline d'ingestion, recherche hybride et sondes de vérification](docs/assets/dsh-library-flow-v5-light.svg)

Les fichiers sont lus via `ctx.fs`, extraits, découpés et dédupliqués par empreinte dans `dsh_library` (JSON ou SQLite ; voir [docs/storage-batching.md](docs/storage-batching.md)). Les injections et purges restent auditables.

## Commandes, outils et interface

| Surface | Arguments / Entrée | Description |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | Ingère `.md`/`.txt`/`.pdf`/`.docx`, retourne `documentId` ou `jobId` |
| `library_remove` | `{ library, documentId }` | Supprime un document et exécute la sonde de purge |
| `library_list` | `{ library? }` | Liste les métadonnées (jamais le corps du texte) |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | Résultats classés `[n]` ; `inject: true` injecte dans l'agent |
| `library_cite_check` | `{ library, query, answer }` | Verdicts valide/invalide par citation `[n]` |
| `library_diagnose` | `{ library }` | Statistiques, doublons, auto-recherche et biais de position |
| `/library [name]` | Commande | Résumé sur une ligne par bibliothèque |

## Configuration

Les 10 clés principales figurent ci-dessous ; les 21 groupes complets sont documentés dans [docs/configuration.md](docs/configuration.md).

| Clé | Défaut | Signification |
|---|---|---|
| `chunkSize` | `900` | Taille de fenêtre glissante en caractères (<= 4000) |
| `chunkOverlap` | `120` | Chevauchement entre fragments adjacents (< `chunkSize`) |
| `maxFileBytes` | `5242880` | Taille maximale d'un fichier accepté |
| `maxSyncChunks` | `360` | Seuil au-delà duquel `library_add` bascule en arrière-plan |
| `embedding.preset` | `custom` | Préréglage `hash` / `ollama` / `openai` / `custom` |
| `embedding.provider` | `hash` | Moteur d'embeddings : `hash` (intégré), `command`, `ollama`, `openai` |
| `search.topK` | `8` | Nombre final de résultats retournés |
| `search.fusion` | `rrf` | `rrf` (BM25 + RRF sémantique) ou `weighted` |
| `search.minRelevance` | `0.15` | Seuil minimal de pertinence |
| `injection.enabled` | `true` | Active l'injection `library_search` (budget via `injection.maxChars`) |

## Limites de sécurité, permissions et restrictions connues

- **Permissions** : `fs:read`, `subprocess:spawn`, `session:append`, `storage:write`, `network:none`, `native-code:none` ; garde de chemin de l'espace de travail sans modifier les fichiers sources.
- **Hors périmètre** : pas d'OCR pour PDF scannés, pas d'ancien `.doc` binaire (convertir en `.docx`), pas de chiffrement supplémentaire au-delà du stockage hôte.
- **Confidentialité** : chemins de fichiers et vecteurs n'entrent jamais dans les journaux de session ([PRIVACY.md](PRIVACY.md), [SECURITY.md](SECURITY.md)).

## Compatibilité

DSH `>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Stockage JSON / SQLite · Zéro téléchargement de modèle · Licence `Apache-2.0`

## Extensions et usage avancé

- **Embeddings sémantiques** : passez `embedding.provider` à `ollama` (repli automatique sur `hash`), `command` (sous-processus sans shell) ou `openai` (clé lue par variable d'environnement).
- **Ingestion en arrière-plan** : au-dessus de `maxSyncChunks` (360), retourne `{ kind: "background", jobId }`, suivi via `job_output`/`job_list`/`job_kill`.

## FAQ

1. **Où sont stockés les index ? Entrent-ils dans les journaux ?** Dans le domaine hôte `dsh_library` ; chemins et vecteurs n'entrent jamais dans les journaux.
2. **Fonctionne-t-il totalement hors ligne ?** Oui, l'embedding par hachage déterministe intégré ne nécessite ni téléchargement ni réseau.
3. **Comment vérifier qu'un document supprimé a bien disparu ?** `library_remove` sonde les fragments restants avec des signatures déterministes et signale tout résidu.

## Écosystème et interopérabilité

`dsh-library` appartient à la famille PerryLink DSH ; tous ses outils portent le préfixe `library_` sans conflit ([docs/family.md](docs/family.md)).

## Développement et licence

```sh
pnpm install
pnpm run check
```

Publié sous licence [Apache-2.0](LICENSE).
