# Historical Bar — Agent guide

Historical Bar (Secluded Bar) is a game-like conversational app set in a quiet bar. The Next.js frontend V1 is merged in main (PR #3). Preserve its current functionality, appearance and local character/puppet data.

## Active planning context — 2027-01-01 (post-Gemini, phase 2)

The [Gemini integration (PR #6)](https://github.com/GaloDoublier/historical-bar/pull/6) is merged: NestJS provides health, characters and chat (Gemini locally with key, mock without key); the room persists completed turns per character. The character acting/animation refactor is present in the current source (including the manual dashboard and the PR #8 jaw/speech fixes). Read [the acting specification](docs/development/conversation-performance.md) for work on animations, dialogue timing, LLM acting instructions or manual testing. Preserve its current behavior; do not add new autonomous animations or assume control of the mouth corners.

**Next approved frontend refinement — implement only when requested:** [Conversation room refactor](docs/development/conversation-room-refactor.md). Read it first for work on the room's layout, responsive stage and layers, interchangeable backgrounds, lateral dialogue and history transition, or composer. Desktop dialogue stays on the left; keep the coordinated scene geometry and current acting/timeline behavior. The background/transparent pose assets will be supplied by the owner; do not declare background migration complete without them. This is a documentation milestone, not an implementation.

Read the [backend and Gemini integration plan](docs/development/backend-llm-plan.md) for backend scope and credential policy; implement additional features or configure credentials only when requested.

The approved phase 2 scope is anonymous access, two predefined characters (José de San Martín and Lionel Messi), static server-side prompts, real Gemini locally, temporary mock mode without a key, localStorage chat history per character, and basic global consumption control. Do not implement authentication, database, uploads, embeddings or RAG in phase 2. PostgreSQL + Prisma + pgvector is the agreed future persistence architecture; the public portfolio demo must eventually use real AI and RAG after abuse protection is verified.

A1/A1.5 frontend documents are historical or feature-specific guidance, not an active redesign task. Read the existing source before implementing the next phase. Do not treat the earlier exclusion of backend/LLM in A1 as a permanent restriction.

## Stack and structure
- Use pnpm workspaces from the root. See [setup](README.md) and [backend architecture](docs/development/backend.md). NestJS modules live in backend/src/. Frontend src/ and public/ paths are relative to frontend/.
- Next.js App Router, React, strict TypeScript, Tailwind CSS, ESLint and pnpm. Use src/ and @/*; keep route files thin.
- Existing features: src/features/characters/, src/features/puppet/, src/features/chat/. Shared primitives in src/components/ui/ when useful. Prefer server components except actual browser interaction.
- Preserve local IndexedDB Blob + PuppetRigV1, validRig/rigErrors, expressions, editor history and renderer. UI refactor must not change saved data format, CPU image algorithms or identity. Keep the editor as a modal inside character creation.
- Keep reference images in docs/references/; production assets in public/assets/. Use original, properly licensed high-quality assets. Do not copy game assets or exact proprietary UI. Scope new CSS to menu/creator including modal; styles shared with chat require regression checks.
- Existing frontend source documents are metadata-only. Keep Gemini integration within the approved phase 2 constraints; no secrets in the client or Git, accounts, remote uploads, Prisma implementation, embeddings or RAG yet.

## Context and working method
The application-local docs are the actionable source. [Context provenance](docs/development/context-import.md) explains the previous static import; no second checkout or access to a private repository is required. [Product vision](docs/project/vision.md) defines the long-term goals. [Frontend implementation plan](docs/development/frontend-implementation-plan.md) records historical milestones.

Work in small verifiable steps. Check the baseline and verify the behavior relevant to the authorized task; avoid regressions in existing features. For documentation-only updates, verify the diff is restricted to context files. For implementation changes, run pnpm test, pnpm lint, pnpm typecheck, pnpm build and relevant browser smoke checks. Report actual checks and limitations. Do not publish/push without user authorization.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
