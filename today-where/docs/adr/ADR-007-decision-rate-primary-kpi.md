# ADR-007 — Why Decision Rate Is the Primary KPI?

Status: Accepted
Date: 2026-07-31

## Context
Many digital products optimize for engagement metrics such as:
- Click-through rate (CTR)
- Session duration
- Daily active users (DAU)
- Page views
- Scroll depth
These metrics measure attention.
The Experience Decision Engine exists to help users make confident decisions, not simply spend more time in the product.

## Decision
Decision Rate is the primary product KPI.
Decision Rate measures how often a user reaches a confident decision and proceeds to an action.
Examples of actions include:
- Opening navigation
- Visiting the official website
- Saving an experience for later
- Starting a booking flow

## Definition
Decision Rate =
Successful Decision Actions
------------------------------------
Qualified Recommendation Sessions
A recommendation session begins when a user views a recommendation.
It ends when the user either performs a meaningful action or abandons the session.

## Motivation
Optimizing for Decision Rate aligns the entire platform with its mission:
- Reduce decision friction
- Increase user confidence
- Encourage real-world action
- Build long-term trust
A recommendation that helps a user decide in 30 seconds is more valuable than one that keeps the user browsing for 30 minutes.

## Supporting Metrics
Decision Rate is supported by secondary metrics:
- Recommendation View Rate
- Navigation Click Rate
- Official Website Click Rate
- Save Rate
- Return Rate
- Recommendation Diversity
- Evidence Coverage
These metrics diagnose performance but do not replace the primary KPI.

## Metrics Not Optimized Directly
The platform does not optimize for:
- Maximum session time
- Endless scrolling
- Clickbait
- Artificial engagement
- Notification volume
Higher engagement is acceptable only when it improves decision quality.

## Architectural Consequences
This decision affects:
- Editorial ranking
- Home feed design
- Recommendation generation
- UX prioritization
- Analytics model
- Experiment evaluation
Every optimization should be evaluated against its impact on Decision Rate.

## Experiment Policy
New features must answer:
- Does this reduce decision friction?
- Does it improve trust?
- Does it increase successful decisions?
If a feature increases engagement but decreases Decision Rate, it should be reconsidered.

## Long-term Impact
Decision Rate encourages product teams to optimize for outcomes rather than attention.
This creates alignment between:
- Product
- Engineering
- Editorial
- AI Systems
- UX Design
Everyone works toward the same objective: helping users make better decisions.

## Review Policy
This ADR should change only if the mission of the platform changes from decision support to attention optimization.
Such a change would require revisiting the Product, UX, Editorial, and Analytics architecture.
