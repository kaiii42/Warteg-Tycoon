# Project state
0.4.0 is the world and legacy expansion. Warteg Jae starts with four seats and grows to twenty in four 24 m² additions. Next focus on staff shifts, the cost of service, seafood recipes, localization, store draw calls and the README physical phone checklist. Preserve the shared keyboard and touch actions, guide, one payment per order and conservation of clean and dirty settings.

- World, fixtures and collision in src/world. Character joints in rig.ts, stool anchors in seats.ts and distance-based routes in route.ts. src/engine/dishes.ts shares food geometry between player, display and diners.
- src/main.ts owns input dispatch, lifecycle and the simulation loop. src/core contains the economic model, recipes, movement, bindings and ten guided missions. src/ui/mobile.ts, gestures.ts and mobile.css handle touch. Graphics presets in src/engine/quality.ts. F9 and F10 are development only.
- Save schema 5 migrates versions 1–4 in src/save/store.ts. Test service in progress, legacy collision recovery, equipment, trays, worker and branch progression, transfers and previous-snapshot recovery. Preserve separate career, sandbox and developer sessions.
- src/core/district.ts defines suppliers, hours, upgrades and tier requirements. src/world/commerce.ts builds seven storefronts with lazy interiors. src/world/layout.ts indexes collisions and targets in 4 m cells. src/core/orders.ts holds profile demand. src/core/guide.ts tracks the five legacy chapters independently of the ten guided missions.
- Identity and version are configured in package.json. src/brand.ts derives the shared labels. Vite produces the page metadata and manifest.webmanifest from this configuration and src/manifest.json. Credits and license notices work offline. Check desktop, phone and Chrome standalone layouts with node scripts/production.mjs branding after building.
- npm run build type checks, builds, generates a versioned integrity-checked offline pack and audits production bundles. Scope is relative to the running game. Use .\warteg.cmd on this workspace. No development worker.
- All 58 tests passed. TypeScript, Pages build, 16-file precache and production audit passed. Chrome completed ten missions with keyboard and emulated touch, reloaded day two with Rp4,983,000 and 1,400 g rice, and completed the free-play loop. Checks included all seven merchant panels via the isolated trainer, touch cancellation, concurrent look and movement, rotation, lifecycle, standalone branding, transfer, recovery, offline restart, update and reconnect repair.
- Release repository is kaiii42/Warteg-Tycoon, branch main. Pages uses the workflow source. Verify the Pages job for the release commit before reporting public availability. Known limitations in KNOWN_ISSUES.md.

## Rendering checkpoint

Run `node scripts/profile.mjs` against the dev server on port 5173. Low preset, shadows off, 6 warm-up and 24 measured frames per view, headless Chrome with SwiftShader allowed. Baseline was 0.3.1. Values are uncapped animation frame cadence in frames per second and mean milliseconds per frame. The shipping loop caps rendering separately. These short samples measure submission and scheduling, with no GPU timers, sustained thermal data or physical mobile runs.

| Scene | Desktop 960×540 before → after | Touch emulation 844×390 before → after | Desktop calls before → after | Desktop triangles before → after |
| --- | --- | --- | --- | --- |
| Empty kitchen | 139.2 / 7.2 → 139 / 7.2 | 143.5 / 7 → 142.4 / 7 | 36 → 36 | 55,092 → 62,856 |
| Two diners | 145.6 / 6.9 → 141.3 / 7.1 | 118.2 / 8.5 → 113.5 / 8.8 | 103 → 133 | 256,692 → 168,098 |
| Street | 136.4 / 7.3 → 143.7 / 7 | 137.4 / 7.3 → 144.3 / 6.9 | 38 → 83 | 240,824 → 158,182 |
| Commercial view, now three pedestrians | 137 / 7.3 → 103.6 / 9.7 | 144.6 / 6.9 → 147.5 / 6.8 | 17 → 161 | 211,344 → 130,478 |
| Inside market | 143.7 / 7 | 143.9 / 6.9 | 19 | 12,588 |
| Tier five dining room | 142.4 / 7 | 144.1 / 6.9 | 88 | 164,392 |

Low-poly foliage cut street geometry. Storefront signs, pedestrians and extra trays increased draw calls. Commercial desktop submission rose from 4.26 to 6.57 ms. Final desktop samples showed 41–59 geometries, 8–34 textures and 14–20 MB reported JS heap. Investigate batching pedestrian limbs and signs before adding more street traffic.
