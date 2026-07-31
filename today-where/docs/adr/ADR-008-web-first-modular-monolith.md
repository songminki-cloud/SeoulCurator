# ADR-008 — Why Web-First and a Modular Monolith?

Status: Accepted
Date: 2026-07-31

## Context

`ENGINEERING_STANDARDS.md` prescribes a monorepo with three client apps
(`/apps/{web,mobile,admin}`) and five independently deployed services
(`/services/{experience,evidence,editorial,context,search}`). `EVENT_SPEC.md`
prescribes an event bus with at-least-once delivery, an Outbox dispatcher, and a
dead-letter queue. `IMPLEMENTATION_PLAN.md` lays out nine phases ending in a
production-readiness checklist.

That is the right *end state* for a platform with multiple teams. It is the wrong
*starting* state for an MVP whose stated goal is a trustworthy decision engine
publishing a handful of recommendations per day.

The cost is not theoretical. Five services means five deploy pipelines, five sets
of health checks, and cross-service transactions for a workflow (collect →
verify → evidence → editorial → QA → publish) that is inherently sequential and
operates on one aggregate. A message broker means broker operations, consumer lag
monitoring, and idempotency bugs — before a single recommendation has been
published.

`IMPLEMENTATION_PLAN.md` itself opens with: *"Build the smallest complete system
first."* This ADR takes that instruction literally.

## Decision

**The MVP is one web application with a modular internal structure.**

1. **Web only.** Responsive web covers the `UI_UX.md` screens. The mobile app is
   deferred; `/apps/mobile` is not created.
2. **Modules, not services.** The five service boundaries become directory
   boundaries inside one deployable:
   `src/services/{experience,evidence,editorial,context,search}`. Each owns its
   tables and exposes a typed function interface. Cross-module access goes
   through that interface, never through another module's tables.
3. **No message broker.** The `outbox` table from `EVENT_SPEC.md` is built and
   written to inside the same transaction as the domain change. An in-process
   dispatcher reads it. The broker is added later by pointing a real consumer at
   the same table.
4. **Scheduled jobs, not a distributed workflow.** The editorial cycle runs as
   cron-triggered jobs.

## Rationale

The boundaries `ENGINEERING_STANDARDS.md` defines are worth keeping — they
express real domain seams. What is not worth paying for yet is the *network*
between them.

Preserving the seams as module boundaries keeps the extraction path open: a
module with its own tables and a typed interface can be lifted into a service
without redesign. Skipping the seams entirely (one tangled schema, direct table
access everywhere) is the decision that would be expensive to reverse, and this
ADR does not make it.

The Outbox table is the same reasoning applied to events. Writing domain events
transactionally from day one means the event history exists and is correct. Only
the *transport* is deferred, and transport is the swappable part.

## Alternatives Considered

### Full microservices from the start

Rejected. Operational cost exceeds the MVP's needs by a wide margin, and the
workflow is sequential over a single aggregate — the shape that benefits least
from service decomposition.

### Serverless functions per worker

Rejected. The editorial pipeline is a long sequential batch with shared state.
Function timeouts and cold starts fight that shape.

### Single-file application with no internal boundaries

Rejected. This is the genuinely irreversible mistake. Re-introducing boundaries
after the schema has been shared across every code path is a rewrite.

## Architectural Consequences

Requires:

- One deployable web application (SSR-capable, for search visibility)
- One relational database
- A scheduler for the editorial cycle
- An `outbox` table with an in-process dispatcher
- Module-level ownership rules enforced in code review

Deferred but designed for: message broker, service extraction, mobile client,
dedicated search engine.

## Design Rules

- A module never reads or writes another module's tables directly.
- Every domain change writes its event to `outbox` in the same transaction.
- The publish path is a batch job. Request handlers read published rows only.
- No module holds a reference to a broker client. Transport is dispatcher-only.

## Success Criteria

Any one of the five modules can be extracted into a separate service by replacing
its typed interface with an HTTP client and pointing the dispatcher at a broker —
without changing the domain model, the schema, or the other four modules.

## Review Policy

Revisit when any of these is true: more than one team owns the codebase; a single
module's load profile diverges enough to need independent scaling; or the mobile
client ships and the API needs to be versioned independently of the web app.
