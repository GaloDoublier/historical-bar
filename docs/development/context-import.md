# Imported planning context

## Current context handoff — 2027-01-01

The [conversation room refactor](conversation-room-refactor.md) is the approved local specification for the next visual refinement. It is based on the current application source and complements the implemented acting system; it does not change the backend or require synchronization with the historical planning repository. Assets and implementation remain pending.

## Previous context handoff — 2026-12-29

Frontend V1 is merged in main (PR #3). The [backend/Gemini plan](backend-llm-plan.md) and updated product vision/agent guide are the operative local context for the next phase. This update records decisions only; the planning repository is not automatically updated.

## Previous context handoff — 2026-12-23

The October import below was a **static snapshot**, not a linked repository or automatic sync. The then-current A1.5 UI/UX task is documented directly in this repository in [frontend-visual-redesign.md](frontend-visual-redesign.md), with updated main-menu/character-creation specs, guidelines and root AGENTS.md. The same redesign document and feature specs are maintained in the planning repository. Agents working here should read these local files and do not need access to the planning repo. Future updates to product decisions must explicitly update the relevant local context; there is no automatic cross-repo sync.

## Historical import — 2026-10-15

Source: [GaloDoublier/RAG-proyect-context](https://github.com/GaloDoublier/RAG-proyect-context)

- Imported on 2026-10-15 through the authenticated GitHub connection.
- Source snapshot: [`a59cd6f7dfbd7bc94b39c53bfccf9dc97f16210c`](https://github.com/GaloDoublier/RAG-proyect-context/tree/a59cd6f7dfbd7bc94b39c53bfccf9dc97f16210c).
- The source `AGENTS.md` was read and adapted into the implementation repository's root `AGENTS.md`.
- The six Markdown documents listed below and the reference README were copied unchanged. Their Git blob hashes were checked against this snapshot.
- All twelve reference images were downloaded from this snapshot and verified against their original Git blob hashes. None are used by the application.
- No required context is missing. No additional backend/RAG architecture documents or ADRs were imported.

## Imported paths

```text
AGENTS.md (adapted)
docs/project/vision.md
docs/features/main-menu.md
docs/features/character-creation.md
docs/features/conversation-room.md
docs/development/frontend-guidelines.md
docs/development/frontend-implementation-plan.md
docs/references/bar-scene/README.md
docs/references/bar-scene/example-01-cinematic-bar/ (6 PNG files)
docs/references/bar-scene/example-02-rustic-bar/ (6 JPEG files)
```

At the time of the original import, the imported plan described the full A1 prototype. At that time only milestone 0 was implemented here, together with the three minimal navigable pages explicitly requested for bootstrap. The next step at that time was milestone 1. This is no longer the active task.
