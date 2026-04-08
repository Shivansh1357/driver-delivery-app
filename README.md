# Driver Delivery App

A production-grade React Native delivery management app for drivers, built with Expo and Supabase.

## Phone OTP Verification

The app implements the full Supabase Auth Phone OTP flow:

```
1. User enters phone number
2. App calls supabase.auth.signInWithOtp({ phone })  →  Supabase sends SMS via Twilio
3. User enters 6-digit code
4. App calls supabase.auth.verifyOtp({ phone, token, type: 'sms' })  →  Supabase verifies
5. On success → driver.phone_verified = true → access granted
```

**Why demo mode?** Supabase Phone OTP requires a paid SMS provider (Twilio, Vonage, MessageBird) to actually send SMS messages. Since this is an assessment submission without paid API keys, the app uses a **demo OTP (`123456`)** when no SMS provider is configured.

**The code is production-ready.** To enable real SMS verification:

1. Create a [Twilio account](https://www.twilio.com/try-twilio) (free trial gives $15 credit)
2. In Supabase Dashboard → **Authentication → Providers → Phone**:
   - Enable Phone provider
   - Select Twilio
   - Enter Account SID, Auth Token, and Message Service SID
3. The app will automatically detect the configured provider and send real OTP codes — no code changes needed.

**Demo flow:** Enter any phone number → the app detects SMS provider is not configured → displays `123456` as the demo code → enter it → phone verified → access granted.

## Architecture

```
┌─────────────────────────────────────────────┐
│                 React Native                │
│              (Expo SDK 54)                  │
├──────────┬──────────┬──────────┬───────────┤
│   Auth   │Deliveries│  Route   │   Push    │
│  Screen  │  Screen  │  Screen  │  Notifs   │
├──────────┴──────────┴──────────┴───────────┤
│              Zustand Stores                 │
│        (auth, delivery, location)           │
├─────────────────────────────────────────────┤
│             Supabase Client                 │
│     (Auth + Realtime + Postgres)            │
└───────────┬────────────────┬────────────────┘
            │                │
    ┌───────▼────────┐ ┌────▼──────────────┐
    │   Supabase     │ │   OSRM (Free)     │
    │  - Auth        │ │   - Distance      │
    │  - Postgres    │ │     Matrix         │
    │  - Realtime    │ │   - Route          │
    │  - Edge Fn     │ │     Polyline       │
    └────────────────┘ └───────────────────┘
```

## Features

- **Authentication** — Email/password signup with phone OTP verification
- **Real-time Deliveries** — Live subscription via Supabase Realtime (INSERT/UPDATE/DELETE)
- **Route Optimization** — TSP solver (nearest neighbor + 2-opt) using OSRM distance matrix
- **Interactive Map** — Driver location, numbered delivery markers, route polyline
- **Push Notifications** — Expo Push via Supabase Edge Function on new delivery insert
- **Optimistic Updates** — UI updates instantly, rolls back on server error
- **Haptic Feedback** — Tactile confirmation on delivery completion
- **Skeleton Loaders** — Shimmer loading states

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Expo SDK 54 (managed workflow) |
| Language | TypeScript (strict mode) |
| Backend | Supabase (Auth, Postgres, Realtime, Edge Functions) |
| Navigation | React Navigation v6 (Native Stack) |
| State | Zustand |
| Maps | react-native-maps |
| Routing | OSRM (free, no API key) |
| Notifications | Expo Push Notifications |

## Setup

### Prerequisites
- Node.js 18+
- Expo CLI (`npm i -g expo-cli`)
- EAS CLI (`npm i -g eas-cli`)
- Android device or emulator

### Installation

```bash
git clone <repo-url>
cd driver-delivery-app
npm install
```

### Environment

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
cp .env.example .env
```

### Running

```bash
npx expo start
# Press 'a' for Android
```

### Seeding Demo Data

1. Sign up and complete phone verification (or skip for demo)
2. Go to Profile screen
3. Tap "Seed Demo Deliveries" — adds 8 Vancouver deliveries

### Testing Push Notifications

Insert a delivery row via Supabase Dashboard SQL Editor:

```sql
INSERT INTO deliveries (order_id, driver_id, customer_name, address, latitude, longitude, status)
VALUES ('ORD-TEST', '<your-driver-id>', 'Test Customer', '100 Test St', 49.28, -123.12, 'assigned');
```

## Project Structure

```
src/
├── app/              # Entry, providers, navigation
├── features/
│   ├── auth/         # Login, phone verification, profile
│   ├── deliveries/   # Delivery list, cards, realtime
│   ├── route/        # Map, route optimization, stops
│   └── notifications/# Push token, handlers
├── stores/           # Zustand (auth, delivery, location)
├── lib/              # Supabase client, constants, types
└── components/       # Shared UI (Button, Input, Card)
```

## Key Decisions (ADRs)

1. **Expo managed workflow** — Faster iteration, EAS builds, no native config
2. **Supabase** — Assessment requirement + Realtime + Edge Functions + RLS
3. **Zustand** — Minimal boilerplate, good TS support, no providers needed
4. **OSRM** — Free, no API key, accurate distance matrix for TSP
5. **Feature folders** — Scales better than type-based organization
6. **Expo Push** — Works with managed workflow, no FCM config needed

## Build APK

```bash
npx eas build -p android --profile preview
```

## Database Schema

- `drivers` — extends auth.users, phone verification status
- `deliveries` — orders with coordinates, status enum, driver assignment
- `push_tokens` — Expo push tokens per device

All tables have RLS policies scoped to `auth.uid()`.
