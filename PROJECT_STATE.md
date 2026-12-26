# Project state
0.5.0 updates the world, service day and restaurant progression. Next measure sustained frame pacing on physical phones, reduce the cost of large dining rooms and add visible staff work routes. Keep gameplay actions shared between desktop and touch, and conserve inventory, payments and plate settings.

- The map, collisions, waypoints and renovation previews use the same plans. src/world/plots.ts defines ten residential plots. src/devtools/validate.ts checks plots, road and sidewalk center lines, doors, resident routes, spawn and customer paths in Vitest. Run this when moving buildings or furniture.
- The tier 1 shell in src/world/warteg.ts is 48 m². The other four plans have 104, 152, 224 and 272 m². Seat counts are 4, 8, 16, 28 and 36. Renovation includes fittings. Buy the wok at tier 2, oven with mixing kit at tier 3 and professional stove at tier 4. Keep fixtures, worktops and the display aligned.
- The previous renderer clipped pedestrians at nine metres and hid whole groups by camera Z. It sampled customer roots at the pose cap. src/engine/crowd.ts now batches shared parts after conservative bounds checks. src/world/route.ts uses path distance, longer trips for new bays and the simulation remainder. Keep gameplay queues independent of visual LOD.
- src/core/day.ts and weather.ts drive the authoritative minutes and saved forecasts. Game time runs at 0.8 minutes per second. First play starts at 08.00 and sleep wakes at 06.00. Service cutoff is 21.00. Staff payroll posts at rollover. Historical figures without enough data remain unclassified.
- Save schema 6 migrates formats 1–5 in src/save/store.ts. Old full-size kitchens receive enough space for installed equipment. Keep the previous snapshot, held dishes, customer states, chapter and guide flags.
- Use .\warteg.cmd on this workspace. Build with VITE_BASE=/Warteg-Tycoon/. The main branch at kaiii42/Warteg-Tycoon deploys via GitHub Actions. Check the run and live asset revision before announcing a release.
- F10 is desktop development only. Title, pause and keyboard use one action. Switching to touch restores the original state. Keep developer code behind import.meta.env.DEV and run the production audit. Brand identity comes from package.json.
- 73 tests passed. Strict TypeScript, production audit and a 16-file offline pack passed. Chrome checked keyboard and touch service through day two, free play, key swaps, seven suppliers, F10 from title, introduction, play and pause, weather and crowd commands, mobile exclusion, layout bounds, rotation, gestures, branding, standalone layout, updates, offline save and restart, transfer, recovery and reconnect repair. See KNOWN_ISSUES.md.

## Rendering checkpoint

Run `node scripts/profile.mjs verified` against Vite on port 5173. Low, fixed resolution, shadows off, 6 warm-up and 120 measured frames, uncapped headless Chrome with SwiftShader allowed. Desktop 960×540 and touch emulation 844×390. Values show mean FPS / mean milliseconds / 1% low FPS from the 99th percentile frame time. The first number in each pair uses the 0.4.0 gameplay build. The residential view was outside the previous playable map. The largest restaurant and weather effects changed in scope.

| Scene | Desktop before → after | Touch before → after | Desktop calls | Desktop triangles |
| --- | --- | --- | --- | --- |
| Kitchen | 144.1 / 6.9 / 126.6 → 144.8 / 6.9 / 111.1 | 144 / 6.9 / 126.6 → 143.9 / 6.9 / 135.1 | 36 → 28 | 62,856 → 24,180 |
| Two diners | 144 / 6.9 / 137 → 141.1 / 7.1 / 126.6 | 141.7 / 7.1 / 128.2 → 144 / 6.9 / 122 | 127 → 110 | 139,954 → 107,734 |
| Main road | 144 / 6.9 / 128.2 → 144 / 6.9 / 133.3 | 143.9 / 6.9 / 126.6 → 144 / 6.9 / 131.6 | 77 → 116 | 130,038 → 109,790 |
| Suppliers | 144 / 6.9 / 126.6 → 144.1 / 6.9 / 137 | 144 / 6.9 / 138.9 → 144 / 6.9 / 137 | 155 → 82 | 102,334 → 78,370 |
| Scheduled walk | 144 / 6.9 / 131.6 | 144 / 6.9 / 138.9 | 105 | 95,006 |
| 16 diners | 144.4 / 6.9 / 129.9 | 144 / 6.9 / 135.1 | 255 | 347,082 |
| Sunset | 144 / 6.9 / 97.1 | 144 / 6.9 / 126.6 | 101 | 74,070 |
| Homes | 144.1 / 6.9 / 123.5 | 144 / 6.9 / 135.1 | 27 | 48,152 |
| Front | 143.9 / 6.9 / 128.2 → 144 / 6.9 / 137 | 144 / 6.9 / 126.6 → 142.8 / 7 / 131.6 | 127 → 112 | 125,904 → 76,244 |
| Rain | 144 / 6.9 / 125 → 144.1 / 6.9 / 135.1 | 144 / 6.9 / 137 → 140.1 / 7.1 / 70.4 | 78 → 117 | 130,038 → 112,350 |
| Night | 144.1 / 6.9 / 137 → 144 / 6.9 / 135.1 | 144 / 6.9 / 137 → 135.1 / 7.4 / 52.9 | 72 → 84 | 130,028 → 87,164 |
| Storm at night | 144 / 6.9 / 138.9 → 144 / 6.9 / 137 | 144 / 6.9 / 133.3 → 120.7 / 8.3 / 46.1 | 85 → 79 | 94,520 → 77,974 |
| Market | 144 / 6.9 / 133.3 → 144 / 6.9 / 133.3 | 144 / 6.9 / 135.1 → 144 / 6.9 / 101 | 19 → 19 | 12,588 → 12,840 |
| Tier 5 | 144 / 6.9 / 131.6 → 144.1 / 6.9 / 117.6 | 143.9 / 6.9 / 131.6 → 144 / 6.9 / 123.5 | 82 → 122 | 136,248 → 154,838 |

Desktop scene submission took 1.88–4.24 ms, including 0.028–1.292 ms for characters and 0.019–0.093 ms for the environment. Separate WebGL timer samples reported 0.67–3.98 ms. Scene counters ranged from 19–47 geometries, 27–57 visible material references and 6–51 textures. Reported JS heap ranged from 18–34 MB. The harness also probes collision, aiming and service steps separately.

The smaller stall and instanced rigs reduced geometry in the two-diner view. Open storefronts and the longer building add work. Measure sustained play, garbage collection, high-quality shadows and real phones separately. Short renderer samples exclude the full HUD and do not predict sustained device FPS.
