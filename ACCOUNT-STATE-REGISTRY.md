# AQX Account State Registry & Backup

**Purpose:** Central backup/catalog for all account states, their presentation pages, and session policy. Add future states here first so the list remains consolidated.

**Status:** Reference registry only. It is not a runtime authorization source and must never grant access, create a session, or override database/Edge Function decisions.

**Authoritative runtime source:** Supabase Identity project `fkiokwwztbyztleeuwks`, especially `public.aqx_identity_my_status()`, `public.aqx_start_restricted_session(...)`, `public.aqx_touch_restricted_session(...)`, and the `aqx-identity` Edge Function.

## Session modes

| Mode | Meaning | Allowed use |
|---|---|---|
| `normal` | Normal AQX session | Normal secure pipeline, SOC approval, then dashboard/service redirect |
| `restricted_temporary` | Server-issued restricted display session | Only the approved account-status page; 15-minute inactivity timeout, refreshed by successful server validation |
| `no_session` | No restricted display session | Static email verification/registration notice only; no protected account data |

A restricted temporary session is not a normal session and must not be accepted by dashboard, wallet, or service APIs. The server must validate its hashed token, authenticated user ownership, active status, expiry, and inactivity window.

## Current database-backed states

| Status code from `aqx_identity_my_status()` | Arabic label | Details page | Session mode | Database trigger/source |
|---|---|---|---|---|
| `active` | الحساب نشط | No status page | `normal` | No active blocking state |
| `email_unverified` | بريد غير موثّق | `email-unverified.html` | `no_session` | `auth.users.email_confirmed_at IS NULL` |
| `account_deleted_retention` | حساب محذوف وفي فترة الاحتفاظ | `account-deleted-retention.html` | `restricted_temporary` | Pending row in `private.aqx_account_deletion_requests` |
| `account_closed` | حساب مغلق بطلب صاحبه | `account-closed.html` | `restricted_temporary` | Disabled row in `private.aqx_account_self_controls` |
| `account_inactive` | حساب غير مفعّل | `account-inactive.html` | `restricted_temporary` | Disabled row in `private.aqx_account_admin_controls` |
| `account_paused` | حساب موقوف مؤقتًا | `account-paused.html` | `restricted_temporary` | `private.aqx_account_security_state.status = frozen` with a future `frozen_until` |
| `account_under_review` | حساب تحت المراجعة الأمنية | `account-under-review.html` | `restricted_temporary` | `private.aqx_account_security_state.status = review` |
| `account_permanently_banned` | حساب محظور نهائيًا | `account-permanently-banned.html` | `restricted_temporary` | `private.aqx_account_security_state.status = banned`, or a permanent account access block |
| `account_suspended` | حساب معلّق مؤقتًا | `account-suspended.html` | `restricted_temporary` | Active temporary Auth ban or expiring access block |
| `account_restricted` | حساب مقيّد جزئيًا | `account-restricted.html` | `restricted_temporary` | Account access block with partial-restriction rule code |
| `email_abuse_blocked` | بريد محظور بسبب إساءة الاستخدام | `email-abuse-blocked.html` | `restricted_temporary` | Active email/domain access block or signup blocklist abuse reason |
| `email_registration_blocked` | بريد محظور من التسجيل | `email-registration-blocked.html` | `restricted_temporary` | Active email/domain access block, signup blocklist, or disposable-email rule |

## Existing presentation files

- `account-deleted-retention.html`
- `account-closed.html`
- `account-inactive.html`
- `account-paused.html`
- `account-under-review.html`
- `account-permanently-banned.html`
- `account-suspended.html`
- `account-restricted.html`
- `email-abuse-blocked.html`
- `email-registration-blocked.html`
- `email-unverified.html` (static notice; no restricted session)

Shared renderer and server validation:
- `aqx-account-state-page.js`
- `secure-aqx.html` (entry gateway; restricted-session check is performed before the normal CAPTCHA/SOC path)
- `dashboard-entry-guard.js` (central dashboard verifies the existing normal AQX session and receives an SOC allow decision before revealing the dashboard; it creates no session)

