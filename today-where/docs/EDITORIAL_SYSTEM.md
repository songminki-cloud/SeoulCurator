# EDITORIAL_SYSTEM.md

> Version: v0.1 (Draft)

# Purpose

This document defines the Editorial System that transforms verified
information into trustworthy recommendations.

The Editorial System is the decision-making layer of the Experience
Decision Engine.

It is responsible for answering:

> "What should users see today?"

------------------------------------------------------------------------

# Editorial Philosophy

The system does not optimize for the largest number of recommendations.

It optimizes for the highest quality recommendations.

Publishing fewer, better recommendations is preferred over publishing
everything.

------------------------------------------------------------------------

# Editorial Organization

                    Reporter
                        │
                        ▼
                Fact Collector
                        │
                        ▼
              Evidence Analyst
                        │
                        ▼
                    AI Editor
                        │
                        ▼
                Chief Editor
                        │
                        ▼
                    QA Review
                        │
                        ▼
                   Publisher
                        │
                        ▼
                      Users

------------------------------------------------------------------------

# Reporter

Purpose:

Discover new Experiences.

Responsibilities:

-   Monitor official announcements
-   Detect new exhibitions
-   Detect popups
-   Detect seasonal events
-   Detect updates

Reporter does not judge quality.

------------------------------------------------------------------------

# Fact Collector

Purpose:

Collect structured facts.

Collects:

-   Dates
-   Locations
-   Prices
-   Official links
-   Images
-   Operating hours

Output:

Verified factual dataset.

------------------------------------------------------------------------

# Evidence Analyst

Purpose:

Transform collected facts into Evidence.

Responsibilities:

-   Link claims to sources
-   Calculate confidence
-   Detect conflicts
-   Flag missing evidence

No recommendation is created here.

------------------------------------------------------------------------

# AI Editor

Purpose:

Prepare editorial candidates.

Questions:

-   Why today?
-   Who is it for?
-   What makes it relevant?

Produces:

Editorial Proposal.

The proposal is always evidence-backed.

------------------------------------------------------------------------

# Chief Editor

Purpose:

Protect editorial quality.

Checks:

-   Diversity
-   Freshness
-   Context relevance
-   Duplicate themes
-   Daily balance

Chief Editor may reject technically correct recommendations if they
reduce overall quality.

------------------------------------------------------------------------

# QA Review

Purpose:

Protect trust before publication.

Checks:

-   Unsupported claims
-   Broken references
-   Low confidence
-   Expired information
-   Editorial consistency

------------------------------------------------------------------------

# Publisher

Only publishes recommendations that satisfy:

-   Verified facts
-   Sufficient evidence
-   Editorial approval
-   QA pass

Publication is earned.

Never automatic by default.

------------------------------------------------------------------------

# Daily Editorial Cycle

## Morning

-   Refresh evidence
-   Detect new Experiences
-   Recalculate confidence

## Editorial Session

-   Generate candidates
-   Rank by editorial value
-   Remove duplicates
-   Apply diversity rules

## Publication

-   QA validation
-   Publish Today's Picks
-   Archive expired recommendations

------------------------------------------------------------------------

# Diversity Rules

Avoid recommending:

-   The same venue repeatedly
-   The same category repeatedly
-   Similar experiences on the same day

A balanced homepage is preferred over a popularity-only homepage.

------------------------------------------------------------------------

# Surprise Rule

Approximately:

90% reliable recommendations

10% unexpected discoveries

The goal is to reward exploration without reducing trust.

------------------------------------------------------------------------

# Human Oversight

Humans intervene when:

-   Confidence is low
-   Sources conflict
-   Sensitive content appears
-   Editorial quality is uncertain

AI prepares.

Humans approve.

------------------------------------------------------------------------

# Success Metrics

Editorial success is measured by:

-   Decision Rate
-   Recommendation quality
-   Trust retention
-   Editorial diversity

Not by publishing volume.

------------------------------------------------------------------------

# Editorial Principles

1.  Quality before quantity.
2.  Trust before engagement.
3.  Evidence before opinion.
4.  Context before popularity.
5.  Users before algorithms.

The Editorial System is the heart of the Experience Decision Engine.
