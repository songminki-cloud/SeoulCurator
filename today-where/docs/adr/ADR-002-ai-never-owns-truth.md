# ADR-002 — Why AI Never Owns Truth?
Status: Accepted
Date: 2026-07-31

## Context
Large language models are powerful reasoning and language systems, but they do not provide an intrinsic guarantee that generated statements are factually correct.
The product's mission is to help users make trustworthy decisions.
Trust cannot depend on whichever AI model is currently deployed.

## Decision
AI is responsible for:
- Understanding information
- Organizing information
- Summarizing evidence
- Explaining recommendations
AI is never responsible for:
- Defining truth
- Inventing facts
- Resolving factual conflicts without evidence
- Publishing unsupported claims
Truth belongs to the Evidence Model.

## Rationale
Separating truth from AI provides:
- Model independence
- Explainability
- Auditability
- Predictable behavior
- Safer upgrades
The system can migrate between GPT, Claude, Gemini, or future models without changing the trust architecture.

## Architectural Consequences
The following components become mandatory:
- Evidence Model
- Truth Engine
- Confidence Policy
- Editorial System
- QA Validation
- Audit Trail
Every AI worker consumes evidence and produces structured outputs.

## Rejected Alternatives

### AI decides truth
Rejected.
Reason:
Model confidence is not equivalent to factual verification.

### Human-only editorial workflow
Rejected.
Reason:
Human review is valuable but does not scale to the desired operating model.

### Majority-vote AI
Rejected.
Reason:
Agreement between models does not establish objective truth.

## Design Rules
- Facts originate from evidence.
- AI cannot upgrade evidence quality.
- AI cannot silently ignore conflicting evidence.
- Missing evidence reduces confidence rather than encouraging inference.

## Failure Policy
If sufficient evidence is unavailable:
1. Stop recommendation generation.
2. Request additional evidence.
3. Surface uncertainty internally.
4. Never fabricate missing facts.

## Long-term Impact
This decision allows:
- Safe model replacement
- Multi-agent collaboration
- Reproducible recommendations
- Consistent user trust
The architecture is designed so that AI evolves, while the definition of truth remains stable.

## Review Policy
This ADR should change only if the platform abandons its evidence-first philosophy.
Any revision requires review of all downstream architectural documents.
