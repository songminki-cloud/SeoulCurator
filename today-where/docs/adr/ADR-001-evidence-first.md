# ADR-001 — Why Evidence First?
Status: Accepted
Date: 2026-07-31

## Context
Most recommendation systems optimize for engagement, popularity, or personalization.
Those systems often produce opaque recommendations that users cannot verify.
The Experience Decision Engine has a different objective:
Help users make trustworthy decisions.
Therefore, the platform requires a permanent layer that represents verifiable truth independently from AI models.

## Decision
Evidence is the primary source of trust.
AI never owns facts.
Recommendations are generated only from verified evidence.
Every user-facing recommendation must be explainable and traceable to one or more evidence records.

## Consequences
Positive
- Recommendations become explainable.
- AI models can be replaced without changing the trust model.
- Editorial decisions remain auditable.
- Conflicting information can be handled explicitly.
- Human review integrates naturally.
Trade-offs
- Higher implementation complexity.
- Slower onboarding of new content.
- Ongoing evidence maintenance is required.
These costs are accepted because long-term trust is a strategic advantage.

## Alternatives Considered

### AI-first recommendations
Rejected.
Reason:
AI confidence is not equivalent to factual verification.

### Popularity-first ranking
Rejected.
Reason:
Popularity does not guarantee relevance or accuracy.

### Review-driven recommendations
Rejected.
Reason:
Reviews are valuable signals but cannot serve as the foundation of truth.

## Architectural Impact
This decision requires:
- Evidence Model
- Evidence Ledger
- Truth Engine
- Confidence Policy
- Editorial Workflow
- Explainability
- Audit Trail
Every future subsystem must integrate with these components.

## Rules Derived From This Decision
- No Evidence → No Recommendation
- No Traceability → No Publication
- No Explainability → No User-facing Claim
- AI May Organize Truth, Never Create Truth

## Review Policy
This ADR should only change if the product's core mission changes.
Changing this ADR implies reconsidering the entire architecture.
