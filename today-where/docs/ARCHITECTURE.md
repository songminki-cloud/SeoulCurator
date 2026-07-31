# ARCHITECTURE.md

> Version: v0.1 (Draft)

# Purpose

This document defines the high-level architecture of the Experience
Decision Engine.

The architecture is designed around one principle:

> AI does not create facts. AI organizes verified information into
> trustworthy decisions.

------------------------------------------------------------------------

# System Overview

    External Sources
            │
            ▼
    Collection Layer
            │
            ▼
    Normalization Layer
            │
            ▼
    Verification Layer
            │
            ▼
    Experience Database
            │
            ├──────────────┐
            ▼              ▼
    Evidence Engine    Experience Graph
            │              │
            └──────┬───────┘
                   ▼
            Editorial Engine
                   │
                   ▼
             Context Engine
                   │
                   ▼
               QA Engine
                   │
                   ▼
              Publish Layer
                   │
                   ▼
             User Experience

------------------------------------------------------------------------

# Core Architecture

## Experience Database

The Experience Database is the source of truth.

Each Experience represents a real-world place, event, popup, exhibition
or activity.

It stores facts only.

It never stores recommendations.

------------------------------------------------------------------------

## Evidence Engine

Purpose:

Collect, evaluate and score evidence supporting an Experience.

Responsibilities:

-   Verify official facts
-   Resolve conflicting sources
-   Record evidence confidence
-   Preserve traceability

Output:

Evidence Object

------------------------------------------------------------------------

## Editorial Engine

Purpose:

Determine whether an Experience deserves recommendation.

Inputs:

-   Experience
-   Evidence
-   Context

Outputs:

-   Publish
-   Hold
-   Reject

Editorial decisions prioritize quality over quantity.

------------------------------------------------------------------------

## Context Engine

Purpose:

Transform a valid Experience into today's recommendation.

Context examples:

-   Weather
-   Season
-   Holiday
-   Time
-   Opening today
-   Ending soon

The same Experience may produce different recommendations depending on
context.

------------------------------------------------------------------------

## QA Engine

Purpose:

Protect user trust.

Validation includes:

-   Missing evidence
-   Conflicting information
-   Low confidence
-   Incomplete metadata
-   Expired information

If QA fails, the recommendation is not published.

------------------------------------------------------------------------

## Experience Graph

Purpose:

Connect Experiences.

Relationships include:

-   Nearby
-   Same area
-   Same venue
-   Similar audience
-   Similar theme

The graph supports future itinerary generation without changing the core
model.

------------------------------------------------------------------------

# AI Responsibilities

AI is responsible for:

-   Classification
-   Summarization
-   Tag generation
-   Context understanding
-   Editorial assistance

AI is NOT responsible for:

-   Creating facts
-   Guessing missing information
-   Publishing without evidence

------------------------------------------------------------------------

# Data Flow

1.  Collect raw data
2.  Normalize entities
3.  Verify facts
4.  Build Experience
5.  Generate Evidence
6.  Editorial evaluation
7.  Context evaluation
8.  QA validation
9.  Publish recommendation

------------------------------------------------------------------------

# Design Principles

-   Facts are immutable until verified.
-   Evidence must be traceable.
-   Recommendations are temporary.
-   Experiences are permanent.
-   Every layer has one responsibility.
-   Trust is preferred over automation.

------------------------------------------------------------------------

# Future Extensions

Future modules plug into this architecture without modifying the core:

-   Personalization
-   Taste Engine
-   Reservation
-   AI Itinerary
-   Experience API

The architecture intentionally separates data, evidence, editorial
judgment and recommendation generation.
