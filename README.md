# Saltwind Vale

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Mahgal/best-open-world-game-20261224-0000/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Mahgal/best-open-world-game-20261224-0000/reward.svg)

An original open-world game in one static folder: cross a whole vale — grassland,
cracked salt flats, pine forest, a still lake and a snowy ridge — on foot or by
sail-cart, and light all seven beacons in any order you choose.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server. No build step, no network requests,
no external assets — every sprite, sound and hillside is generated in code.

## The world

- **One continuous map** (3400×2300) with five biome bands, roads between twelve
  named landmarks: Windmill Village, Crossroads Market, Salt Crystal Cave, a
  striped lighthouse, a beached wreck, a wayfarer camp and seven beacons.
- **Two ways to cross it**: walk/sprint with stamina and terrain that fights back
  (wading the lake, scrambling the ridge), or raise the sail-cart's canvas —
  steering inertia, wind thrust, fastest on the salt flat.
- **A quest with route choice**: the HUD always points at the nearest unlit
  beacon; the dashed route, minimap and full map (`M`) let you plan your own road.
  Click anywhere (or on the map) to set a waypoint.
- **Systems**: gather salt, herbs and parts; sell at village or market; run the
  parcel errand; rest at camp to pass time; photograph landmarks; discovery log
  and honours; progress saves in `localStorage`.
- **A living vale**: day/night cycle with dawn and dusk light, wind and rain
  weather, villagers, goats, birds, a turning windmill and a sweeping lighthouse
  beam. Sound is synthesised live with WebAudio — wind, chimes, beacon fanfares.

## Controls

`WASD`/arrows move · `Shift` sprint / gust · `E` interact · `F` ride sail-cart ·
`M` map · `P` photo · click = set route · touch drag = joystick

## Layout

- `game/src/world.js` — seeded terrain, biomes, landmarks, roads
- `game/src/player.js` — walker + sail-cart movement with weight
- `game/src/quests.js` — beacon quest, trade, parcel, honours
- `game/src/render.js` — canvas painting, atmosphere, HUD
- `game/src/minimap.js` — corner minimap and full vale map
- `game/src/input.js` — keyboard, mouse, touch joystick
- `game/src/audio.js` — WebAudio synthesis, zero audio files
- `game/src/main.js` — loop, camera, interactions, save
- `main.ts` — make.fun entry: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `selftest.mjs` — headless logic checks (`node selftest.mjs`)

MIT licensed.
