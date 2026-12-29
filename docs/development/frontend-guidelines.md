# Frontend implementation guidelines — Phase A1

**Status (2026-12-29):** frontend V1 is merged. The A1.5 redesign was a prior scoped task; preserve the existing UI. The [backend/Gemini plan](backend-llm-plan.md) governs phase 2, including localStorage chat history and eventual NestJS integration. Do not modify frontend as part of the documentation update.

## Stack and ownership
- Next.js App Router, React, TypeScript, Tailwind CSS. Add other dependencies only when they solve a concrete need.
- The frontend owns routing, UI, Canvas/image alignment, puppet animation, browser TTS and client interaction.
- Future app business logic belongs to NestJS; do **not** build a second backend in Next.js route handlers during phase A1.

## App route sketch
- `/`: main menu (new character / load character; latter disabled when no saved characters).
- `/characters/new`: character form (name, portrait + embedded puppet editor modal, file attachments).
- `/chat/[characterId]`: conversation room (existing provisional bar scene; redesign deferred).
- Saved-character picker may be an overlay on `/` rather than a new route.

## Suggested small feature boundaries
- `features/characters`: form, saved characters, portrait metadata, local persistence adapter.
- `features/puppet`: face alignment guides, edit modal, preview and mouth animation.
- `features/chat`: UI, mock reply adapter, character pose state machine, browser speech adapter.
- `components/ui`: shared visual primitives.

These are guidelines, not a requirement for excessive directories or layers.

## Modeling guidelines
- The display name identifies the character to a human. Use a stable ID for routing/storage.
- Keep face, outfit/body and background separately identifiable in the model; **do not implement selectors** for outfit/background yet.
- Keep pose asset coordinates/anchors consistent where possible to avoid face jumps between static frames.
- Mock chat is replaceable. Treat `thinking`, `speaking`, `idle`, and optionally `drinking`/`goodbye` as explicit UI states.
- Browser TTS is variable by browser; provide a non-speech fallback.
- Persist reasonable prototype data locally; do not put full-size images in localStorage. IndexedDB can be used for images if necessary.

## UX / design
- Menu and creator: classic, cinematic, quiet bar, original game-menu presentation and minimal guided creation. See A1.5 spec for precise design, motion, assets, layout and acceptance. Remove western styling from these surfaces only.
- Old bar-scene references remain contextual for the future conversation room; do not reuse them as mandatory home art or production sprites.
- Mobile/responsive behavior, accessible form/modal focus, clear error states.
- For sources: select/list/remove files locally; label them **not processed** rather than showing fake upload or embedding success.

## Definition of done for each milestone
- Local dev server runs.
- Routing and state changes work in the browser.
- Lint and type checking pass, when configured.
- A brief report explains implementation and known gaps.
