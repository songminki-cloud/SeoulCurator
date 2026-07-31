# JSON_SCHEMA_PACK_SPEC v1.0
Purpose
Define the canonical JSON Schemas for all domain objects.
These schemas serve as the single source of truth for:
- API validation
- AI Worker contracts
- Event payload validation
- Database mapping
- Client SDK generation
Schema Version: 1.0
Draft: JSON Schema 2020-12
Schema Design Principles
- Stable object identity
- Explicit required fields
- No implicit defaults
- Forward-compatible extensions
- UUID identifiers
- RFC3339 timestamps
Experience Schema
Required:
- experienceId
- title
- category
- venueId
- status
- createdAt
- updatedAt
Optional:
- description
- images[]
- tags[]
- officialLinks[]
Evidence Schema
Required:
- evidenceId
- experienceId
- claim
- sourceId
- confidence
- verificationState
- collectedAt
Optional:
- expiresAt
- reviewer
- notes
Recommendation Schema
Required:
- recommendationId
- experienceId
- contextSnapshotId
- whyToday
- editorialVersion
- expiresAt
Optional:
- actions
- evidenceSummary
Context Snapshot Schema
Required:
- snapshotId
- generatedAt
- date
- timezone
Optional:
- weather
- temperature
- holiday
- season
- advisory
Editorial Proposal Schema
Required:
- proposalId
- experienceId
- rationale
- audience
- referencedEvidenceIds
- status
Common Types
UUID:
string / format: uuid
Timestamp:
string / format: date-time
Confidence:
number
minimum: 0
maximum: 100
Validation Rules
- Reject unknown required fields.
- Preserve unknown optional fields.
- Validate enum values.
- Reject invalid UUIDs.
- Reject malformed timestamps.
Compatibility Policy
Breaking changes:
- Remove field
- Rename field
- Change field type
Non-breaking changes:
- Add optional field
- Add enum value (where supported)
- Extend metadata
Definition of Done
Every schema must include:
- Identifier
- Version
- Required fields
- Examples
- Validation tests
- Backward compatibility review
