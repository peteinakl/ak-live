# Auckland Live — full local API edition

Real-time geospatial dashboard for Auckland — public transport, aircraft, and weather rendered over a vector basemap using MapLibre GL JS and deck.gl.

## Presentation setup

Use Node 24. On macOS the launchers use Homebrew's node@24 when available. Keep the terminal window open.

| Edition | Launcher | Browser |
| --- | --- | --- |
| Full local app with OpenSky | `Auckland Live.command` or `node proxy.js` | http://127.0.0.1:3001/ |
| Cloudflare preview | `Cloudflare Preview.command` or `npm run dev:worker` | http://127.0.0.1:8787/ |

Both use `config.local.js`. For the preview, install dependencies with `npm ci` and set the Worker secrets in `.dev.vars`. Keep these files private.

The map opens over Waitematā Harbour. Traffic appears as tiles arrive. Turning it off keeps it off across scenes and basemaps until reload. After two updates, use **Follow → Ferry**. The buttons prefer moving vehicles and disable when there are no fresh observations. Escape releases tracking. The play button cycles through the available scenes. The site pauses after five minutes without input.

Models use typical dimensions in metres with a minimum size for visibility at wider views. They are illustrative and do not identify exact vehicle models. The local server serves only the frontend, browser tile keys and proxy routes.

## Config

Copy the example config and fill in your keys:

```bash
cp config.local.example.js config.local.js
```

```js
// config.local.js
export const CONFIG = {
  MAPTILER_KEY: '...',           // maptiler.com — free tier
  AT_API_KEY: '...',             // dev-portal.at.govt.nz — free
  OPENSKY_CLIENT_ID: '...',      // opensky-network.org — free account
  OPENSKY_CLIENT_SECRET: '...',
  LINZ_API_KEY: '...',           // basemaps.linz.govt.nz — free
  TOMTOM_API_KEY: '...',         // developer.tomtom.com — free tier
};
```

`config.local.js` is gitignored. Never commit it.

## API keys

