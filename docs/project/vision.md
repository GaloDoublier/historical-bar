# Project Vision

Build two educational, portfolio-ready software products that can stand on their own and later integrate into a richer final experience.

The first product is **Historical Bar (Secluded Bar)**, a stylized conversational web application where visitors can interact with simulated characters in a game-like bar environment.

The second product is a **standalone RAG Service**, implemented as a reusable Python API for ingesting source material and retrieving grounded knowledge with citations.

The final system combines both products so Historical Bar can enrich character conversations with source-grounded knowledge retrieved from the RAG Service.

## Product A — Historical Bar

Historical Bar should be valuable before RAG exists.

The frontend V1 supports local creation. In the initial LLM-powered release, visitors instead choose one of two predefined characters: José de San Martín or Lionel Messi, with static server-side persona prompts. Custom characters with real AI and public source upload are deferred. Later creation may allow:

- Character name.
- Additional role/personality instructions.
- A portrait image prepared for a deterministic puppet-style mouth animation.
- Eventually, bibliography/source files that will be forwarded to the RAG system after integration.

The main experience places the character opposite the user in a quiet, game-like bar scene. Conversation happens through text chat. Character responses are rendered as text and spoken aloud through browser-based speech synthesis while the puppet mouth animates. Additional idle animations may make the scene feel more alive.

The first complete version uses an LLM directly, without RAG. The LLM is responsible for simulating the selected character based on its prompt, model knowledge, and conversation history. No biographical corpus is hardcoded into those prompts. Conversation history stays in localStorage per character; there are no accounts or server-side chat records. See the [approved phase 2 plan](../development/backend-llm-plan.md).

This makes Historical Bar a complete portfolio project by itself rather than merely a wrapper waiting for the RAG subsystem.

## Product B — RAG Service

The RAG Service is intentionally developed as an independent educational project. The agreed future persistence technology is PostgreSQL with pgvector; NestJS uses Prisma for relational app data. The first integrated RAG iteration uses curated sources preloaded for the two predefined characters, rather than public upload. Exact storage ownership and contracts remain to be designed.

Its purpose is to learn and implement Retrieval-Augmented Generation deeply rather than hide it inside the application backend.

The service should remain product-agnostic and operate on reusable concepts such as:

- Collections.
- Documents.
- Chunks.
- Queries.
- Retrieval results.
- Sources and citations.

Its scope will eventually include:

- Document ingestion and parsing.
- Chunking and metadata.
- Embeddings and indexing.
- Vector retrieval.
- Reranking and retrieval improvements.
- Citation metadata.
- Evaluation and benchmarking.
- GraphRAG experimentation after establishing a simpler baseline.

The RAG Service should be independently testable and potentially reusable by future applications unrelated to Historical Bar.

## Final integration

Once both products are functional independently, Historical Bar will consume the RAG Service through its HTTP API.

Historical Bar remains responsible for the conversation, character behavior, prompt orchestration, and final LLM response.

The RAG Service remains responsible for finding relevant evidence and returning grounded context plus source metadata.

Conceptually:

```text
Historical Bar
    │
    │ user question
    ▼
Application Backend
    │
    ├── conversation + character context
    │
    └── query ─────► RAG Service
                         │
                         ▼
                   relevant evidence
                   + source metadata
                         │
    ◄────────────────────┘
    │
    ▼
Conversational LLM
    │
    ▼
character response + citations
```

## Learning priorities

The project intentionally separates implementation effort from learning effort:

- Frontend implementation may be delegated heavily to coding agents once it is well specified.
- Historical Bar backend and LLM integration should remain understandable and intentionally designed.
- The RAG Service is a primary hands-on learning area and may be implemented with limited or no agentic programming if that better supports learning.
- The project owner should remain deeply involved in RAG architecture, retrieval, embeddings, evaluation, data storage, citations, API design, and deployment.

## Delivery philosophy

The system should evolve incrementally without requiring both products to exist at the same time.

1. Finish the local LLM-powered application with Gemini, no database, anonymous access, a global local usage cap and a temporary clearly labeled mock fallback only when no API key exists. The frontend V1 is already merged.
2. Develop the RAG Service separately as its own reusable Python system.
3. Integrate both products through a stable API contract, with PostgreSQL/Prisma/pgvector and a durable global budget. Release a public portfolio demo with **real Gemini and RAG**, after verifying abuse protections; the keyless mock is only transitional.

This structure deliberately favors learning clarity, reusable boundaries, and portfolio value over minimizing the number of repositories or deployments.
