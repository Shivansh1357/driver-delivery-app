# ADR 005: Feature-Based Folder Structure

## Status
Accepted

## Context
Need to organize ~40 source files. Options: type-based (screens/, components/, hooks/) or feature-based (features/auth/, features/deliveries/).

## Decision
Use **feature-based folder structure** with shared `lib/` and `components/`.

## Consequences

```
src/
├── app/                    # App entry, navigation
├── features/
│   ├── auth/               # Login, phone verification, profile
│   │   ├── screens/
│   │   ├── hooks/
│   │   └── components/
│   ├── deliveries/         # Delivery list, cards, realtime
│   │   ├── screens/
│   │   ├── hooks/
│   │   └── components/
│   ├── route/              # Map, optimization, stops
│   │   ├── screens/
│   │   ├── hooks/
│   │   ├── components/
│   │   └── services/
│   └── notifications/      # Push tokens, handlers
│       ├── hooks/
│       └── services/
├── stores/                 # Zustand stores (shared state)
├── lib/                    # Supabase client, constants, types
└── components/ui/          # Shared UI primitives
```

**Pros:**
- Each feature is self-contained — can understand auth without reading deliveries
- Adding a new feature = add a new folder, not scatter across 5 directories
- Deleting a feature = delete one folder
- Scales to 10+ features without directory sprawl
- Clear ownership — "who owns the route optimization?" → `features/route/`

**Why not type-based?**
```
# Type-based (rejected)
src/
├── screens/          # 6 screens from 4 features mixed together
├── components/       # 15 components from all features mixed
├── hooks/            # 8 hooks from all features mixed
└── services/         # Hard to tell which feature each serves
```
- At 40+ files, type-based becomes a flat list nightmare
- No locality — changing "deliveries" requires editing 4+ directories
- Shared components collide with feature-specific ones