| API | Where to get it | Cost |
|-----|----------------|------|
| MapTiler | [cloud.maptiler.com](https://cloud.maptiler.com) | Free (100k req/month) |
| Auckland Transport | [dev-portal.at.govt.nz](https://dev-portal.at.govt.nz) | Free |
| OpenSky Network | [opensky-network.org](https://opensky-network.org) | Free (4k credits/day authenticated) |
| LINZ Basemaps | [basemaps.linz.govt.nz](https://basemaps.linz.govt.nz) | Free |
| TomTom | [developer.tomtom.com](https://developer.tomtom.com) | Free (50k tile req/day) |
| Open-Meteo | — | No key needed |

## Architecture

```
Browser (MapLibre + deck.gl)
  ↓
proxy.js :3001              ← local dev only
  ├── /at/*      → api.at.govt.nz          (injects AT key)
  └── /opensky/* → opensky-network.org     (OAuth2 client credentials)

Open-Meteo  → direct from browser (no auth)
LINZ        → direct from browser (key in tile URL, domain-safe)
TomTom      → direct from browser locally; via the Worker in production
```

The proxy is only needed locally. In production a Cloudflare Worker replaces it (see Deploying).

## Deploying (shared demo)

One Cloudflare Worker serves the static site and proxies the keyed APIs. It is built for a shared demo on free-tier quotas: upstream usage stays fixed however many people open the link.

- **AT** goes through one global Durable Object. It refreshes at most every 20s, shares each upstream call across all viewers, and enforces a daily budget (`AT_DAILY_BUDGET` in `wrangler.jsonc`).
- **Flights are hidden on the shared demo.** OpenSky, adsb.lol and adsb.fi all refuse requests from Cloudflare's network (timeout, 429 and 403 respectively), so the build sets `FLIGHTS: false`. Local dev keeps OpenSky flights through `proxy.js`.
- **TomTom traffic tiles** are proxied (the key stays server-side), limited to z10–15 over greater Auckland, and capped by `TILE_DAILY_BUDGET`. The Worker reuses successful traffic tiles at the same edge for three minutes before spending another budget slot.
- **The browser** only receives the MapTiler and LINZ keys. Restrict the MapTiler key's allowed origins to the demo URL in the MapTiler dashboard.
- **Idle pause:** after 5 minutes without interaction, polling stops until the viewer taps to resume.

```bash
npx wrangler login
npx wrangler secret put AT_API_KEY
npx wrangler secret put TOMTOM_API_KEY
npm run deploy                                # builds dist/ then wrangler deploy
```

`scripts/build.mjs` copies only `index.html`, `css/` and `js/` into `dist/`, writes a public-keys-only `config.local.js`, and aborts if any server-only secret appears in the bundle. To test the Worker locally, put the two secrets in `.dev.vars` and run `npm run dev:worker`. Open it at `http://[::1]:8787`: localhost on port 8787 also works.

## Stack

- **[MapLibre GL JS v4](https://maplibre.org/)** — vector basemap (MapTiler streets-v2) or LINZ aerial imagery
- **[deck.gl v9](https://deck.gl/)** — WebGL overlay for transport/aircraft layers
- **[TomTom Traffic API](https://developer.tomtom.com/traffic-api/documentation/traffic-flow/raster-flow-tiles)** — real-time flow tiles (MapLibre raster layer)
- **[RainViewer](https://www.rainviewer.com/api.html)** — rain radar tile (free, no key)
- **[Open-Meteo](https://open-meteo.com/)** — weather conditions (free, no key)
- Vanilla JS ES modules, no build step

## Data layers

| Layer | Source | Refresh | Routing |
|-------|--------|---------|---------|
| Public transport | Auckland Transport GTFS-RT | 10s | Via proxy |
| Aircraft | OpenSky Network ADS-B | 10s | Via proxy |
| Traffic flow | TomTom raster tiles | Live (tile cache) | Direct |
| Rain radar | RainViewer | 10 min | Direct |
| Weather HUD | Open-Meteo | 5 min | Direct |
| Aerial imagery | LINZ Basemaps | Static | Direct |

## What's built

- 3D transport models (blue buses, orange trains, teal ferries) and grey dots for unmatched observations with 2-min fading trails
- Local aircraft models aligned to heading with altitude-coloured trails
- **Vehicle follow mode** — select a vehicle to zoom in and track its motion
  - Tracker HUD shows estimated speed, observation age, data quality and technical details
  - On-map callout: selection ring and label above the vehicle
  - Click empty map or ✕ to release; auto-releases if vehicle drops off the feed
  - AT data quality note (ⓘ, transport only) — explains GPS speed estimates and uncertain vehicle modes
- 24h hourly forecast strip (temperature, conditions, rain probability)
- Rain radar overlay (RainViewer, refreshes every 10 min, linear-filtered for smooth rendering)
- Weather HUD: temperature, conditions, wind, humidity
- Layer toggles (transport, flights, weather, traffic)
- Streets / Aerial basemap toggle (LINZ high-resolution orthophoto)
- Real-time traffic flow overlay (TomTom, green=free flow → red=stopped)
- iOS 26-style liquid glass UI (backdrop-filter, specular highlights, refraction gradients)
- Map constrained to NZ North Island — pan and zoom bounds enforced

## Known data quality issues

- **AT speed data**: Reported speed can spike to implausible values. Displayed speeds now use filtered GPS interval estimates instead; see the estimation rules below.
- **AT vehicle mode**: Exact route IDs use the [AT timetable](https://gtfs.at.govt.nz/gtfs.zip) from 17 December 2026. Legacy rail and ferry codes have a limited fallback. Missing routes can remain unidentified. Regenerate with `python3 scripts/routes.py /path/to/gtfs.zip` when the timetable changes.

## What's not built yet

- Authoritative route names, destinations and stop predictions

## October 2026 visual and data-quality update

The dashboard now uses a navy night map, readable glass panels, heading-oriented
symbols, and smooth motion between received observations. Harbour, City centre,
Airport and Region scenes set a composed camera and relevant layers; the optional
tour stops when the user interacts with the map. Narrow screens collapse controls
and the briefing into drawers. Reduced-motion settings disable interpolation and
camera animation.

The **Auckland now** briefing reports recent transit vehicles in the viewport,
GPS-estimated movement, airborne/descending aircraft within the feed's coverage,
and the peak city-centre rain probability over the next six hourly forecast slots.
It does not infer delays, congestion trends, or departures from position data.
Feed fetch ages, radar-frame age and individual observation ages are shown;
stale feeds are identified and old objects become faint.

### Transport speed estimation

Raw GTFS speed readings are retained internally for diagnostics and are not used
for the displayed speed. `js/utils/transport-quality.js` estimates interval-average
speed from great-circle displacement and **vehicle observation timestamps**.

- The first recent position has no speed estimate. Repeated/out-of-order timestamps
  cannot create a new estimate or change the accepted position.
- Displacement within 12 metres is treated as GPS jitter. A recent stop takes
  effect immediately; moving estimates use the median of up to three intervals.
- Estimates require observation intervals of 5–120 seconds and observations no
  more than 120 seconds old (with 10 seconds of clock-skew tolerance).
- Plausibility limits are 140 km/h for unknown transit mode, 162 km/h for inferred
  rail and 90 km/h for inferred ferries. Changes greater than 3.5 m/s² are rejected.
  These are configurable heuristics in the source, not verified physical limits.
- A rejected fix holds the last accepted position and makes speed unavailable;
  the next valid fix can recover against that anchor. Gaps longer than two minutes
  re-anchor the vehicle and require another position before showing speed.

Displayed speeds are labelled **estimated** (`~`), are not instantaneous speeds,
and can understate travel around curves because the estimate uses straight-line
GPS displacement. The 12-metre deadband can understate very slow movement.
Displayed positions interpolate between received points and can lag the latest
observation by up to ten seconds locally or twenty seconds on the shared demo. They are not predicted positions or road-snapped
routes. Unknown vehicle modes are labelled **Transit**, avoiding false bus labels.

The local API proxy binds to `127.0.0.1` and permits only HTTP loopback browser
origins. Start the proxy and frontend together with `node proxy.js`. The UI pauses polling in hidden tabs, resumes on return, prevents overlapping
requests per feed and times out feed requests after 15 seconds.

Run the speed-filter and motion regression checks with:

```bash
node --test tests/*.test.js
```
