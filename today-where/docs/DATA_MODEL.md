# DATA_MODEL.md

> Version: v0.1 (Draft)

# Purpose

This document defines the canonical data model for the Experience
Decision Engine.

The data model separates **facts**, **evidence**, **editorial
judgement**, and **recommendations** into independent objects.

This separation prevents AI hallucinations and preserves long-term data
integrity.

------------------------------------------------------------------------

# Design Principles

1.  Facts are immutable until verified.
2.  Evidence always references its source.
3.  Recommendations are ephemeral.
4.  Experiences are permanent.
5.  Every object has one responsibility.

------------------------------------------------------------------------

# Core Objects

## Experience

Represents a real-world entity.

Examples:

-   Exhibition
-   Popup
-   Festival
-   Café
-   Landmark
-   Performance

Stores:

-   id
-   title
-   category
-   location
-   venue
-   opening hours
-   start date
-   end date
-   images
-   official links
-   metadata
-   lifecycle status

Experience never stores recommendation text.

------------------------------------------------------------------------

## Evidence

Supports an Experience.

Fields:

-   evidence_id
-   experience_id
-   evidence_type
-   source
-   confidence
-   collected_at
-   expires_at
-   verification_state

Examples:

-   Official closing date
-   Verified operating hours
-   Review-derived average stay
-   Reservation availability

------------------------------------------------------------------------

## Source

Every Evidence references a Source.

Types:

-   Official
-   Government API
-   Maps
-   Reservation platform
-   Reviews
-   Social media
-   News

Each source stores:

-   source_id
-   provider
-   url
-   collected_at
-   trust_level

------------------------------------------------------------------------

## Evidence Ledger

The ledger records every piece of evidence used in recommendations.

Fields:

-   ledger_id
-   evidence_id
-   confidence
-   conflict_flag
-   decision
-   reviewer

Purpose:

Provide complete auditability.

------------------------------------------------------------------------

## Editorial Decision

Represents publication status.

States:

-   Candidate
-   Approved
-   Hold
-   Rejected
-   Archived

Stores:

-   reason
-   editor
-   timestamp
-   quality_score

------------------------------------------------------------------------

## Context Snapshot

Captures the world at recommendation time.

Includes:

-   weather
-   season
-   holiday
-   weekday
-   time
-   local events

Context is temporary.

It should never overwrite Experience data.

------------------------------------------------------------------------

## QA Report

Stores validation results.

Checks:

-   Missing facts
-   Missing evidence
-   Conflicts
-   Low confidence
-   Expired data

Possible states:

-   PASS
-   WARNING
-   FAIL

------------------------------------------------------------------------

## Recommendation

Recommendation is generated.

It is NOT stored as permanent truth.

Contains:

-   experience_id
-   recommendation_reason
-   evidence_used
-   context_snapshot
-   generated_at
-   expires_at

Recommendations may be regenerated at any time.

------------------------------------------------------------------------

# Relationships

Experience │ ├── Evidence (1:N) │ ├── Editorial Decision (1:N) │ ├── QA
Reports (1:N) │ ├── Context Snapshots (1:N) │ └── Recommendations (1:N)

Evidence

↓

Source

------------------------------------------------------------------------

# Object Lifecycle

Raw Data

↓

Experience

↓

Evidence

↓

Editorial

↓

QA

↓

Recommendation

↓

Archive

------------------------------------------------------------------------

# Versioning

Every object supports version history.

Updates never overwrite historical facts.

Instead:

-   create new version
-   preserve previous version
-   recalculate dependent objects

------------------------------------------------------------------------

# Future Objects

Reserved for future releases:

-   User Profile
-   Taste Profile
-   Itinerary
-   Reservation
-   Experience Graph Edge
-   Personal Recommendation Cache

These objects are intentionally excluded from the MVP.
