# EVIDENCE_MODEL.md

> Version: v0.1 (Draft)

# Purpose

Evidence is the foundation of the Experience Decision Engine.

Recommendations are temporary.

Evidence is permanent.

Without evidence, no recommendation may be published.

------------------------------------------------------------------------

# Philosophy

The product does not ask users to trust AI.

The product asks users to trust evidence.

Every recommendation must be explainable.

Every explanation must be traceable.

Every trace must lead to a verifiable source.

------------------------------------------------------------------------

# Evidence Hierarchy

Priority (highest → lowest):

1.  Official source
2.  Government / Public API
3.  Reservation platform
4.  Maps
5.  Verified reviews
6.  Social media
7.  News
8.  Editorial inference

Lower-priority evidence cannot override higher-priority evidence.

------------------------------------------------------------------------

# Evidence Object

Each Evidence contains:

-   evidence_id
-   experience_id
-   claim
-   source_id
-   source_type
-   confidence
-   verification_state
-   collected_at
-   expires_at
-   reviewer
-   version

Evidence represents one claim only.

Examples:

-   "Ends on August 31"
-   "Open every Tuesday"
-   "Average stay is 90 minutes"

------------------------------------------------------------------------

# Evidence Ledger

Every recommendation references an Evidence Ledger.

Purpose:

-   Full auditability
-   Historical tracking
-   Explainability

Ledger fields:

-   ledger_id
-   recommendation_id
-   evidence_ids\[\]
-   confidence_score
-   generated_at
-   reviewer

Nothing is deleted.

History is preserved.

------------------------------------------------------------------------

# Source Model

Each source stores:

-   Provider
-   URL
-   Collection method
-   Trust level
-   Last verification
-   Refresh frequency

Sources are independent from Experiences.

------------------------------------------------------------------------

# Confidence Model

Confidence belongs to evidence, not AI.

Factors:

-   Source quality
-   Agreement between sources
-   Freshness
-   Metadata completeness
-   Manual verification

Example thresholds:

95--100 : Auto publish

80--94 : Editorial review

Below 80 : Reject

------------------------------------------------------------------------

# Conflict Resolution

If two sources disagree:

1.  Keep both claims.
2.  Mark conflict.
3.  Prefer higher-trust source.
4.  Request verification.
5.  Prevent automatic publication if unresolved.

AI never resolves factual conflicts by guessing.

------------------------------------------------------------------------

# Truth Engine

Evidence passes four trust levels.

Level 1

Verified fact.

Level 2

Aggregated evidence.

Level 3

Editorial inference.

Level 4

Unsupported assumption.

Level 4 is forbidden.

------------------------------------------------------------------------

# Explainability

Every recommendation should answer:

-   Why today?
-   Which evidence supports this?
-   Where did the evidence come from?

Internal algorithms remain hidden.

Evidence does not.

------------------------------------------------------------------------

# Refresh Policy

Evidence expires.

Different evidence types have different refresh intervals.

Examples:

-   Opening hours
-   Temporary exhibitions
-   Reservation availability
-   Event schedules

Expired evidence cannot be used for publication.

------------------------------------------------------------------------

# Audit Principles

Every modification creates:

-   new version
-   timestamp
-   actor
-   reason

Historical evidence is never overwritten.

------------------------------------------------------------------------

# Non-Negotiable Rules

-   No evidence → No recommendation.
-   No traceability → No publication.
-   No confidence → No automation.
-   No explanation → No user-facing claim.

Trust is the product.

Evidence is the mechanism that creates trust.
