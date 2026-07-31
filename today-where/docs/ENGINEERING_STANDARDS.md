# ENGINEERING_STANDARDS.md

# ENGINEERING_STANDARDS.md
Version: v0.1 (Draft)

## Purpose
This document defines the engineering standards for every repository in the Experience Decision Engine.
Architecture documents describe WHAT to build.
Engineering Standards define HOW to build it.
---

# Core Engineering Principles
1. Trust before speed.
2. Readability before cleverness.
3. Explicit over implicit.
4. Testability by default.
5. Observability is mandatory.
---

# Repository Structure
/apps
  /web
  /mobile
  /admin
/services
  /experience
  /evidence
  /editorial
  /context
  /search
/packages
  /shared
  /ui
  /types
  /config
/docs
/tests
/scripts
Each service owns its domain.
---

# Naming Conventions
Classes:
- PascalCase
Functions:
- camelCase
Files:
- kebab-case
Constants:
- UPPER_SNAKE_CASE
Database tables:
- snake_case (plural)
API paths:
- lowercase with hyphens
---

# API Standards
- REST for public APIs.
- Version every endpoint.
- Stable response schema.
- ISO-8601 timestamps.
- Pagination for collections.
- Structured error responses.
Example:
{
  "success": false,
  "code": "EVIDENCE_NOT_FOUND",
  "message": "Evidence does not exist."
}
---

# Database Rules
- Never delete historical evidence.
- Prefer soft delete where history matters.
- Foreign keys are required.
- Migrations are immutable.
- Every schema change is reviewed.
---

# Testing Standards
Minimum requirements:
- Unit tests
- Integration tests
- API contract tests
Critical modules additionally require:
- End-to-end tests
- Regression tests
Every bug receives a regression test.
---

# Logging
Log:
- Requests
- Errors
- Editorial actions
- Evidence changes
- Publication events
Never log secrets or personal data.
---

# Security
- Authentication required.
- Authorization at service boundaries.
- Encrypt secrets.
- Validate every external input.
- Rate limit public APIs.
---

# Code Review Checklist
Before merge:
- Tests pass
- Documentation updated
- Naming follows standards
- No duplicated logic
- Error handling present
- Metrics/logging added where appropriate
---

# Definition of Done
A feature is complete only if:
- Code is merged
- Tests pass
- Documentation updated
- Monitoring added
- Rollback possible
- Product acceptance criteria satisfied
---

# Engineering Culture
Prefer small pull requests.
Prefer incremental delivery.
Optimize for maintainability over short-term velocity.
A system that can be safely evolved is more valuable than one that grows quickly.
