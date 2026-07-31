# WORKFLOW.md

> Version: v0.1 (Draft)

# Purpose

This document defines the operational workflow of the Experience
Decision Engine.

The workflow describes how raw information becomes a trustworthy
recommendation.

------------------------------------------------------------------------

# Design Philosophy

The system behaves like an AI-powered editorial office.

Each stage has a single responsibility.

Information becomes increasingly trustworthy as it moves through the
pipeline.

    Collect
       ↓
    Normalize
       ↓
    Verify
       ↓
    Evidence
       ↓
    Editorial
       ↓
    Context
       ↓
    QA
       ↓
    Publish

------------------------------------------------------------------------

# Stage 1. Collection

Sources:

-   Official websites
-   Government APIs
-   Maps
-   Reservation platforms
-   News
-   Social platforms (future)

Output:

Raw records only.

No recommendation is generated.

------------------------------------------------------------------------

# Stage 2. Normalization

Goal:

Convert raw records into canonical Experience objects.

Tasks:

-   Remove duplicates
-   Resolve aliases
-   Standardize categories
-   Normalize locations

Output:

Experience Candidate

------------------------------------------------------------------------

# Stage 3. Verification

Goal:

Verify factual correctness.

Checks include:

-   Official existence
-   Address
-   Dates
-   Operating hours
-   Official URL

Result:

Verified Experience

or

Rejected Candidate

------------------------------------------------------------------------

# Stage 4. Evidence

Evidence Worker creates Evidence Objects.

Each evidence item must contain:

-   Source
-   Confidence
-   Timestamp
-   Traceability

Missing evidence blocks downstream publication.

------------------------------------------------------------------------

# Stage 5. Editorial

Editorial Worker evaluates:

-   Recommendation value
-   Timeliness
-   Diversity
-   Relevance

Outputs:

-   Candidate
-   Hold
-   Reject

Editorial proposals remain explainable.

------------------------------------------------------------------------

# Stage 6. Context

Context Worker applies temporary signals.

Examples:

-   Rain
-   Heatwave
-   Weekend
-   Public holiday
-   Closing soon

Output:

Today's recommendation rationale.

The Experience itself never changes.

------------------------------------------------------------------------

# Stage 7. QA

QA validates:

-   Evidence completeness
-   Metadata quality
-   Broken links
-   Confidence thresholds
-   Conflicts

Possible outcomes:

PASS

WARNING

FAIL

Only PASS proceeds automatically.

------------------------------------------------------------------------

# Stage 8. Publication

Published recommendation contains:

-   Experience
-   Why today
-   Evidence summary
-   Supporting actions

Examples:

-   Open Navigation
-   Official Website
-   Save

------------------------------------------------------------------------

# Human Review

Human operators may review:

-   Low confidence recommendations
-   Conflicting evidence
-   Sensitive content
-   Featured recommendations

Humans approve publication.

AI prepares it.

------------------------------------------------------------------------

# Daily Editorial Cycle

Morning

-   Update sources
-   Detect changes
-   Refresh evidence

Midday

-   Generate recommendations
-   Editorial review

Afternoon

-   QA
-   Publish

Continuous

-   Monitor changes
-   Recalculate confidence
-   Archive expired recommendations

------------------------------------------------------------------------

# Failure Handling

If any stage fails:

-   Stop downstream processing
-   Preserve audit history
-   Explain failure reason
-   Retry after new evidence

No recommendation bypasses the workflow.

------------------------------------------------------------------------

# Workflow Principles

1.  Facts flow forward.
2.  Evidence accumulates.
3.  AI assists.
4.  QA protects trust.
5.  Publication is earned, not automatic.

The workflow is designed to maximize long-term user trust rather than
publishing volume.
