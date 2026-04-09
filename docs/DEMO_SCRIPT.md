# Demo Video Script

**Target length**: 4-5 minutes
**Tool**: QuickTime (File > New Screen Recording) or Loom
**Tip**: Record your phone screen via USB (QuickTime > File > New Movie Recording > select iPhone/Android). Or record the simulator directly.

---

## Scene 1: Sign Up (30 seconds)

**Show**: Login screen

> "This is the Driver Delivery App. Let me create a new driver account."

1. Tap **Sign Up** tab
2. Enter: Name = `Demo Driver`, Email = `demo@example.com`, Password = `Demo1234`
3. Tap **Create Account**

> "The app auto-seeds 8 demo deliveries for new accounts so there's data to work with."

---

## Scene 2: Phone OTP Verification (30 seconds)

**Show**: Phone verification screen

> "After sign-up, the driver must verify their phone number before accessing the app. This uses Supabase Auth Phone OTP."

1. Enter phone: `+1234567890`
2. Tap **Send Verification Code**
3. Alert shows: "Demo Mode — Use OTP code: 123456"

> "In production, this sends a real SMS via Twilio. For this demo, the code is 123456."

4. Enter `123456` → Tap **Verify**
5. Navigates to Deliveries screen

---

## Scene 3: Deliveries Screen (45 seconds)

**Show**: Deliveries list with data

> "The deliveries screen shows all orders assigned to this driver, fetched in real-time from Supabase Postgres."

1. Point out: Greeting, stats cards (Pending/Delivered/Total), progress bar
2. Tap through filter tabs: **Assigned**, **In Transit**, **Delivered**, **All**

> "Each card shows the order ID, customer name, phone, address, and current status. The phone number and address are tappable."

3. Tap a phone number → dialer opens → go back
4. Tap an address → Maps opens → go back

---

## Scene 4: Mark Delivered (30 seconds)

**Show**: Deliveries screen

> "Let me mark a delivery as completed."

1. Tap **Mark Delivered** on any card
2. Confirmation dialog appears: "Mark ORD-XXX as delivered?"
3. Tap **Confirm**

> "Notice the stats update instantly — this is an optimistic update that syncs with Supabase in the background."

---

## Scene 5: Optimised Route (60 seconds)

**Show**: Route screen

> "Now let's optimise the delivery route."

1. Tap **Optimise Route** FAB
2. Grant location permission
3. Map loads with route polyline

> "The route is optimised using OSRM — an open-source routing engine that uses real driving distances from OpenStreetMap. It runs a nearest-neighbor TSP algorithm with 2-opt improvement to find the most efficient order."

4. Point out: numbered markers, blue polyline, stats bar (distance, time, delivered count)
5. Scroll through stops list — show clock-time ETAs ("Arriving ~2:45 PM")
6. Tap **Navigate** on a stop → Maps opens
7. Tap **Mark Delivered** on a stop → confirm → route re-optimises

> "When a stop is marked as delivered, the route automatically re-optimises for the remaining stops."

---

## Scene 6: Real-time Demo (30 seconds)

**Show**: Split screen — app + Supabase SQL Editor

> "Let me show the real-time subscription. I'll insert a new delivery from the Supabase dashboard."

1. In SQL Editor, run:
```sql
INSERT INTO deliveries (order_id, driver_id, customer_name, address, latitude, longitude)
VALUES ('ORD-LIVE', 'YOUR_DRIVER_ID', 'Live Customer', '500 Georgia St, Vancouver', 49.28, -123.12);
```

2. Switch to app → new delivery appears instantly

> "The delivery appeared instantly — no refresh needed. This uses Supabase Realtime with a Postgres subscription filtered by driver ID."

---

## Scene 7: Push Notifications (20 seconds)

**Show**: Supabase Dashboard → Edge Functions

> "Push notifications are handled by a Supabase Edge Function written in Deno."

1. Show Edge Function logs → point to 200 OK responses

> "When a new delivery is inserted, a Postgres trigger calls this Edge Function via pg_net. The function queries the driver's push tokens and sends a notification via Expo Push API. On a production build with a physical device, the driver would receive an actual push notification."

---

## Scene 8: Profile + Sign Out (20 seconds)

**Show**: Profile screen

> "The profile screen shows the completion rate, today's stats, and lets the driver edit their name."

1. Show completion rate ring
2. Scroll to Seed Demo Deliveries → tap it → "8 more deliveries added"
3. Tap **Sign Out** → confirm → back to login

---

## Scene 9: Code Walkthrough (30 seconds, optional)

**Show**: VS Code / Cursor with project open

> "Quick look at the architecture — feature-based folder structure with clean separation."

1. Show `src/` folder: `features/auth`, `features/deliveries`, `features/route`, `features/notifications`
2. Open `routeOptimizer.ts` briefly — "This is the TSP solver using OSRM"
3. Open `supabase/functions/notify-new-delivery/index.ts` — "Edge Function for push"

> "Full documentation is in the docs folder — architecture diagrams, ADRs, and migration SQL."

---

## Key Talking Points to Mention

If you narrate, drop these naturally:

- "TypeScript strict mode throughout"
- "Row Level Security — each driver only sees their own deliveries"
- "Zustand for state management — lightweight, no boilerplate"
- "Optimistic updates with rollback on error"
- "OSRM for route optimization — free, no API key needed"
- "Feature-based folder structure"

---

## If Recording Muted

If you prefer no narration, use Loom's text annotation feature to add captions at key moments:

1. "Creating new account → auto-seeded with demo data"
2. "Phone OTP verification (demo code: 123456)"
3. "Real-time delivery list from Supabase"
4. "Marking delivery → optimistic update"
5. "Route optimised via OSRM TSP algorithm"
6. "Route re-optimises when stop completed"
7. "SQL INSERT → instant real-time update"
8. "Edge Function logs → push notification triggered"

A narrated version is always more impressive for a senior developer position.
