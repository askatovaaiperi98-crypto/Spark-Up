---
name: Spark Up rollout constraints
description: Product rules and scope limits for the approved Spark Up web rollout.
---

## Role boundaries

- `student` and `editor` are separate roles.
- `moderator` keeps the existing volunteer-hour review permissions.
- Only the authorized team assigns roles; applications never create accounts or grant roles.
- Editors manage content, not users or roles.
- Coordinators are limited to their own club; administrators retain full access.

**Why:** the project owner approved this role map for the staged Spark Up rollout.

**How to apply:** enforce permissions on the server and preserve existing roles and account records.

## Web and public-content scope

- Work only on the web/API scope for this rollout; do not open, change, run, or test Expo/mobile files or workflows.
- Public content supports Russian and Kyrgyz.
- Keep international opportunities in a separate catalog from events.
- Do not add fabricated news, events, clubs, statistics, or test records to the working database.
- Preserve PostgreSQL, Clerk, existing routes, accounts, data, visual identity, and the volunteer cabinet; use blue only as an accent.

**Why:** these are explicit project constraints from the project owner.

**How to apply:** make additive changes, keep empty states truthful, and stop for approval before destructive changes, risky migrations, or auth-system changes.
