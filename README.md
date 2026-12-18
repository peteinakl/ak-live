# Auckland Live — Cloudflare demo

Explore Auckland's buses, trains, ferries, traffic and weather on a live 3D map. Share the [live Cloudflare demo](https://ak-live.peter-mangin.workers.dev/) with anyone. On this branch, `npm start` launches the [Worker preview](http://127.0.0.1:8787/).

![Public harbour view with ferries crossing Waitematā Harbour and traffic on the Harbour Bridge](waitemata-harbour-3d.png)

## Which version should I run?

Both branches contain the same map, local server and Cloudflare Worker. The branch determines what `npm start` launches. You can run either edition from either checkout with the explicit commands below.

| | [Cloudflare demo](https://github.com/peteinakl/ak-live/tree/codex/cloudflare-demo) | [Full local API](https://github.com/peteinakl/ak-live/tree/codex/local-full-api) |
| --- | --- | --- |
| Best for | Sharing one public link with an audience | Running on your own computer with your own API accounts |
| Branch | `codex/cloudflare-demo` | `codex/local-full-api` |
| Default startup | Builds `dist/` and starts Wrangler | Starts `proxy.js` directly from source |
| Explicit command | `npm run dev:worker` | `node proxy.js` |
| macOS launcher | `Cloudflare Preview.command` | `Auckland Live.command` |
| Local address | [127.0.0.1:8787](http://127.0.0.1:8787/) | [127.0.0.1:3001](http://127.0.0.1:3001/) |
| Auckland Transport | Every 20 seconds through `/api/at/vehiclelocations`. Viewers share a cached feed. | Every 10 seconds through `/at/vehiclelocations`. Each active tab requests its own updates. |
| Flights | Disabled in the build. No flight layer, flight briefing or Airport scene. | OpenSky every 10 seconds through `/opensky/states/all`, with aircraft tracking and altitude-coloured trails. |
| Scenes | Harbour, City centre, Region | Harbour, City centre, Airport, Region |
| Traffic | Worker proxies TomTom tiles at `/api/traffic/`. Edge caching and daily limits apply. | Browser requests tiles directly from TomTom. Usage counts against your own account. |
| Keys sent to browser | MapTiler and LINZ | MapTiler, LINZ and TomTom |
| Server credentials | AT and TomTom in Worker secrets or preview `.dev.vars` | AT and OpenSky in `config.local.js`, read by the loopback server |
| Deployment | `npm run deploy` publishes the shared build | No deployment needed. Running the deploy command here also publishes the shared build with flights disabled. |

The shared build sets `FLIGHTS: false` because the project could not reliably fetch aircraft data from Cloudflare's network. Use the local server to demonstrate flights. Adding OpenSky credentials to the Worker alone will not enable them.

[Compare the local harbour view with flights](ak-live-local.png) · [See the setup instructions](#run-it-yourself)

## Explore the map

1. **Start over Waitematā Harbour.** Look for teal ferries, blue buses and orange trains. Grey dots indicate vehicles with no confirmed mode. Traffic appears as tiles arrive. Switch it off in **Live layers** to keep it off across scenes and basemaps until reload.
2. **Follow a vehicle.** Select a model or choose **Ferry**, **Train** or **Bus** under **Auckland now**. The buttons prefer fresh vehicles in view, then moving vehicles and those nearer the centre. They disable when no recent positions are available. Allow two distinct GPS observations for a speed estimate.
3. **Change perspective.** Press Escape or select empty map space to release tracking. Switch between **Aerial** and **Night**, choose a scene or press Play for a tour that changes scene every 14 seconds. In the local Airport scene, flights take priority and ground transport switches off.
4. **Read the conditions.** City weather includes wind, humidity and a 24-hour forecast. The briefing shows recent vehicles in view and the peak rain probability over the next six hours. The transport layer count covers the wider feed.

![Cloudflare tracking Ngarapa on route BAYS with estimated speed, observation age and wake](ngarapa-ferry-tracking.png)

*The public demo following Ngarapa. The tracker shows the age of the observation and how the speed was estimated.*

![Local Airport scene showing aircraft near Auckland Airport and over Manukau Harbour](ak-live-airport.png)

*The local Airport scene, zoomed out to show the approaches. Select a plane to follow its heading, altitude and ground speed.*

Both editions use [MapLibre](https://maplibre.org/) with LINZ aerial imagery or a dark MapTiler street map. [deck.gl](https://deck.gl/) draws the 3D vehicles, two-minute trails and rain radar. The browser fetches [Open-Meteo](https://open-meteo.com/) weather every five minutes and [RainViewer](https://www.rainviewer.com/api.html) radar metadata every ten minutes. Neither weather feed requires a key.

On small screens the panels collapse to leave more of the map visible. Reduced motion disables camera animation and position interpolation. Feed polling pauses in hidden tabs and after five minutes without interaction. Interact with the page to resume.

## Run it yourself

Use Node.js 24 and a WebGL-capable browser. The macOS launchers use Homebrew's `node@24` when available. Keep the server terminal open. The [public demo](https://ak-live.peter-mangin.workers.dev/) requires no local setup.

### Configure the keys

From the repository root, create the private config once. Keep an existing config if you already have one.

```sh
test -f config.local.js || cp config.local.example.js config.local.js
```

| Provider | Full local app | Cloudflare preview and production |
| --- | --- | --- |
| [LINZ](https://basemaps.linz.govt.nz/) | `LINZ_API_KEY` in `config.local.js` | Same file at build time |
| [MapTiler](https://cloud.maptiler.com/) | `MAPTILER_KEY` in `config.local.js` | Same file at build time |
| [Auckland Transport](https://dev-portal.at.govt.nz/) | `AT_API_KEY` in `config.local.js` | `AT_API_KEY` as a Worker secret |
| [TomTom](https://developer.tomtom.com/) | `TOMTOM_API_KEY` in `config.local.js` | `TOMTOM_API_KEY` as a Worker secret |
| [OpenSky](https://opensky-network.org/) | `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` in `config.local.js` | Unused |

Keep `config.local.js` and `.dev.vars` out of Git. Restrict browser-facing keys to the appropriate origins where the provider supports it. Never serve the repository root with a generic static server.

### Full local app

Fill in all six values in `config.local.js`, then run the following command. The local server uses Node's built-in modules and needs no build or npm install.

```sh
node proxy.js
```

Open [the full local app](http://127.0.0.1:3001/). The server binds to loopback, serves the frontend, injects the AT key and caches the OpenSky OAuth token. Only the three browser tile keys appear in the config served to the page.

### Cloudflare preview

Set the LINZ and MapTiler values in `config.local.js`. Create `.dev.vars` in the repository root with the two Worker credentials.

```dotenv
AT_API_KEY=replace_with_your_at_key
TOMTOM_API_KEY=replace_with_your_tomtom_key
```

```sh
npm ci
npm run dev:worker
```

Open [the Worker preview](http://127.0.0.1:8787/). Keep port 8787 so the browser routes requests to the Worker. Rebuild after editing frontend files because Wrangler serves the copy in `dist/`.

### Publish the shared demo

The preview stays on your machine. To publish, use the Cloudflare account that owns the `ak-live` Worker. Run the secret commands on first setup or when rotating credentials. Wrangler prompts for each value. Preview secrets do not upload automatically.

```sh
npx wrangler login
npx wrangler secret put AT_API_KEY
npx wrangler secret put TOMTOM_API_KEY
npm run deploy
```

[The build script](scripts/build.mjs) copies only `index.html`, `css/` and `js/`, generates a browser config with traffic proxying enabled and flights disabled, then scans the output for configured server secrets. Documentation and screenshots stay out of the deployed bundle.

### Shared usage limits

[Worker configuration](wrangler.jsonc) sets the budgets. They reset at midnight UTC and apply only to requests through the Worker.

- **AT** uses one global Durable Object to share concurrent requests and wait at least 20 seconds between upstream attempts. The cap is 4,000 attempts per day. On failure or exhaustion, the Worker can return its last successful response. Check the vehicle's observation age to judge freshness.
- **TomTom** covers greater Auckland at tile zooms 10–15. Closer views reuse zoom-15 tiles. A successful tile can be reused at the same edge for three minutes. Cache hits there spend no extra budget. The cap is 20,000 tile reservations per day. When exhausted, the Worker returns transparent tiles.
- Different viewpoints and different edge locations can still increase traffic usage. Browser requests for basemaps and weather bypass these budgets.

## How to interpret the data

- **Vehicle type.** [Route matching](js/utils/route-modes.js) uses exact route IDs from the 17 December 2026 [AT timetable](https://gtfs.at.govt.nz/gtfs.zip), with limited fallbacks for older rail and ferry codes. To refresh the lookup, download the timetable and run `python3 scripts/routes.py /path/to/gtfs.zip`.
- **Scale and motion.** The models use typical dimensions in metres and a minimum visible size at wide zooms. They represent vehicle categories. Positions interpolate between observed points without snapping to roads or predicting the next position. This can add up to ten seconds of display lag locally or twenty seconds in the demo, on top of feed delays.
- **Speed.** [The GPS filter](js/utils/transport-quality.js) computes interval averages from observation times and straight-line distances. It ignores raw AT speed readings, duplicate timestamps and implausible jumps. Curves and very slow movement can produce low estimates. An unavailable speed does not imply a stopped vehicle.
- **Freshness.** Old positions fade. A successful feed request may include older observations. The map does not predict delays, destinations or stop arrivals.

<details>
<summary>GPS filter thresholds</summary>

Observations must be at most 120 seconds old, with ten seconds of clock tolerance. Valid intervals span 5–120 seconds. Displacements up to 12 metres count as stationary. Stops take effect immediately. Moving estimates use the middle sample of up to three sorted intervals.

The filter rejects speeds above approximately 140 km/h for buses and unidentified vehicles, 162 km/h for trains and 90 km/h for ferries. It also rejects acceleration above 3.5 m/s². These are plausibility checks. A rejected fix holds the last accepted position. After a gap longer than two minutes, the tracker needs a new pair of observations.

</details>

## Checks

Run `npm test` on either branch. Run `npm run build` with a configured `config.local.js` to check the public bundle. For a browser check, confirm traffic loads on Harbour, turn it off and switch scenes, then follow a ferry. The local app should also show Flights and Airport.
