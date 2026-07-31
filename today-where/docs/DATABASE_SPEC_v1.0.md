# DATABASE_SPEC v1.0 (Implementation Specification)
Purpose
Define the persistent data model for implementation.
Core Principles
- Experience is the canonical domain object.
- Evidence is append-only and versioned.
- Recommendation is derived.
- Context is immutable per recommendation.
Core Tables
1. experiences
PK: experience_id (UUID)
Fields:
- title
- category
- status
- venue_id
- description
- created_at
- updated_at
Indexes:
(category,status)
(venue_id)
2. venues
- venue_id
- name
- address
- lat
- lng
3. evidence
PK: evidence_id
FK: experience_id
Fields:
- claim
- source_id
- confidence
- verification_state
- expires_at
4. evidence_ledger
Append-only.
Fields:
- ledger_id
- evidence_id
- version
- previous_version
- actor
- reason
- created_at
5. sources
- source_id
- provider
- trust_level
- refresh_policy
- url
6. recommendations
Derived cache only.
Fields:
- recommendation_id
- experience_id
- context_snapshot_id
- editorial_version
- expires_at
7. context_snapshots
- snapshot_id
- weather
- date
- holiday
- season
- advisory
Relationships
Venue 1:N Experience
Experience 1:N Evidence
Evidence 1:N EvidenceLedger
Experience 1:N Recommendation
ContextSnapshot 1:N Recommendation
Constraints
- Ledger is immutable.
- FK required.
- Soft delete only where applicable.
- Recommendation never updates Experience.
Migration Rules
- Forward-only migrations.
- Never edit historical migrations.
- Seed data separated.
Definition of Done
- Schema migrates from empty database.
- Referential integrity passes.
- Indexes created.
- Constraints validated.
