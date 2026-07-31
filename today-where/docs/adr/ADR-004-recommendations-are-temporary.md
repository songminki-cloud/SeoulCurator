# ADR-004 — Why Recommendations Are Temporary Objects?
Status: Accepted
Date: 2026-07-31

## Context
Many recommendation systems permanently store recommendation records as if they were facts.
In this architecture, facts, evidence, and recommendations have different lifecycles.
Experiences may exist for years.
Evidence evolves as information changes.
Recommendations are only valid within a specific context and time.

## Decision
Recommendations are temporary derived objects.
They are generated from:
- Experience
- Evidence
- Editorial decision
- Current context
They are never treated as permanent truth.

## Rationale
Separating durable data from temporary decisions provides:
- Fresh recommendations
- Simpler maintenance
- Clear auditability
- Reproducible recommendation generation
- Better adaptation to changing context
The recommendation is a view of the current world, not a stored fact.

## Lifecycle
Experience
    ↓
Evidence
    ↓
Editorial Proposal
    ↓
Context Snapshot
    ↓
Recommendation
    ↓
Expiration
When context changes, a new recommendation is generated instead of modifying the old one.

## Expiration Rules
Recommendations may expire because of:
- Date changes
- Weather changes
- Event completion
- New evidence
- Editorial updates
Expired recommendations are archived for analytics but are not presented to users.

## Alternatives Considered

### Permanent recommendation records
Rejected.
Reason:
Recommendations become stale and difficult to explain.

### Manual recommendation updates
Rejected.
Reason:
Human maintenance does not scale.

## Architectural Consequences
Requires:
- Recommendation generator
- Context snapshots
- Recommendation IDs
- Expiration policy
- Regeneration workflow
Experiences and Evidence remain the source of truth.

## Design Rules
- Recommendations never overwrite Experiences.
- Recommendations never modify Evidence.
- Context influences recommendations only.
- Historical recommendations remain reproducible.

## Success Criteria
The same Experience may generate different recommendations on different days while referencing the same underlying evidence.
Users receive recommendations appropriate for the present moment without compromising historical integrity.

## Review Policy
This ADR should change only if recommendations become permanent domain entities, which would require redesigning the data model and workflow.
