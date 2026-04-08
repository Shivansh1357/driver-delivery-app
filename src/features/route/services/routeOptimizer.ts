import type { Delivery } from '../../../lib/types/database';

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface OptimizedRoute {
  orderedDeliveries: Delivery[];
  totalDistance: number; // meters
  totalDuration: number; // seconds
  etas: number[]; // cumulative seconds for each stop
  polylineCoordinates: Coordinate[];
}

// Decode OSRM polyline (polyline6 format)
function decodePolyline(encoded: string): Coordinate[] {
  const coordinates: Coordinate[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    coordinates.push({
      latitude: lat / 1e5,
      longitude: lng / 1e5,
    });
  }

  return coordinates;
}

// Fetch distance matrix from OSRM
async function fetchDistanceMatrix(
  coordinates: Coordinate[]
): Promise<{ distances: number[][]; durations: number[][] }> {
  const coordString = coordinates
    .map((c) => `${c.longitude},${c.latitude}`)
    .join(';');

  const response = await fetch(
    `https://router.project-osrm.org/table/v1/driving/${coordString}?annotations=distance,duration`
  );

  if (!response.ok) {
    throw new Error('Failed to fetch distance matrix from OSRM');
  }

  const data = await response.json();

  if (data.code !== 'Ok') {
    throw new Error(`OSRM error: ${data.code}`);
  }

  return {
    distances: data.distances,
    durations: data.durations,
  };
}

// Nearest neighbor heuristic for TSP
function nearestNeighborTSP(
  distanceMatrix: number[][],
  startIndex: number
): number[] {
  const n = distanceMatrix.length;
  const visited = new Set<number>([startIndex]);
  const order = [startIndex];
  let current = startIndex;

  while (visited.size < n) {
    let nearestIdx = -1;
    let nearestDist = Infinity;

    for (let i = 0; i < n; i++) {
      if (!visited.has(i) && distanceMatrix[current][i] < nearestDist) {
        nearestDist = distanceMatrix[current][i];
        nearestIdx = i;
      }
    }

    if (nearestIdx === -1) break;
    visited.add(nearestIdx);
    order.push(nearestIdx);
    current = nearestIdx;
  }

  return order;
}

// 2-opt improvement
function twoOptImprove(
  order: number[],
  distanceMatrix: number[][]
): number[] {
  const route = [...order];
  let improved = true;

  while (improved) {
    improved = false;
    // Start from index 1 to keep the driver's position fixed
    for (let i = 1; i < route.length - 1; i++) {
      for (let j = i + 1; j < route.length; j++) {
        const currentDist =
          distanceMatrix[route[i - 1]][route[i]] +
          distanceMatrix[route[j]][route[j === route.length - 1 ? 0 : j + 1] || 0];

        const newDist =
          distanceMatrix[route[i - 1]][route[j]] +
          distanceMatrix[route[i]][route[j === route.length - 1 ? 0 : j + 1] || 0];

        if (newDist < currentDist) {
          // Reverse the segment between i and j
          const segment = route.slice(i, j + 1).reverse();
          route.splice(i, segment.length, ...segment);
          improved = true;
        }
      }
    }
  }

  return route;
}

// Fetch route polyline from OSRM
async function fetchRoutePolyline(
  coordinates: Coordinate[]
): Promise<{ distance: number; duration: number; geometry: Coordinate[]; legDurations: number[] }> {
  const coordString = coordinates
    .map((c) => `${c.longitude},${c.latitude}`)
    .join(';');

  const response = await fetch(
    `https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=polyline&steps=false`
  );

  if (!response.ok) {
    throw new Error('Failed to fetch route from OSRM');
  }

  const data = await response.json();

  if (data.code !== 'Ok' || !data.routes.length) {
    throw new Error(`OSRM route error: ${data.code}`);
  }

  const route = data.routes[0];
  const legDurations = route.legs.map((leg: { duration: number }) => leg.duration);

  return {
    distance: route.distance,
    duration: route.duration,
    geometry: decodePolyline(route.geometry),
    legDurations,
  };
}

export async function optimizeRoute(
  driverLocation: Coordinate,
  deliveries: Delivery[]
): Promise<OptimizedRoute> {
  if (deliveries.length === 0) {
    return {
      orderedDeliveries: [],
      totalDistance: 0,
      totalDuration: 0,
      etas: [],
      polylineCoordinates: [],
    };
  }

  if (deliveries.length === 1) {
    // Single delivery — just fetch direct route
    const routeData = await fetchRoutePolyline([
      driverLocation,
      { latitude: deliveries[0].latitude, longitude: deliveries[0].longitude },
    ]);

    return {
      orderedDeliveries: deliveries,
      totalDistance: routeData.distance,
      totalDuration: routeData.duration,
      etas: [routeData.duration],
      polylineCoordinates: routeData.geometry,
    };
  }

  // Build coordinates array: [driver, ...deliveries]
  const allCoordinates: Coordinate[] = [
    driverLocation,
    ...deliveries.map((d) => ({ latitude: d.latitude, longitude: d.longitude })),
  ];

  // 1. Get distance matrix
  const { distances } = await fetchDistanceMatrix(allCoordinates);

  // 2. Nearest neighbor TSP (start from index 0 = driver)
  let order = nearestNeighborTSP(distances, 0);

  // 3. 2-opt improvement
  order = twoOptImprove(order, distances);

  // 4. Map back to deliveries (skip index 0 which is the driver)
  const orderedDeliveries = order
    .filter((idx) => idx !== 0)
    .map((idx) => deliveries[idx - 1]);

  // 5. Get the actual route polyline
  const orderedCoordinates = [
    driverLocation,
    ...orderedDeliveries.map((d) => ({ latitude: d.latitude, longitude: d.longitude })),
  ];

  const routeData = await fetchRoutePolyline(orderedCoordinates);

  // 6. Calculate cumulative ETAs
  const etas: number[] = [];
  let cumulativeDuration = 0;
  for (const legDuration of routeData.legDurations) {
    cumulativeDuration += legDuration;
    etas.push(cumulativeDuration);
  }

  return {
    orderedDeliveries,
    totalDistance: routeData.distance,
    totalDuration: routeData.duration,
    etas,
    polylineCoordinates: routeData.geometry,
  };
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  return `${hours}h ${remainingMins}m`;
}
