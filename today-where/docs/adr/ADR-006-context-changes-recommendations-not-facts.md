# ADR-006 — Why Context Changes Recommendations but Never Facts?
Status: Accepted
Date: 2026-07-31

## Context
Recommendations exist within a moment in time.
Weather changes.
Crowd levels change.
Seasonal events begin and end.
Public holidays alter user behavior.
However, these conditions do not change the underlying facts about an Experience.
Mixing context with facts creates data corruption, weakens explainability, and makes historical reconstruction difficult.

## Decision
Context influences recommendations only.
Context never modifies:
- Experience
- Evidence
- Evidence Ledger
Instead, Context is evaluated at recommendation generation time through a Context Snapshot.

## Motivation
Separating facts from context provides:
- Stable domain data
- Reproducible recommendations
- Simple data ownership
- Explainable decision making
- Independent evolution of Context Engine
Facts describe reality.
Context describes the current situation.
Recommendations combine both.

## Context Model
A Context Snapshot may include:
- Date & time
- Day of week
- Weather
- Temperature
- Public holidays
- Local events
- Seasonal signals
- Operating status
- Temporary advisories
Snapshots are immutable once attached to a recommendation.

## Recommendation Formula
Recommendation =
Experience
+ Verified Evidence
+ Editorial Decision
+ Context Snapshot
The same Experience can legitimately produce different recommendations under different contexts.

## Alternatives Considered

### Store context inside Experience
Rejected.
Reason:
Temporary conditions would pollute long-lived domain data.

### Update Experiences whenever context changes
Rejected.
Reason:
Creates unnecessary writes and destroys historical consistency.

### Ignore context entirely
Rejected.
Reason:
Recommendations become generic and lose practical value.

## Architectural Consequences
Requires:
- Context Engine
- Context Snapshot
- Recommendation Generator
- Regeneration workflow
- Recommendation expiration policy
No schema changes are required when context changes.

## Design Rules
- Facts remain stable.
- Evidence remains versioned.
- Context is evaluated at generation time.
- Recommendation IDs reference a Context Snapshot.
- Historical recommendations must be reproducible.

## Operational Examples
Example 1:
Rain begins.
Result:
Museum recommendation priority increases.
Museum facts remain unchanged.
Example 2:
An exhibition enters its final weekend.
Result:
Recommendation urgency increases.
Evidence records the closing date.
Context determines that "today" is the final weekend.

## Long-term Impact
This separation enables sophisticated context-aware recommendations without compromising the integrity of the core knowledge model.
The Context Engine can evolve independently while preserving trust in historical facts.

## Review Policy
This ADR should change only if the platform abandons the separation between facts and context, requiring a redesign of the Experience, Evidence, and Recommendation models.
