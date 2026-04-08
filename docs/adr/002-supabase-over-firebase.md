# ADR 002: Supabase Over Firebase

## Status
Accepted

## Context
The assessment requires Supabase (Auth, DB, Edge Functions). But beyond the requirement, we evaluated why Supabase is the right choice for a delivery app.

## Decision
Use **Supabase** for all backend services.

## Consequences

**Pros:**
- **Real Postgres** — SQL, indexes, RLS policies, triggers, and functions. Not a document store.
- **Row Level Security** — Drivers can only see their own data. Policy enforcement at the database level, not application level.
- **Realtime** — Built-in WebSocket subscriptions on Postgres changes. No extra infra.
- **Edge Functions** — Deno runtime, deployed alongside the database. Perfect for webhooks.
- **Auth** — GoTrue provides email/password, phone OTP, and JWT management.
- **Open source** — No vendor lock-in. Can self-host if needed.

**Compared to Firebase:**
| Feature | Supabase | Firebase |
|---------|----------|---------|
| Database | Postgres (relational) | Firestore (document) |
| Real-time | Postgres changes | Firestore listeners |
| Auth | GoTrue (JWT) | Firebase Auth |
| Functions | Deno Edge Functions | Cloud Functions (Node) |
| Security | RLS at DB level | Security Rules |
| Pricing | Generous free tier | Pay-per-read/write |
| SQL Support | Native | None |

**Why Supabase wins for delivery apps:**
- Delivery data is inherently relational (driver → deliveries → status transitions)
- Distance matrix queries benefit from SQL joins and indexes
- RLS ensures multi-tenant security without application logic
- Realtime subscriptions with filters (`driver_id = auth.uid()`) are efficient
