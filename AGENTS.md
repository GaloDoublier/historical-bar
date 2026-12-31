# Historical Bar - Phase 2

Use npm workspaces from the root. See [setup](README.md) and [backend architecture](docs/development/backend.md). Keep NestJS modules in backend/src and Next.js in frontend/. The A1.5 scope restrictions below are historical. Frontend paths below are relative to frontend/ except root docs/ and hoisted node_modules/. Preserve local data and mock chat until integration is requested.

## Historical frontend guide

Historical Bar is a game-like conversational app set in a quiet, classic, warmly lit bar. This repository contains the existing **Next.js frontend**, including main menu, local character persistence, deterministic photo-puppet editor and provisional mock conversation.

## Previous goal — 2026-12-23 (A1.5)
**Redesign only the main menu, saved-character selector and create/edit character screen with its embedded facial editor.** Existing functionality must be preserved. The new non-western art direction and UX are recorded in [frontend visual redesign](docs/development/frontend-visual-redesign.md). Read that document FIRST, then [main menu](docs/features/main-menu.md), [character creation](docs/features/character-creation.md), and [frontend guidelines](docs/development/frontend-guidelines.md). Inspect the real source before refactoring. The previous western menu, aged typography, wooden planks and cursor have been superseded for these screens.

**Do not redesign or implement the conversation room, body/arms/drink sprites, new animations, backend, LLM/RAG or new persistence in this task.** Preserve the current route and its functional contract; existing chat is a provisional mock, not final product. Old bar-scene references, implementation milestones and October screenshots describe the prior phase, not the active work. Read chat-specific specs only when that work is explicitly requested.

## Stack and structure
- Next.js App Router, React, strict TypeScript, Tailwind CSS, ESLint and npm. Use src/ and @/*; keep route files thin.
- Existing features: src/features/characters/, src/features/puppet/, src/features/chat/. Shared primitives in src/components/ui/ when useful. Prefer server components except actual browser interaction.
- Preserve local IndexedDB Blob + PuppetRigV1, validRig/rigErrors, expressions, editor history and renderer. UI refactor must not change saved data format, CPU image algorithms or identity. Keep the editor as a modal inside character creation.
- Keep reference images in docs/references/; production assets in public/assets/. Use original, properly licensed high-quality assets. Do not copy game assets or exact proprietary UI. Scope new CSS to menu/creator including modal; styles shared with chat require regression checks.
- Sources are metadata-only, not processed or uploaded. No API routes, credentials, accounts, remote uploads, NestJS, Prisma, embeddings or RAG.

## Context and working method
The application-local docs are the actionable source for this refactor. [Context provenance](docs/development/context-import.md) explains the previous static import and current mirrored specification; no second checkout or access to a private repository is required. [Product vision](docs/project/vision.md) is background; not authorization for future work. [Implementation plan](docs/development/frontend-implementation-plan.md) records historical milestones and the current task.

Work in small verifiable steps. Check the baseline, implement menu then creator/modal, inspect final desktop and mobile screenshots and check existing feature regressions. Run npm test, npm run lint, npm run typecheck, npm run build and relevant browser smoke checks. Report actual checks and limitations. Do not publish/push without user authorization.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
