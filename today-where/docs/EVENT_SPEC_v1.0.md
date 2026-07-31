# EVENT_SPEC v1.0
Purpose
Define the domain events, producers, consumers, payload contracts, ordering, retry policy, and delivery guarantees for the Experience Decision Engine.
Event Principles
- Events represent completed domain facts.
- Events are immutable.
- Producers never assume consumer behavior.
- Consumers must be idempotent.
- Domain events are versioned.
Core Event Flow
SourceUpdated
→ ExperienceCreated
→ FactsCollected
→ EvidenceVerified
→ EditorialProposalCreated
→ EditorialApproved
→ RecommendationGenerated
→ RecommendationPublished
→ RecommendationExpired
Event Contract
Every event defines:
- event_id (UUID)
- event_type
- event_version
- occurred_at (ISO-8601)
- producer
- aggregate_id
- correlation_id
- payload
Key Events
ExperienceCreated
Producer: Experience Service
Consumers: Search, Editorial
EvidenceVerified
Producer: Evidence Engine
Consumers: Editorial, QA
EvidenceExpired
Producer: Evidence Engine
Consumers: Recommendation Engine
EditorialApproved
Producer: Editorial System
Consumers: Recommendation Engine
ContextUpdated
Producer: Context Engine
Consumers: Recommendation Engine
RecommendationGenerated
Producer: Recommendation Engine
Consumers: Publisher, Analytics
RecommendationPublished
Producer: Publisher
Consumers: Mobile, Web, Analytics
RecommendationExpired
Producer: Recommendation Engine
Consumers: Publisher
Delivery Guarantees
Delivery: At-least-once
Consumers must be idempotent.
Ordering guaranteed only within the same aggregate.
Retry Policy
Transient failures:
- Exponential backoff
- Maximum 5 retries
Permanent failures:
- Dead Letter Queue
- Manual investigation
Outbox Pattern
All domain events are written to an Outbox table within the same transaction as the domain change.
A background dispatcher publishes events reliably.
Schema Evolution
Breaking payload changes require a new event version.
Consumers must tolerate unknown fields.
Observability
Capture:
- event latency
- publish success rate
- consumer lag
- retry count
- dead-letter count
Definition of Done
An event implementation is complete when:
- Payload schema documented
- Producer implemented
- Consumer contract tested
- Idempotency verified
- Retry behavior tested
- Monitoring enabled
