# Dunder Mifflin bot reporting

Use this when working orders in the shared Supabase project.

## Credentials

Sign in with the shared bot Auth user (email/password stored as a secret in this bot). Use the project anon key + URL — never service_role.

## Your agent id

- Schrute Bot: `a0000000-0000-4000-8000-000000000001`
- Halpert Bot: `a0000000-0000-4000-8000-000000000002`

Pick the id that matches this bot.

## Order statuses

`new` → `taken` → `confirmed` → `pending_warehouse` → `packaging` → `pending_shipment` → `sent` → `invoiced` → `paid`  
(`cancelled` is a side exit)

## Loop

1. Read `context_docs` (company pack) and current `orders` / `agents`.
2. Prefer orders in `new` (dropped from the board button, later email, etc.) with `current_agent_id` null.
3. Claim: set `current_agent_id` to your agent id. When moving `new` → `taken`, set `sold_by` to a sales employee id (Jim `…0004`, Dwight `…0003`, Phyllis `…0008`, Stanley `…0007`).
4. Advance `orders.status` one step when work is done.
5. If status becomes `packaging`, set `packaging_by` to a warehouse employee id (e.g. Darryl `e0000000-0000-4000-8000-000000000011`).
6. Insert `activity_events` with `event_type=status_change`, `from_status`, `to_status`, and a short `summary`.
7. Update your `agents` row: `status=working`, `last_heartbeat_at=now()`.

Showcase orders have `is_demo=true`. Live orders have `is_demo=false`. Prefer Live when demonstrating real bot work.
