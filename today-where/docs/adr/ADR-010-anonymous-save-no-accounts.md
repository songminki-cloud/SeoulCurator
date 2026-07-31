# ADR-010 — Why Saved Works Without Accounts

Status: Accepted
Date: 2026-07-31

## Context

The document set contains a genuine contradiction. `PRODUCT.md` and `README.md`
list **Saved** in the MVP scope, and `API_SPEC_v0.1.md` defines
`GET/POST/DELETE /v1/saved` with Bearer authentication and a `User` role. But
`DATA_MODEL.md` classifies `User Profile` as a **Future Object, excluded from the
MVP**, and `DATABASE_SPEC_v1.0.md` defines no `users` and no `saved` table.

Saving to a server account requires an account. One of the two positions has to
give.

There is a second consideration. `ADR-007` makes Decision Rate the primary KPI
and counts **Save** as one of its three qualifying actions. Whatever Saved
becomes, the save action must remain measurable.

## Decision

**No end-user accounts in the MVP. Saved is client-side state.**

1. Saved experiences live in the browser's `localStorage`, keyed by
   `experience_id`.
2. `POST /v1/saved` and `DELETE /v1/saved/{id}` are removed from the MVP API.
3. The Saved screen resolves its stored IDs through `GET /v1/experiences?ids=…`,
   so the displayed facts are always current — a saved item whose dates have
   changed or which has ended shows that.
4. **The save action is still measured.** A save emits an interaction event
   carrying an anonymous, client-generated device ID — the *action*, not the
   saved content. Decision Rate remains computable.
5. Authentication exists only for Editor and Admin roles, which the Admin console
   requires regardless.

## Rationale

Accounts are not a small feature. They bring registration, session management,
password reset or an identity provider, personal-data storage, deletion requests,
and the privacy obligations that follow. `PRODUCT.md` excludes personalization
from the MVP, so an account would carry no benefit beyond cross-device sync.

Cross-device sync is real but minor for a product whose defining journey —
`UI_UX.md`'s "open, decide, navigate, visit" in under a minute — happens on one
device in one sitting.

Keeping the save *event* while dropping the save *record* preserves the KPI at
essentially zero cost. The device ID identifies a browser, not a person, and no
saved content leaves the device.

This also removes the `DATA_MODEL.md` contradiction rather than papering over it:
`User Profile` stays a Future Object, exactly as classified.

## Alternatives Considered

### Full accounts in the MVP

Rejected. Contradicts `DATA_MODEL.md`'s explicit MVP exclusion and adds
substantial scope for cross-device sync alone.

### Server-side anonymous sessions (cookie-issued opaque ID owning saved rows)

Rejected. It reintroduces per-user server-side storage — and its retention and
deletion obligations — while still not surviving a cleared cookie. It pays most
of the account cost for a fraction of the benefit.

### Drop Saved from the MVP entirely

Rejected. `ADR-007` counts Save as a decision action, and `UI_UX.md` defines
Saved as the place that stores future intentions. Removing it would remove a
third of the primary KPI's numerator.

## Architectural Consequences

Requires:

- Client-side saved-list storage with a versioned key
- A batch experience-lookup endpoint (`GET /v1/experiences?ids=…`)
- An anonymous interaction-event endpoint
- Admin-only authentication

Not required: `users` table, `saved` table, session store, password handling,
personal-data deletion flow.

## Design Rules

- No personally identifying information is collected. The device ID is random and
  client-generated.
- Saved *content* never reaches the server; only the fact that a save occurred.
- The client stores IDs, never denormalized experience data — facts are always
  re-resolved from the API so a saved item cannot go stale.
- Clearing browser storage clears the saved list. This is stated in the UI.

## Migration Path

When accounts arrive, the local list becomes the seed for a first sync: on first
login, upload the stored IDs and merge. Nothing in this decision blocks that.

## Review Policy

Revisit when personalization enters scope (`PRODUCT.md` Future Vision), when
cross-device continuity is shown to matter to Decision Rate, or when a feature
genuinely requires server-side per-user state.
