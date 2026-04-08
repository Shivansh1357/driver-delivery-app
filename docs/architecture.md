# Architecture

## System Overview

```
┌──────────────────────────────────────────────────────────┐
│                    React Native App                       │
│                   (Expo SDK 54 + TS)                      │
├──────────┬──────────────┬──────────────┬─────────────────┤
│   Auth   │  Deliveries  │    Route     │  Notifications  │
│  Flow    │  (Realtime)  │ Optimization │   (Push)        │
├──────────┴──────────────┴──────────────┴─────────────────┤
│                    Zustand Stores                         │
│            authStore · deliveryStore · locationStore      │
├──────────────────────────────────────────────────────────┤
│                   Supabase Client                         │
│          Auth · Postgres · Realtime · Edge Fn             │
└──────────┬────────────────────────┬──────────────────────┘
           │                        │
   ┌───────▼────────────┐  ┌───────▼──────────────────┐
   │     Supabase        │  │     OSRM (Free API)      │
   │  ┌──────────────┐  │  │                           │
   │  │ Auth (GoTrue) │  │  │  /table → distance matrix │
   │  ├──────────────┤  │  │  /route → polyline + ETAs  │
   │  │  Postgres     │  │  │                           │
   │  │  + RLS        │  │  └───────────────────────────┘
   │  ├──────────────┤  │
   │  │  Realtime     │  │
   │  │  (WebSocket)  │  │
   │  ├──────────────┤  │
   │  │ Edge Function │──────► Expo Push API
   │  │ (Deno)        │  │     (exp.host)
   │  └──────────────┘  │
   └────────────────────┘
```

## Data Flow

### Authentication Flow

```
User                    App                     Supabase
  │                      │                         │
  ├─ email/password ────►│                         │
  │                      ├── signInWithPassword ──►│
  │                      │◄── session + JWT ───────┤
  │                      │                         │
  │                      ├── fetch driver profile ►│
  │                      │◄── driver row ──────────┤
  │                      │                         │
  │  (if !phone_verified)│                         │
  ├─ phone number ──────►│                         │
  │                      ├── update driver ───────►│
  │                      │◄── phone_verified=true ─┤
  │                      │                         │
  │◄── navigate to ──────┤                         │
  │    Deliveries        │                         │
```

### Real-time Delivery Updates

```
Supabase DB          Realtime Channel         App Store         UI
    │                     │                      │               │
    ├── INSERT ──────────►│                      │               │
    │                     ├── postgres_changes ─►│               │
    │                     │                      ├── add item ──►│
    │                     │                      │               │ (instant)
    ├── UPDATE ──────────►│                      │               │
    │                     ├── postgres_changes ─►│               │
    │                     │                      ├── update ────►│
    │                     │                      │               │
```

### Push Notification Flow

```
Admin/System          Supabase DB         Edge Function        Device
    │                     │                    │                  │
    ├── INSERT delivery ─►│                    │                  │
    │                     ├── webhook ────────►│                  │
    │                     │                    ├── query tokens ─►│
    │                     │                    │◄── push_tokens ──┤
    │                     │                    │                  │
    │                     │                    ├── POST ─────────►│
    │                     │                    │  exp.host/push   │
    │                     │                    │                  ├── notification
    │                     │                    │                  │   shown
```

### Route Optimization Flow

```
1. Driver opens route screen
2. App requests foreground location permission
3. App gets driver's GPS coordinates
4. App filters active deliveries (pending/assigned/in_transit)
5. App sends coordinates to OSRM Table API → distance matrix
6. Nearest-neighbor TSP runs on the matrix (start = driver)
7. 2-opt improvement pass refines the route
8. App sends ordered coordinates to OSRM Route API → polyline
9. Map renders: driver dot, numbered markers, route polyline
10. When a stop is marked delivered → repeat from step 4
```

## Database ERD