## Future-state intake template

Copy this block for every new state. Do not reuse an existing code for a different meaning.

```yaml
status_code: new_unique_lower_snake_case
label_ar: "اسم الحالة بالعربية"
details_page: "new-state-page.html"
session_mode: restricted_temporary # normal | restricted_temporary | no_session
database_source:
  table_or_auth_field: "exact existing/new source"
  condition: "exact server-side condition"
restriction_type: "exact restricted-session type, if applicable"
reason_policy: server_generated_only
started_at_field: "database timestamp or null"
expires_at_field: "database timestamp or null"
permanent: false
appeal_allowed: false
reactivation_allowed: false
data_exposure: minimum_required_status_metadata
runtime_changes_required:
  - "aqx_identity_my_status() mapping"
  - "aqx_start_restricted_session(...) classification, if applicable"
  - "login.html status-code-to-page mapping, if applicable"
  - "secure-aqx.html page allowlist"
  - "aqx-account-state-page.js allowed page and exact status/page binding"
  - "new dedicated HTML page"
  - "tests for normal, temporary, expired, revoked, and wrong-status paths"
reviewed: false
activated: false
```

## Required onboarding procedure for a future state

1. Add the new state to this registry with a unique status code and exact database trigger.
2. Decide explicitly whether it uses `normal`, `restricted_temporary`, or `no_session`. Do not infer the mode from the page name.
3. Implement the server-side state mapping and restricted-session classification first. The registry alone never activates a state.
4. Create the dedicated page and add its exact filename to the server-approved route allowlist and shared page renderer.
5. Ensure the page displays only server-returned, minimum-necessary metadata. Never trust a status, reason, permission, or expiry supplied by browser storage.
6. Confirm the restricted token cannot access dashboard, wallet, or service APIs.
7. Add test coverage for expiry, revocation, status changes, wrong-page access, and normal-session isolation.
8. Mark `reviewed: true` and `activated: true` only after server-side implementation and the final tests are complete.

## Security invariants

- The database and server-side Identity/SOC logic remain authoritative; this document is not.
- Do not add a client-only status that can authorize or block an account.
- Never store raw restricted-session tokens in database tables; store token hashes only.
- Restricted sessions are user-bound, revocable, and limited to 15 minutes of inactivity.
- A restricted session never carries `dashboard_access` proof and never bypasses normal SOC approval for dashboard access.
- Unknown or unmapped states fail closed to the existing safe status route; do not guess a page or grant access.
- Keep the user's private profile data out of public status pages. Show only status metadata returned by the authorized Identity endpoint.

## Change log

- 2026-11-30: Initial registry created from the current database status function and existing status-page mappings.
- 2026-11-30: Shared renderer hardened to require both the expected status code and the exact server-approved page path.
- 2026-11-30: Pending account-deletion requests are now included in the central server access check and restricted-session creation; the state is routed to `account-deleted-retention.html` with a temporary display session.
- 2026-11-30: Active Supabase Auth bans are now included in the central access check and routed through the restricted temporary session to `account-suspended.html`.
- 2026-11-30: Active domain entries in `private.aqx_signup_blocklist` are now mapped by `aqx_identity_my_status()` to the matching abuse or registration-blocked page, keeping the status response aligned with the restricted-session classification.
- 2026-11-30: Normal AQX session creation and refresh now call a private server-side access guard. Pending deletion, self/admin disablement, active account/email/domain blocks, signup blocklists, disposable domains, active Auth bans, and active security restrictions prevent normal-session issuance or revoke active normal sessions on the next server validation. The guard is private and not executable by client roles.
- 2026-11-30: The central dashboard now remains hidden until `dashboard-entry-guard.js` validates the existing Supabase Auth session, AQX session token, and SOC dashboard-access decision. The guard does not create a parallel session.
- 2026-11-30: AQX-SOC dashboard checks now use HMAC-derived IP/user rate-limit buckets (40/IP and 12/user per 15 minutes), matching the existing AQX login thresholds.
