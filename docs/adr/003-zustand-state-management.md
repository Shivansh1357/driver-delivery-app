# ADR 003: Zustand for State Management

## Status
Accepted

## Context
Need client-side state management for auth, deliveries, and location. Options: Redux, Context API, Zustand, Jotai, MobX.

## Decision
Use **Zustand** for all client state.

## Consequences

**Pros:**
- ~1KB bundle — smallest of all options
- No providers or wrappers needed (unlike Redux/Context)
- Built-in TypeScript inference — stores are fully typed without boilerplate
- Selector subscriptions — components only re-render when their slice changes
- Simple API: `create<State>((set, get) => ({ ... }))`
- Supports middleware (persist, devtools) if needed later

**Why not Redux?**
- Overkill for 3 stores with simple actions
- Requires Provider wrapper, action creators, reducers, dispatch pattern
- ~7KB + react-redux + @reduxjs/toolkit

**Why not Context API?**
- Re-renders all consumers on any state change (no selector support)
- Requires nested providers for multiple stores
- Performance degrades with frequent updates (delivery realtime)

**Store design:**
```
authStore      — user, session, driver profile, auth actions
deliveryStore  — deliveries[], filter, CRUD with optimistic updates
locationStore  — GPS coords, tracking state, permissions
```

Each store is independent — no cross-store dependencies at the store level. Components compose from multiple stores via hooks.
