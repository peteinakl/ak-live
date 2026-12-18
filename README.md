# Auckland Live

**[Open the live map](https://ak-live.peter-mangin.workers.dev/)** · [Cloudflare demo](https://github.com/peteinakl/ak-live/tree/codex/cloudflare-demo#readme) · [Full local app with flights](https://github.com/peteinakl/ak-live/tree/codex/local-full-api#readme)

Watch ferries cross Waitematā Harbour, follow a bus through Auckland or see where traffic slows on the Harbour Bridge. Auckland Live combines live transport positions, road traffic, weather and rain radar on an interactive 3D map. The public demo opens in your browser without an account or API keys.

[![Auckland Live over Waitematā Harbour with ferries, buses, traffic on the Harbour Bridge and a city forecast](waitemata-harbour-3d.png)](https://ak-live.peter-mangin.workers.dev/)

## Try it on the harbour

1. Open the [public demo](https://ak-live.peter-mangin.workers.dev/). Traffic appears as the road tiles load. Teal ferries, blue buses and orange trains show their direction of travel.
2. Under **Auckland now**, choose **Follow → Ferry** or select a vessel on the map. Watch the wake and recent path. Speed estimates appear after two usable GPS observations.
3. Press **Escape** to release the camera. Choose **City centre** for a closer look at the streets, **Region** for the wider network or **Play** for a guided tour.

![Following the ferry Ngarapa on the BAYS route with its wake, estimated speed and observation age](ngarapa-ferry-tracking.png)

*The public demo following Ngarapa on the BAYS route. The tracker shows how recently the ferry reported its position.*

## Choose an edition

This repository opens on `main`, the project overview. **Switch to one of the two branches below before running the current app.** Each branch has its own setup guide and `npm start` default.

| | [Cloudflare demo](https://github.com/peteinakl/ak-live/tree/codex/cloudflare-demo#readme) | [Full local API](https://github.com/peteinakl/ak-live/tree/codex/local-full-api#readme) |
| --- | --- | --- |
| Best for | Sharing the public map with a group | Running on your own computer with your own API keys |
| Branch | `codex/cloudflare-demo` | `codex/local-full-api` |
| Auckland Transport | Shared feed, polled every 20 seconds | Local proxy, polled every 10 seconds |
| Aircraft | Flights and Airport scene disabled | OpenSky every 10 seconds, aircraft tracking and Airport scene |
| Traffic | Worker proxies TomTom tiles with edge caching and daily limits | Browser requests TomTom tiles directly |
| Credentials | No keys needed to view. Hosting uses LINZ and MapTiler browser keys plus AT and TomTom Worker secrets. | LINZ, MapTiler, TomTom, AT and OpenSky in a private local config |
| `npm start` | Builds the site and starts a Worker preview on port 8787 | Starts the Node server on port 3001 |
| macOS launcher | `Cloudflare Preview.command` | `Auckland Live.command` |

Both editions share the map and tracking code. The local edition adds live aircraft because the project could not reliably retrieve flight data from Cloudflare's network.

| Local harbour view | Local Airport scene |
| --- | --- |
| [![Harbour view with an aircraft, ferries and the Flights control](ak-live-local.png)](ak-live-local.png) | [![Aircraft near Auckland Airport and over Manukau Harbour](ak-live-airport.png)](ak-live-airport.png) |

## Run from source

Use Node.js 24 and a WebGL-capable browser. Choose one checkout below. If you already have a clone, run `git fetch origin` and then `git switch codex/cloudflare-demo` or `git switch codex/local-full-api`.

### Cloudflare preview

```sh
git clone --branch codex/cloudflare-demo https://github.com/peteinakl/ak-live.git
cd ak-live
npm ci
cp config.local.example.js config.local.js
```

Follow the [Worker setup guide](https://github.com/peteinakl/ak-live/tree/codex/cloudflare-demo#cloudflare-preview) to configure the two browser keys and create `.dev.vars`. Run `npm start` and open [the preview](http://127.0.0.1:8787/). Publishing is a separate step.

### Full local app

```sh
git clone --branch codex/local-full-api https://github.com/peteinakl/ak-live.git
cd ak-live
cp config.local.example.js config.local.js
```

Fill in all six values using the [local key guide](https://github.com/peteinakl/ak-live/tree/codex/local-full-api#configure-the-keys). Run `npm start` and open [the local app](http://127.0.0.1:3001/). The server handles AT authentication and OpenSky OAuth. Keep `config.local.js` and `.dev.vars` private.

## Reading the map

- **Models and scale.** Vehicles use typical dimensions in metres when viewed up close. At wider zooms the map enlarges them for visibility. Grey dots indicate observations without a confirmed mode.
- **Positions and speeds.** The app matches route IDs against the Auckland Transport timetable and smooths movement between GPS observations. Estimated speed uses distance and elapsed time. Old observations fade and implausible jumps are filtered.
- **Layers.** Switch between LINZ aerial imagery and the MapTiler night map. TomTom traffic starts automatically and respects a manual turn-off across scenes. Open-Meteo supplies the forecast and RainViewer supplies radar.
- **Updates.** Feed polling pauses in hidden tabs and after five minutes of inactivity. Interact with the map to resume.

The map uses [MapLibre GL JS](https://maplibre.org/) and [deck.gl](https://deck.gl/). See the [data and accuracy notes](https://github.com/peteinakl/ak-live/tree/codex/cloudflare-demo#how-to-interpret-the-data) and [shared usage limits](https://github.com/peteinakl/ak-live/tree/codex/cloudflare-demo#shared-usage-limits).

[MIT licence](LICENSE)
