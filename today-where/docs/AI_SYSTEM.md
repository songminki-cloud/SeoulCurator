# AI_SYSTEM.md

> Version: v0.1 (Draft)

# Purpose

This document defines how AI participates in the Experience Decision
Engine.

The guiding principle is:

> AI assists decisions. AI does not create truth.

AI is an implementation layer, not a source of authority.

------------------------------------------------------------------------

# AI Design Philosophy

AI has four responsibilities:

1.  Understand information
2.  Organize information
3.  Explain information
4.  Assist editorial decisions

AI must never:

-   Invent facts
-   Hide uncertainty
-   Publish without evidence
-   Override verified data

------------------------------------------------------------------------

# AI Architecture

    Collected Data
          │
          ▼
    Knowledge Extraction Workers
          │
          ▼
    Evidence Validation
          │
          ▼
    Editorial Workers
          │
          ▼
    Context Workers
          │
          ▼
    QA Workers
          │
          ▼
    Recommendation Generation

------------------------------------------------------------------------

# AI Worker Catalog

## 1. Ingestion Worker

Input: - Raw HTML - APIs - PDFs - Structured feeds

Output: - Normalized entities

Responsibility: - Extract structured fields only.

------------------------------------------------------------------------

## 2. Classification Worker

Assigns:

-   Category
-   Audience
-   Tags
-   Themes

Must not infer unsupported attributes.

------------------------------------------------------------------------

## 3. Evidence Worker

Creates Evidence objects.

Tasks:

-   Match claims to sources
-   Detect conflicts
-   Estimate confidence
-   Flag missing information

Output:

Evidence only.

Never recommendations.

------------------------------------------------------------------------

## 4. Editorial Worker

Produces editorial candidates.

Questions:

-   Is this recommendation-worthy?
-   Why today?
-   What evidence supports this?

Output:

Editorial Proposal

Human or policy approval may still be required.

------------------------------------------------------------------------

## 5. Context Worker

Consumes:

-   Weather
-   Holidays
-   Time
-   Seasonal signals

Produces:

Context-aware recommendation reasons.

Example:

Instead of:

"This exhibition is good."

Produce:

"This exhibition is a strong rainy-day indoor option and closes this
weekend."

------------------------------------------------------------------------

## 6. QA Worker

Checks:

-   Missing evidence
-   Unsupported claims
-   Expired facts
-   Broken links
-   Low confidence

Failure blocks publication.

------------------------------------------------------------------------

# Truth Engine

The Truth Engine governs every AI response.

Levels:

## Level 1 --- Verified Fact

Directly supported by trusted evidence.

Safe to display.

## Level 2 --- Aggregated Evidence

Derived from multiple trusted sources.

Must use cautious language.

## Level 3 --- Editorial Inference

Useful editorial judgement.

Must remain explainable.

## Level 4 --- Unsupported Guess

Forbidden.

Never displayed.

------------------------------------------------------------------------

# Confidence Policy

Confidence is attached to evidence, not AI.

Recommendation confidence depends on:

-   Source quality
-   Evidence consistency
-   Metadata completeness
-   Verification freshness

Low confidence reduces visibility or blocks publication.

------------------------------------------------------------------------

# Prompt Philosophy

Every worker prompt must include:

-   Role
-   Allowed inputs
-   Allowed outputs
-   Forbidden behaviors
-   Evidence requirements

Prompts should prefer deterministic structured outputs.

------------------------------------------------------------------------

# Model Independence

Workers must communicate through structured objects.

This allows replacement of GPT, Claude, Gemini or future models without
changing the architecture.

------------------------------------------------------------------------

# Failure Policy

When AI is uncertain:

1.  Ask for more evidence.
2.  Reduce confidence.
3.  Escalate for review.
4.  Never fabricate missing facts.

Trust always overrides completeness.

------------------------------------------------------------------------

# Future AI Modules

Planned:

-   Taste Engine
-   Itinerary Generator
-   Multi-agent Editorial Office
-   Personal Context Engine
-   Conversational Planner

These modules consume existing objects rather than redefining them.
