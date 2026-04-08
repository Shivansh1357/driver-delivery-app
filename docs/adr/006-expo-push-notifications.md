# ADR 006: Expo Push Notifications via Edge Function

## Status
Accepted

## Context
Need push notifications when a new delivery is assigned. Options: raw FCM, Expo Push API, OneSignal, or Supabase + Expo Push.

## Decision
Use **Supabase Edge Function** triggered by database webhook, sending via **Expo Push API**.

## Consequences

**Architecture:**
```
DB INSERT → Postgres trigger → Edge Function → Expo Push API → Device
```

**Why Expo Push API (not raw FCM)?**
- Works with Expo managed workflow — no `google-services.json` config
- Single API for both iOS (APNs) and Android (FCM)
- Token management via `expo-notifications` SDK
- Free for any volume

**Why Edge Function (not client-side)?**
- Server-side push is the standard pattern — client can't push to other clients
- Edge Function has access to `service_role_key` for querying all push tokens
- Runs in Supabase infrastructure — no separate server needed
- Triggered automatically by database webhook on INSERT

**Notification handling:**
| State | Behavior |
|-------|----------|
| Foreground | In-app banner via `setNotificationHandler` |
| Background | System notification tray |
| Killed | System notification tray |
| Tap | Refresh deliveries list via `addNotificationResponseReceivedListener` |

**Edge Function flow:**
1. Receives webhook payload with delivery data
2. Queries `push_tokens` table for the driver's active tokens
3. Constructs Expo push message with title, body, data
4. POSTs to `https://exp.host/--/api/v2/push/send`
5. Returns result with token count and Expo response

**Trade-offs:**
- Expo Push adds a hop (Expo → FCM → device) vs direct FCM
- Latency: ~1-2s additional vs raw FCM
- For production: consider direct FCM for lower latency and delivery receipts