```
auth.users                    public.drivers
┌─────────────────┐          ┌─────────────────────┐
│ id (PK, UUID)   │──1:1────►│ id (PK, FK → users) │
│ email           │          │ full_name            │
│ encrypted_pw    │          │ phone                │
│ raw_user_meta   │          │ phone_verified       │
│ email_confirmed │          │ avatar_url           │
│ created_at      │          │ is_active            │
└─────────────────┘          │ created_at           │
                             │ updated_at           │
                             └────────┬────────────┘
                                      │
                               1:many │
                                      ▼
                             ┌─────────────────────┐
                             │ public.deliveries    │
                             ├─────────────────────┤
                             │ id (PK, UUID)        │
                             │ order_id (UNIQUE)    │
                             │ driver_id (FK)       │
                             │ customer_name        │
                             │ customer_phone       │
                             │ address              │
                             │ latitude             │
                             │ longitude            │
                             │ status (ENUM)        │
                             │ notes                │
                             │ delivered_at         │
                             │ created_at           │
                             │ updated_at           │
                             └─────────────────────┘

                             ┌─────────────────────┐
                             │ public.push_tokens   │
                             ├─────────────────────┤
                             │ id (PK, UUID)        │
                             │ driver_id (FK)       │
                             │ expo_push_token      │
                             │ device_type          │
                             │ is_active            │
                             │ created_at           │
                             └─────────────────────┘

delivery_status ENUM:
  pending | assigned | in_transit | delivered | failed
```

## Navigation Flow

```
RootNavigator
├── No session? ──────────► AuthStack
│                              └── LoginScreen
│
├── Session but !phone_verified? ──► PhoneVerificationScreen
│
└── Authenticated ────────► MainStack
                               ├── DeliveriesScreen (home)
                               ├── OptimisedRouteScreen
                               └── ProfileScreen
```

## State Management

Three Zustand stores with clear separation:

| Store | Responsibility | Key State |
|-------|---------------|-----------|
| `authStore` | Authentication, driver profile | `user`, `session`, `driver`, `isLoading` |
| `deliveryStore` | Deliveries CRUD, filtering | `deliveries[]`, `filter`, optimistic updates |
| `locationStore` | GPS tracking | `latitude`, `longitude`, `heading`, `isTracking` |

### Why Zustand?
- No providers/wrappers needed (unlike Redux/Context)
- Built-in TypeScript support with type inference
- Subscriptions with selectors prevent unnecessary re-renders
- Tiny bundle size (~1KB)

## Route Optimization Algorithm

**Problem**: Given a driver's location and N delivery stops, find the shortest route visiting all stops (Travelling Salesman Problem).

**Solution**: Nearest Neighbor heuristic + 2-opt improvement using OSRM real-world distances.

```
Step 1: OSRM Table API
  Input:  [driver_location, stop_1, stop_2, ..., stop_N]
  Output: N×N distance matrix (real driving distances)

Step 2: Nearest Neighbor (O(N²))
  current = driver_location
  while unvisited stops remain:
    next = closest unvisited stop to current
    add next to route
    current = next

Step 3: 2-opt Improvement
  while improvement found:
    for each pair of edges (i,j):
      if swapping reduces total distance:
        reverse segment between i and j

Step 4: OSRM Route API
  Input:  ordered coordinates
  Output: polyline geometry + per-leg durations (ETAs)
```

**Why OSRM over Google Directions?**
- Free, no API key required
- Supports distance matrix (Table API) for TSP
- Returns real driving distances and durations
- Polyline geometry for map rendering

## Security

### Row Level Security (RLS)
Every table has RLS enabled. Policies scope all queries to `auth.uid()`:

- **drivers**: SELECT/UPDATE/INSERT own row only
- **deliveries**: SELECT/UPDATE own assigned deliveries only
- **push_tokens**: ALL operations on own tokens only

### Auth
- Passwords hashed with bcrypt via Supabase GoTrue
- JWT tokens auto-refreshed via Supabase client
- Sessions persisted in AsyncStorage (encrypted on device)

### Edge Function
- Service role key stored in Supabase vault (not in client)
- Function validates payload before processing
- CORS headers configured
