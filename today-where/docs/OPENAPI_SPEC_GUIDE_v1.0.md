# OPENAPI_SPEC_GUIDE v1.0
Purpose
This document defines the canonical REST API contract in a form that can be translated directly into an OpenAPI 3.1 specification.
API Conventions
Base URL:
/v1
Content-Type:
application/json
Authentication:
Authorization: Bearer <token>
Resource IDs:
UUID v4
Time:
RFC3339 / ISO-8601 UTC
Standard Response
Success
{
  "data": {},
  "meta": {},
  "links": {}
}
Error
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Human readable message"
  }
}
Experience Endpoints
GET    /experiences
GET    /experiences/{id}
POST   /experiences   (Editor/Admin)
PATCH  /experiences/{id}
DELETE /experiences/{id} (soft delete)
Recommendation Endpoints
GET /recommendations
Query:
- lat
- lng
- date
- limit
- cursor
Returns context-aware recommendations only.
Search Endpoints
GET /search
Supported filters:
- q
- area
- category
- tags
- date
Saved Endpoints
GET    /saved
POST   /saved
DELETE /saved/{experienceId}
Pagination Contract
Cursor based.
meta:
- nextCursor
- hasNext
- count
Schema References
#/components/schemas
Experience
Venue
EvidenceSummary
Recommendation
ContextSnapshot
Pagination
Error
Security
OAuth2 Bearer Tokens
Roles:
Public
User
Editor
Admin
Role-based authorization required for write operations.
Versioning Policy
Breaking change:
Create /v2.
Non-breaking change:
Add optional fields only.
Definition of Done
The API specification is complete when:
- Every endpoint has request/response schemas.
- Every schema validates.
- OpenAPI 3.1 document passes validation.
- Error catalog is complete.
- Example payloads exist.
- SDK generation succeeds without manual edits.
