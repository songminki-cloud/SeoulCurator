# ADR-009 — Technology Selection

Status: Accepted
Date: 2026-07-31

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
| LLM | **Claude API — `claude-opus-5`** | See below |

Hosting is left to deployment preference; the stack above runs on any host that
provides Node.js, PostgreSQL, and scheduled invocation.

## AI worker implementation

`AI_SYSTEM.md` requires deterministic structured output, per-worker prompt
contracts, model independence, and full observability. `AI_WORKER_SPEC.md` adds
a per-worker input/output contract and a logged `model_version`.

Decisions:

1. **Model: `claude-opus-5`** for all workers. The Evidence, Editorial, and QA
   workers make judgments that the whole trust model rests on; this is not where
   to economize. Cost per worker is measured in `ROADMAP.md` Phase 2, and cheaper
   tiers (`claude-sonnet-5`, `claude-haiku-4-5`) become an explicit choice once
   there is data — not an assumption made up front.

2. **Structured output is enforced at the API layer, not parsed from prose.**
   Each worker declares its output schema via `output_config.format` with a JSON
   Schema. `JSON_SCHEMA_PACK_SPEC_v1.0.md`'s schemas are the source; the same
   definitions validate API responses and event payloads.

3. **Prompt caching per worker.** Each worker's role, contract, and forbidden
   behaviors are a stable prefix; the item under evaluation is the volatile
   suffix. Cache the prefix. Nothing dynamic (timestamps, item IDs) goes into the
   system prompt — that would invalidate the cache on every call.

4. **Batch API for the nightly cycle.** The editorial run evaluates many
   candidates with no latency requirement. The Batches API halves the cost.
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
Revisit the model choice when Phase 2 produces per-worker cost and quality data.
Revisit hosting when traffic or cost patterns are known. None of these require
revisiting the language or database.
