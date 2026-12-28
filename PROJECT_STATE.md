# Project state
Post-0.6.0 web stability update on main. Retain the 0.6.0 release tag. The worker cache is content-versioned.
- src/world/workspace.ts derives the kitchen equipment and close-ups from floor(tier). Use scripts/scenes.mjs against the dev server for the 175 stage/tier combinations and cleanup checks. The desktop dev trainer has cookstage and preview as separate commands.
- Use the shared interaction at each supplier door in both directions. crossDoor preserves the save format. Only the occupied interior is visible. scripts/loop.mjs covers the two-way guided trip.
- Chrome low preset, dynamic resolution off, scripts/profile.mjs stability measured 21 calls and 12,948 triangles inside a supplier, 6.9 ms/frame on both desktop and touch emulation. The feast scene measured 16.4 and 9.0 ms respectively. Repeat on hardware before making mobile performance claims.

0.6.0 is a web release candidate. Next verify sustained play on physical Android hardware and complete the owner steps in RELEASE_CHECKLIST.md. Android packaging is unsigned configuration only. No Google Play submission.

- src/core/kitchen.ts and src/ui/food.ts define the twelve recipe identities and original SVG artwork. src/world/layout.ts derives 4/6/8/10/12 slots from the tier plans. A reserve tray remains part of the same inventory and automatically fills a free slot. Do not shrink the food or reintroduce the decor pot inside the glass.
- src/core/guide.ts supplies both the Business Journey dashboard and story checks. The opening missions are optional. A 35-second minimum arrival delay after the first guided wash protects the first report.
- New installations default to English. Keep saved language choices, Indonesian proper names and integer Rupiah. Feedback is local only. Do not enable a Play link until the listing is verified.
- src/core/residents.ts and src/engine/residents.ts schedule up to 20 yard residents separately from four commuters and customers. Customer spoons and table settings share instance batches. Restaurant pitch infill and rain coverage use tier footprints. Inspect screenshots from scripts/scenes.mjs after any geometry change.

- The map, collisions, waypoints and renovation previews use the same plans. src/world/plots.ts defines ten residential plots. src/devtools/validate.ts checks plots, road and sidewalk center lines, doors, resident routes, spawn and customer paths in Vitest. Run this when moving buildings or furniture.
- The tier 1 shell in src/world/warteg.ts is 48 m². The other four plans have 104, 152, 224 and 272 m². Seat counts are 4, 8, 16, 28 and 36. Renovation includes fittings. Buy the wok at tier 2, oven with mixing kit at tier 3 and professional stove at tier 4. Keep fixtures, worktops and the display aligned.
- The previous renderer clipped pedestrians at nine metres and hid whole groups by camera Z. It sampled customer roots at the pose cap. src/engine/crowd.ts now batches shared parts after conservative bounds checks. src/world/route.ts uses path distance, longer trips for new bays and the simulation remainder. Keep gameplay queues independent of visual LOD.
- src/core/day.ts and weather.ts drive the authoritative minutes and saved forecasts. Game time runs at 0.8 minutes per second. First play starts at 08.00 and sleep wakes at 06.00. Service cutoff is 21.00. Staff payroll posts at rollover. Historical figures without enough data remain unclassified.
- Save schema 6 migrates formats 1–5 in src/save/store.ts. Old full-size kitchens receive enough space for installed equipment. Keep the previous snapshot, held dishes, customer states, chapter and guide flags.
- Use .\warteg.cmd on this workspace. Build with VITE_BASE=/Warteg-Tycoon/. The main branch at kaiii42/Warteg-Tycoon deploys via GitHub Actions. Check the run and live asset revision before announcing a release.
- F10 is desktop development only. Title, pause and keyboard use one action. Switching to touch restores the original state. Keep developer code behind import.meta.env.DEV and run the production audit. Brand identity comes from package.json.
- 80 tests passed. Strict TypeScript, production audit and a 16-file offline pack passed. Chrome checked keyboard and touch service through day two, free play, key swaps, seven suppliers, F10 from title, introduction, play and pause, weather and crowd commands, mobile exclusion, layout bounds, rotation, gestures, branding, standalone layout, updates, offline save and restart, transfer, recovery and reconnect repair. See KNOWN_ISSUES.md.

## Release measurements

