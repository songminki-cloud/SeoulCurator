# ADR-003 — Why Editorial System Instead of Ranking Algorithm?
Status: Accepted
Date: 2026-07-31

## Context
Traditional recommendation platforms rely primarily on ranking algorithms that optimize metrics such as clicks, engagement, watch time, popularity, or personalization.
These systems answer:
"What is statistically most likely to be clicked?"
The Experience Decision Engine answers a different question:
"What is the most trustworthy recommendation for today?"

## Decision
The platform adopts an Editorial System rather than a pure ranking engine.
Recommendations are produced through an editorial workflow supported by AI, evidence, context, and quality assurance.
Ranking is an implementation detail.
Editorial judgment is the product.

## Motivation
An editorial workflow can balance factors that a ranking score alone cannot:
- Evidence quality
- Context
- Diversity
- Timeliness
- Freshness
- User trust
- Explainability
No single numeric score should determine publication.

## Editorial Workflow
Reporter
→ Fact Collector
→ Evidence Analyst
→ AI Editor
→ Chief Editor
→ QA
→ Publisher
Each stage has one responsibility and produces structured outputs.

## Alternatives Considered

### Popularity Ranking
Rejected.
Popularity measures attention, not suitability.

### Engagement Optimization
Rejected.
Engagement may encourage repetitive or low-quality recommendations.

### Collaborative Filtering
Rejected.
Useful for personalization but insufficient as the primary decision system because it does not explain *why today*.

## Architectural Consequences
The following components become required:
- Editorial proposals
- Evidence-backed recommendations
- QA gates
- Context engine
- Human review for exceptional cases
- Audit trail
Recommendations become reviewable objects rather than calculated scores.

## Design Rules
- Every recommendation has an editorial rationale.
- Every rationale references evidence.
- Diversity is intentional.
- Context may change recommendations.
- Facts never change because of editorial preference.

## Success Metrics
Editorial quality is measured by:
- Decision Rate
- User trust
- Recommendation diversity
- Recommendation usefulness
- Repeat usage
Not by click-through rate alone.

## Long-term Impact
The Editorial System allows AI workers and human editors to collaborate using a shared process.
As AI models improve, editorial quality can improve without changing the platform's definition of trust.

## Review Policy
This ADR should only change if the product abandons its editorial operating model in favor of a ranking-first architecture.
