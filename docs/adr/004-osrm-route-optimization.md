# ADR 004: OSRM for Route Optimization

## Status
Accepted

## Context
The assessment requires route optimization factoring real-world parameters (distance, traffic, travel time). Options: Google Directions API, Mapbox Optimization, OSRM, custom algorithm with Haversine.

## Decision
Use **OSRM (Open Source Routing Machine)** public API + nearest-neighbor TSP with 2-opt improvement.

## Consequences

**Pros:**
- **Free** — No API key, no billing, no rate limits for reasonable usage
- **Distance matrix** — Table API returns N×N real driving distances in one call
- **Real-world routing** — Uses OpenStreetMap road network data, not straight lines
- **Polyline geometry** — Route API returns exact road-following coordinates for map rendering
- **Per-leg durations** — Enables per-stop ETA calculations

**Algorithm choice:**
- **Nearest Neighbor** (O(N²)) — Fast greedy heuristic, produces good-enough routes
- **2-opt Improvement** — Iteratively swaps edges to reduce total distance
- Combined: produces near-optimal routes for <20 stops in <100ms

**Why not Google Directions API?**
- Requires billing account and API key
- $5/1000 distance matrix requests, $10/1000 direction requests
- Rate limited to 100 elements per second
- Assessment says "no paid APIs"

**Why not Haversine distance?**
- Straight-line distance ignores roads, rivers, one-way streets
- A driver can't fly between stops — real road distances matter
- OSRM uses actual road network data

**Trade-offs:**
- OSRM public server has no SLA (could be slow/down)
- No real-time traffic data (OSRM uses historical speed profiles)
- For production: self-host OSRM or upgrade to paid Mapbox/Google

**Re-optimization:**
When a delivery is marked complete, the optimizer re-runs with:
1. Updated driver location
2. Remaining (non-delivered) stops
3. Fresh distance matrix from OSRM