Run `node scripts/profile.mjs release` against Vite on port 5173. The paired scenes use Chrome, Low, no shadows, 120 frames per scene after warming up, 960×540 desktop and 844×390 touch emulation. Each performance cell gives 0.5.0 mean FPS → 0.6.0 mean FPS / ms per frame / 1% low FPS. Short renderer samples exclude the full HUD. They cannot establish a sustained phone frame rate.

| Scene | Desktop | Touch emulation | Desktop draws | Desktop triangles |
| --- | --- | --- | --- | --- |
| Tier 1 | 144 → 142.9 / 7 / 85.5 | 144 → 144 / 6.9 / 100 | 28 → 65 | 81762 |
| Two diners | 120.8 → 143.6 / 7 / 90.9 | 144 → 143.9 / 6.9 / 88.5 | 110 → 108 | 114664 |
| Main road | 115.8 → 142.8 / 7 / 80 | 143.9 → 144 / 6.9 / 88.5 | 116 → 155 | 118830 |
| Shops | 90.9 → 143.3 / 7 / 102 | 144 → 143.7 / 7 / 78.7 | 82 → 121 | 96918 |
| Walking | 144 → 143.9 / 7 / 81.3 | 144 → 144.1 / 6.9 / 98 | 105 → 113 | 98450 |
| Tier 5 with 16 diners | 124.8 → 90.2 / 11.1 / 45.9 | 143.9 → 128.9 / 7.8 / 64.1 | 255 → 158 | 361334 |
| Dusk | 126.4 → 127.2 / 7.9 / 52.6 | 144 → 144 / 6.9 / 99 | 101 → 114 | 87056 |
| Housing | 144 → 141.4 / 7.1 / 71.4 | 144 → 144 / 6.9 / 96.2 | 27 → 46 | 58948 |
| Front | 140.5 → 143 / 7 / 77.5 | 144 → 143.6 / 7 / 93.5 | 112 → 105 | 89110 |
| Rain | 144 → 126.9 / 7.9 / 56.2 | 144.3 → 144.7 / 6.9 / 78.7 | 117 → 156 | 121390 |
| Night | 144.3 → 141.6 / 7.1 / 75.2 | 144 → 144.1 / 6.9 / 90.1 | 84 → 108 | 95422 |
| Storm | 144 → 143.5 / 7 / 85.5 | 144 → 144 / 6.9 / 88.5 | 79 → 87 | 81418 |
| Supplier interior | 144 → 144 / 6.9 / 92.6 | 144 → 144 / 6.9 / 102 | 19 → 42 | 65044 |
| Tier 5 | 144 → 144 / 6.9 / 86.2 | 144 → 130 / 7.7 / 53.8 | 122 → 124 | 155382 |

Desktop scene submission took 3.2–8.79 ms, including 0.062–2.033 ms of animation and 0.021–0.163 ms of environment work. The WebGL timer reported 1.48–8.41 ms. Collision, aiming and business probes took 0.0004–0.004, 0.0016–0.0664 and 0–0.0028 ms respectively. Chrome reported 17–31 MB JS heap, 30–48 geometries, 23–51 visible materials and 6–41 textures. Sampled NPC counts were 0–16.

Desktop with the high-detail neighborhood (21 simulated characters), shadow map off → 2048, measured 133.9 → 124.6 FPS and 2.21 → 2.3 ms GPU. The pair recorded one garbage collection with 7.92 ms total and 7.916 ms peak. These two extra scenes run under tracing with the original context antialiasing setting.
Touch emulation with the high-detail neighborhood (21 simulated characters), shadow map off → 2048, measured 137.1 → 143.4 FPS and 2.62 → 1.95 ms GPU. The pair recorded one garbage collection with 1.4 ms total and 1.399 ms peak. These two extra scenes run under tracing with the original context antialiasing setting.

Open sightlines cost extra draw calls. The large dining room remains a priority for batching and CPU frame pacing. Recheck on a physical device before raising population limits.

In a separate check immediately before batching plates and utensils, the 16-diner scene used 257 desktop and 270 touch draw calls. The final renderer used 158 and 162. Frame times varied across runs. The final desktop mean of 90.2 FPS is below the 100 FPS goal and the 0.5.0 sample. The separate high-detail shadow pair includes cached shadow maps and timing noise. The browser tests do not certify a physical Android installation.
