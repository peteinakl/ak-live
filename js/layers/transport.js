// js/layers/transport.js
import { fetchAT } from '../utils/api-client.js';
import { classifyRoute } from '../utils/transport-quality.js';

import { fleetLayers } from './fleet.js';
const ROUTE_COLOR = {
  unknown: [177, 195, 208, 180],
  bus: [74, 178, 255, 240],
  train: [255, 140, 30, 220],
  ferry: [30, 200, 180, 220],
};

export async function fetchTransportData() {
  const data = await fetchAT('/vehiclelocations');

  const entities = data?.response?.entity ?? data?.entity ?? [];
  if (entities.length === 0) {
    console.warn('[transport] No entities in response. Raw:', data);
  }

  const vehicles = [];
  for (const entity of entities) {
    const v = entity.vehicle;
    const lat = Number(v?.position?.latitude);
    const lon = Number(v?.position?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)
      || lat < -37.3 || lat > -36.3 || lon < 174.2 || lon > 175.6) continue;

    const rawRouteId = v.trip?.route_id ?? v.trip?.routeId ?? '';
    const label      = v.vehicle?.label ?? '';

    vehicles.push({
      id:        entity.id,
      position:  [lon, lat],
      bearing:   Number(v.position.bearing) || 0,
      reportedSpeed: v.position.speed ?? null, // Kept for diagnostics; never shown as verified speed.
      routeId:   rawRouteId,
      routeLabel: String(rawRouteId).replace(/-\d+$/, ''),
      mode: classifyRoute(rawRouteId),
      vehicleLabel: label,                    // e.g. "Korora" for ferries
      vehicleId: v.vehicle?.id ?? entity.id,
      startTime: v.trip?.start_time ?? null,
      directionId: v.trip?.direction_id ?? null,
      timestamp: v.timestamp,
    });
  }
  return vehicles;
}

const TRAIL_FADE_MS = 120_000; // 2 min — segments older than this are invisible

export function buildTransportTrailLayer(trails, visible) {
  const now = Date.now();
  const segments = [];
  for (const history of trails.values()) {
    if (history.length < 2) continue;
    const routeId = history[history.length - 1].routeId ?? '';
    const [r, g, b] = ROUTE_COLOR[classifyRoute(routeId)];
    for (let i = 0; i < history.length - 1; i++) {
      const ageMs = now - (history[i].ts ?? now);
      if (ageMs >= TRAIL_FADE_MS) continue;            // fully expired, skip
      const t = 1 - ageMs / TRAIL_FADE_MS;             // 1 = fresh, 0 = 2 min old
      const alpha = Math.round(t * 200);
      segments.push({ path: [history[i].position, history[i + 1].position], color: [r, g, b, alpha] });
    }
  }
  return new deck.PathLayer({
    id: 'transport-trail-layer',
    data: segments,
    visible,
    pickable: false,
    widthMinPixels: 1,
    widthMaxPixels: 2,
    getPath: d => d.path,
    getColor: d => d.color,
    getWidth: 1,
  });
}

export function buildTransportLayers(vehicles, visible, zoom) {
  const groups = { bus: [], train: [], ferry: [], unknown: [] };
  for (const vehicle of vehicles) groups[vehicle.mode].push(vehicle);
  return fleetLayers(groups, visible, zoom);
}
