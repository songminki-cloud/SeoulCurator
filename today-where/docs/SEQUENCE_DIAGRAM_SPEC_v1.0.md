# SEQUENCE_DIAGRAM_SPEC v1.0
Purpose
Define the canonical runtime interaction flows between services and AI workers.
These sequence specifications are intended to be translated into Mermaid or PlantUML diagrams.
1. Recommendation Generation Flow
User -> API Gateway : Request recommendations
API Gateway -> Context Engine : Build context snapshot
Context Engine -> Recommendation Engine : ContextSnapshot
Recommendation Engine -> Evidence Service : Load verified evidence
Recommendation Engine -> Editorial Engine : Request editorial ranking
Editorial Engine -> Recommendation Engine : Editorial proposal
Recommendation Engine -> API Gateway : Recommendation list
API Gateway -> User : JSON response
2. Evidence Refresh Flow
Scheduler -> Source Connector
Source Connector -> Fact Collector
Fact Collector -> Evidence Engine
Evidence Engine -> QA Worker
QA Worker -> Event Bus : EvidenceVerified / EvidenceExpired
3. Editorial Review Flow
Editorial Proposal -> Chief Editor
Chief Editor -> QA Worker
QA Worker -> Publisher
Publisher -> Event Bus : RecommendationPublished
4. Experience Creation Flow
Reporter -> Experience Service
Experience Service -> Database
Experience Service -> Event Bus : ExperienceCreated
Event Bus -> Search Index
Event Bus -> Editorial Engine
Cross-Cutting Rules
Every request carries correlation_id.
All domain events are immutable.
Consumers must be idempotent.
External calls must define timeout and retry policy.
Failures emit structured events.
Latency Targets
Recommendation API: <500 ms (cached), <2 s (fresh)
Evidence refresh batch: configurable
Editorial approval pipeline: <60 s
Event delivery: near real-time
Definition of Done
Every major user journey has a sequence diagram.
All service boundaries identified.
Sync/async interactions documented.
Error paths documented.
Event emissions explicitly shown.
