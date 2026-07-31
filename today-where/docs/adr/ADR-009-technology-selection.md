# ADR-009 — Technology Selection

Status: Accepted
Date: 2026-07-31
Revised: 2026-07-31 — LLM provider changed from Anthropic to OpenAI (see
*Revision: model provider*). No other row changed.

## Context

No document in the set names a language, framework, database product, hosting
target, or model provider. `ENGINEERING_STANDARDS.md` constrains the *shape*
(REST `/v1`, ISO-8601, cursor pagination, snake_case plural tables, foreign keys
required, forward-only migrations) and its naming conventions — PascalCase
classes, camelCase functions, kebab-case files — match JavaScript/TypeScript
practice, but nothing is stated.

Phase 0 of `IMPLEMENTATION_PLAN.md` cannot start until these are fixed.

## Decision

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript** | Matches the naming conventions already specified; one language across web, jobs, and schema types |
| Framework | **Next.js (App Router)** | Server rendering for search visibility on a content product; API routes and scheduled jobs in the same deployable |
| Database | **PostgreSQL** | `DATABASE_SPEC_v1.0.md` requires FKs, indexes, and forward-only migrations; the append-only ledger and temporal queries need real SQL |
| ORM / migrations | **Prisma** | Forward-only migration files, generated types that keep schema and code in sync |
| Validation | **Zod** | `JSON_SCHEMA_PACK_SPEC_v1.0.md` names JSON Schema as the single source of truth for API validation, worker contracts, and event payloads — Zod schemas are the runtime carrier and convert to JSON Schema |
| Search (MVP) | **PostgreSQL full-text + `pg_trgm`** | Korean text search at MVP volume does not justify a separate engine; `EVENT_SPEC.md`'s "Event Bus → Search Index" is satisfied by an index-rebuild job |
| Nearby | **Haversine over `venues.lat/lng`** | No graph needed (`DECISIONS.md` D-8); PostGIS deferred until radius queries become a bottleneck |
| Scheduler | **Cron-triggered job endpoints** | The editorial cycle is a daily batch (`DECISIONS.md` D-5) |
| Auth | **Editors/admins only** | No end-user accounts in MVP (`ADR-010`); a single credential-based admin session |
| LLM | **OpenAI API (GPT)** | See below |

Hosting is left to deployment preference; the stack above runs on any host that
provides Node.js, PostgreSQL, and scheduled invocation.

## AI worker implementation

`AI_SYSTEM.md` requires deterministic structured output, per-worker prompt
contracts, model independence, and full observability. `AI_WORKER_SPEC.md` adds
a per-worker input/output contract and a logged `model_version`.

Decisions:

1. **Provider: OpenAI.** One provider for all workers. The exact model ID is
   **pinned at implementation time, not here** — model lineups move faster than
   this document, and naming one now would only date it. The selection rule:
   the strongest reasoning tier available for the Evidence, Editorial, and QA
   workers, because those judgments are what the whole trust model rests on.
   Cost per worker is measured in `ROADMAP.md` Phase 2; dropping to a cheaper
   tier becomes an explicit choice once there is data, not an assumption made up
   front. Whatever is chosen is recorded in `.env` and logged per invocation as
   `model_version`, so a change is visible in the run history.

2. **Structured output is enforced at the API layer, not parsed from prose.**
   Each worker declares its output schema as a JSON Schema and sends it with
   `strict: true` (OpenAI Structured Outputs — `response_format` on Chat
   Completions, `text.format` on the Responses API). Strict mode requires every
   property to be listed in `required` and `additionalProperties: false`, which
   suits worker contracts: an optional field becomes a nullable one.
   `JSON_SCHEMA_PACK_SPEC_v1.0.md`'s schemas are the source; the same definitions
   validate API responses and event payloads. Function/tool calling is **not**
   used for worker output — the workers return data, they do not invoke actions.

3. **Prompt caching per worker.** Each worker's role, contract, and forbidden
   behaviors are a stable prefix; the item under evaluation is the volatile
   suffix. OpenAI caches long prompt prefixes automatically, so the ordering is
   what earns the discount: static content first, volatile content last. Nothing
   dynamic (timestamps, item IDs) goes into the system prompt — that would
   invalidate the prefix on every call.

4. **Batch API for the nightly cycle.** The editorial run evaluates many
   candidates with no latency requirement, which is exactly the Batch API's
   trade: a large discount in exchange for a delayed completion window.
   Interactive admin actions use the normal endpoint.

5. **Model independence is a code rule, not a hope.** Workers communicate through
   validated objects (`AI_SYSTEM.md`). No model-specific text parsing anywhere;
   swapping models must not require touching worker interfaces.

6. **Structured output guarantees shape, never truth.** A schema-valid response
   can still contain a fabricated claim. Every factual assertion a worker emits
   must carry a `source_id`; the Evidence stage rejects claims without one. This
   is the mechanism behind `ADR-002` — the schema layer does not implement it.

Logged per invocation (`AI_WORKER_SPEC.md` Observability): `worker_id`,
`execution_id`, `input_version`, `output_version`, latency, token usage,
`model_version`, result.

## Revision: model provider

The first version of this ADR named Anthropic's Claude API. The operator chose
OpenAI instead.

The switch cost nothing, because no worker code existed yet — the provider was a
line in a document and a variable name in `.env.example`. That is the point of
`ADR-002`: it required from the start that the system be able to move between
GPT, Claude, and Gemini without touching the trust architecture. This revision is
that requirement being exercised rather than an exception to it.

What is provider-specific and therefore contained to one adapter module:

- the client library and authentication,
- the structured-output field name and its strict-mode rules,
- batch submission and polling,
- token accounting in the invocation log.

What is not, and must stay out of the adapter: worker prompts, the JSON Schemas,
the requirement that every factual claim carries a `source_id`, and the
verification stage. A future provider change should touch the adapter and this
ADR, nothing else. If it ever requires touching a worker's interface, that is the
signal that provider independence has leaked — fix the leak, don't work around it.

## Alternatives Considered

### Python backend

Rejected. It would split the stack across two languages for no gain — the web
client is TypeScript regardless, and no worker needs the Python data-science
ecosystem.

### Static site generation (the existing SeoulCurator approach)

Rejected. `ADR-007` makes Decision Rate the primary KPI, which requires event
tracking. `ADR-005` requires an append-only ledger with temporal queries. Neither
survives a static build.

### Dedicated search engine (Elasticsearch / Meilisearch)

Deferred. At the MVP's item count, PostgreSQL full-text search is adequate. The
event-driven index-rebuild path stays in place, so swapping it later is contained.

### Message broker (Kafka / SQS) at Phase 0

Deferred per `ADR-008`. Events are written to the `outbox` table now; only
transport is deferred.

## Design Rules

- One language (TypeScript) across web, jobs, and schema definitions.
- Schema definitions are written once (Zod) and derived everywhere else.
- Migrations are forward-only and never edited after merge
  (`ENGINEERING_STANDARDS.md`).
- Worker prompts live in version control alongside the code that calls them; a
  prompt change is a reviewed change.
- No secrets in logs (`ENGINEERING_STANDARDS.md`), including prompt payloads that
  may carry API keys from source configuration.

## Review Policy

Revisit the search choice when item count or query latency degrades measurably.
Pin the model ID at the start of Phase 2 implementation and record it here.
Revisit the model choice when Phase 2 produces per-worker cost and quality data.
Revisit hosting when traffic or cost patterns are known. None of these require
revisiting the language or database.
