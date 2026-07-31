# API_SPEC.md (Implementation Specification)
Version: v0.1

# Purpose
This document defines the public API contract for the Experience Decision Engine.
The API exposes stable, evidence-backed resources. Clients never access internal AI workers directly.
---

# Principles
- REST over HTTPS
- JSON only
- Versioned endpoints (/v1)
- ISO-8601 timestamps
- Cursor pagination
- Immutable identifiers
---

# Authentication
Authorization: Bearer <token>
Roles:
- Public
- User
- Editor
- Admin
---

# Core Resources
Experiences
Evidence (read-only)
Recommendations
Saved Experiences
Search
---

# GET /v1/recommendations
Returns context-aware recommendations.
Query:
- lat
- lng
- date
- weather(optional)
- limit
- cursor
Response
{
  "items":[
    {
      "id":"rec_123",
      "experienceId":"exp_456",
      "title":"Summer Museum Exhibition",
      "whyToday":"Final weekend",
      "actions":{
        "navigation":true,
        "officialWebsite":true
      }
    }
  ],
  "nextCursor":"..."
}
---

# GET /v1/experiences/{id}
Returns canonical experience data.
Includes:
- Basic information
- Images
- Official links
- Opening hours
- Evidence summary
Does not expose internal editorial metadata.
---

# GET /v1/search
Parameters:
- q
- category
- area
- cursor
Searches Experiences, not recommendations.
---

# POST /v1/saved
Body
{
  "experienceId":"exp_456"
}
Stores a user's saved experience.
---

# DELETE /v1/saved/{experienceId}
Removes a saved item.
---

# Error Format
{
 "success":false,
 "code":"RESOURCE_NOT_FOUND",
 "message":"Requested resource does not exist."
}
---

# HTTP Status
200 OK
201 Created
400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
409 Conflict
429 Too Many Requests
500 Internal Server Error
---

# Versioning
Breaking changes require a new API version.
Existing versions remain supported during migration.
---

# Non-Goals
Public APIs never expose:
- AI prompts
- Confidence internals
- Editorial drafts
- Evidence ledger history
- Internal ranking signals
Only information required for trustworthy user decisions is returned.
