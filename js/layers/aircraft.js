// js/layers/aircraft.js
import { fetchOpenSky } from '../utils/api-client.js';

import { fleetLayers } from './fleet.js';

// Bounding box: upper North Island / Hauraki Gulf (catches NZAA approach traffic)
const BBOX = 'lamin=-37.1&lomin=174.5&lamax=-36.6&lomax=175.1';

// OpenSky states array indices
// [icao24, callsign, origin_country, time_position, last_contact,
//  longitude(5), latitude(6), baro_altitude(7), on_ground(8),
//  velocity(9), true_track(10), vertical_rate(11), ...]

export async function fetchAircraftData() {
  const data = await fetchOpenSky(`/states/all?${BBOX}`);
  const aircraft = [];

  for (const s of (data.states ?? [])) {
    if (s[5] == null || s[6] == null) continue;

    aircraft.push({
      icao24:   s[0],
      callsign: (s[1] ?? '').trim(),
      position: [s[5], s[6]],
      altitude: s[7] ?? null,
      onGround: s[8],
      velocity: s[9] ?? null,
      heading:  s[10] ?? 0,
      vertRate: s[11] ?? null,
      timestamp: s[3] ? s[3] * 1000 : null,
      lastContact: s[4] ? s[4] * 1000 : null,
    });
  }
  return aircraft;
}

function getColor(a) {
  if (a.onGround)        return [80, 220, 80, 220];   // green — ground
  if (a.altitude > 8000) return [255, 160, 40, 230];  // orange — cruising
  if (a.altitude > 3000) return [255, 140, 20, 240];  // deeper orange — mid
  return [255, 120, 0, 255];                           // bright orange — approach
}


export function buildAircraftTrailLayer(trails, visible) {
  const segments = [];
  for (const history of trails.values()) {
    if (history.length < 2) continue;
    const last = history[history.length - 1];
    const [r, g, b] = getColor(last).slice(0, 3);
    const n = history.length - 1;
    for (let i = 0; i < n; i++) {
      const age = Date.now() - history[i].ts;
      if (age > 120_000) continue;
      const alpha = Math.round((1 - age / 120_000) * 150);
      segments.push({ path: [history[i].position, history[i + 1].position], color: [r, g, b, alpha] });
    }
  }
  return new deck.PathLayer({
    id: 'aircraft-trail-layer',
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

export function buildAircraftLayers(aircraft, visible, zoom) {
  return fleetLayers({ aircraft }, visible, zoom);
}
