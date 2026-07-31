# ADR-005 — Why Evidence Ledger Is Immutable?
Status: Accepted
Date: 2026-07-31

## Context
Evidence changes over time.
Opening hours change.
Events are postponed.
Official information is corrected.
If evidence is overwritten in place, it becomes impossible to understand:
- what was known,
- when it was known,
- why a recommendation was generated.
A trustworthy decision platform requires complete historical traceability.

## Decision
The Evidence Ledger is immutable.
Existing ledger records are never edited or deleted.
Every change creates a new ledger entry linked to the previous version.
Current state is derived from the latest valid evidence, while historical records remain preserved.

## Motivation
Immutability enables:
- Complete audit history
- Recommendation reproducibility
- Safe debugging
- Editorial accountability
- Regulatory compliance
- Reliable analytics
History is treated as a product asset rather than implementation detail.

## Ledger Structure
Each entry contains:
- ledger_id
- evidence_id
- version
- previous_version
- change_type
- actor
- timestamp
- reason
- confidence
- source_reference
Entries are append-only.

## Change Types
Supported events:
- CREATED
- VERIFIED
- UPDATED
- EXPIRED
- SUPERSEDED
- ARCHIVED
Existing records are never modified.

## Alternatives Considered

### Update rows in place
Rejected.
Reason:
Historical recommendations become impossible to reproduce.

### Keep history only in logs
Rejected.
Reason:
Application logs are operational artifacts, not domain records.

### Snapshot entire database
Rejected.
Reason:
Too expensive and too coarse-grained for evidence-level auditing.

## Architectural Consequences
Requires:
- Append-only ledger
- Version identifiers
- Temporal queries
- Historical reconstruction
- Recommendation-to-ledger references
Recommendations reference specific ledger versions rather than mutable evidence.

## Design Rules
- Never delete evidence history.
- Never overwrite verified evidence.
- Every change records a reason.
- Every recommendation references immutable evidence versions.
- Every historical recommendation must be reproducible.

## Operational Benefits
Editors can answer:
- Why was this recommendation shown?
- Which evidence supported it?
- What changed afterwards?
- Who approved the change?
Without consulting external systems.

## Long-term Impact
An immutable ledger separates operational state from historical truth.
This allows the platform to evolve while preserving trust in every published recommendation.

## Review Policy
This ADR should only change if the platform abandons full auditability, which would require redesigning the Evidence Model, Editorial System, and Recommendation lifecycle.
