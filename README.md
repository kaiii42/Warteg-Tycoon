# WARTEG TYCOON
**Made by Developer Jae**

*Small Kitchen, Big Dreams.*

Return to **Warteg Jae**, the four-seat neighborhood restaurant your grandfather left you. Shop on foot, cook twelve dishes, serve customers and grow the family business.

[Play WARTEG TYCOON](https://kaiii42.github.io/Warteg-Tycoon/) · [Release checks](https://github.com/kaiii42/Warteg-Tycoon/actions/workflows/pages.yml) · [Known limitations](KNOWN_ISSUES.md)

Version 0.6.0 starts in a weathered 48 m² kitchen. Explore Kampung Melati, watch the weather and plan your service around market hours and the lunch and dinner rushes. The game uses TypeScript and Three.js with Indonesian and English text.

![Warteg Jae title screen](screenshots/title.jpg)

## About the game

Created & developed by **Jae**. Game development, gameplay design and creative direction by Jae. © 2026 Jae.

Tap or press a key to skip the introduction. Reduced-motion mode skips the animation automatically. Open the information button on the title screen or **Credits** in the pause menu for third-party acknowledgments. The developer credit at the bottom of the main menu opens **About Game**.

[View the phone credits screen](screenshots/credits-phone.jpg)

## What’s new in 0.6.0

Open the journal for **Business Journey**. Check renovation costs, sales, reputation and equipment, then pin Pak Joko or Pak Hendra. The five kitchens show 4, 6, 8, 10 or 12 trays. Reserve dishes remain available for plating and refill empty slots automatically. Each recipe has its own illustrated icon.

Look for neighbors on porches and in yards at different times of day. Use the star on the title screen to download optional feedback locally. Nothing is submitted. See the [release checklist](RELEASE_CHECKLIST.md) for Android preparation and remaining device tests.

| Original recipe icons | Tier 3 display |
| --- | --- |
| ![Recipe book showing different chicken and omelette icons](screenshots/recipes-060.jpg) | ![Tier 3 cabinet with eight dishes and individual stock counts](screenshots/display-060.jpg) |

## Start playing

Open the game in a current WebGL 2 browser. Choose **New Game** for a career or **Sandbox Mode** for a separate save. English is the default. Switch to Bahasa Indonesia with the globe, pause menu or settings. Your choice persists on this device. The game targets desktop browsers, Android Chrome and iOS Safari. Automated checks use Chrome desktop and touch emulation. Physical phones and home-screen launches still need owner testing.

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk and sprint | WASD and Shift | Left stick and runner toggle |
| Look and change view | Drag or right-click for mouse lock, arrows turn 90°, V cycles, wheel zooms | Drag on the right and tap the camera |
| Interact and pick up | E or click a station | Tap a station, its prompt or the hand |
| Put down | Q returns untouched ingredients, use the display to deposit or undo | Down arrow returns unstarted ingredients, fills a tray or removes a portion at the display |
| Inventory and recipes | Tab | Bag |
| Mission journal and help | J and H | Mission card and info icon |
| Map and business | M and P | Map and coin icons |
| Pause and save | Esc | Pause icon |

Rotate the phone to landscape for more room. Tap the chevron to fold the tracker. Settings can force controls on or off, adjust the stick, buttons, dead zone and sensitivity, and override graphics. Auto starts lighter mobile configurations at a 30 FPS target. Actual speed depends on the device.

![Preparing a customer order on a phone-sized viewport](screenshots/touch-meal.jpg)

## Install and play offline

1. Load the game online. Wait for **Siap offline** or **Offline ready** on the title screen.
2. On supporting browsers choose **Install game** when offered. On iPhone or iPad open Safari, tap **Share → Add to Home Screen → Add**. Launch once online from that icon and check the offline indicator there.
3. Use **Pause → Save game**. Autosaves run during play and on interruption. The start menu’s **Settings → Export, import & recover** can download a JSON copy, import after confirmation or restore the previous valid snapshot.
4. Saves belong to this device and browser storage. Export before changing browsers, installing, clearing data or moving to another device. There is no cloud sync.
5. A waiting release appears in the title or pause menu. **Update game** asks for confirmation. In play, **Save and update** saves before reloading. If assets are missing, reconnect and refresh.

![Frying chicken with swipe and heat controls](screenshots/touch-fry.jpg)

## Your first day
Choose **Mulai hari pertama** to start with the restaurant closed and follow ten interactive missions. **Lewati & main bebas** skips the introduction and guidance. Existing saves go directly to play. Press **J** or tap the mission card for the journal. **H** opens contextual help. In Controls, select a key and press its replacement. If the key already has an action the two assignments swap.

Follow the yellow arrow to the next location. Check the highlighted station before pressing Interact. The card shows your current objective separately from your held food, customer order and nearby action. Guided play waits for you to open through the dashboard and gives you time to finish the first table before inviting another guest.

![Chapter one](screenshots/intro.jpg)

## First sale
1. Leave through the door beside the till. Cross Jl. Melati, enter Pasar Melati and walk to Bu Sari’s counter. Buy packs with + and **Bayar**. The market opens 05.00–17.00. Use the map to pin any shop.
2. Take a **Nasi Putih** batch from **STOK**. Wash the rice at **CUCI** and steam at **NASI**. Tap in the green zone for prep and aim for 100% when heating.
3. Transfer to **Etalase** at the front. Take **Ayam Goreng** from storage, cut at **POTONG**, then fry, turn and finish at **GORENG**. Fill the display again.
4. Match each requested quantity at **Etalase**. Use − to return extras. Carry the order to **Kasir**, serve and collect payment. The restaurant accepts orders from 08.00–21.00 when open.
5. After the customer eats, collect the dirty plate at their table and wash it at **CUCI**. Review expenses, sales and profit with P. Escape opens the save menu. Last orders start at 20.00. Finish outstanding service after the 21.00 cutoff. Stay up after closing at 22.00 or use the report to sleep until 06.00.

![Frying at the stove](screenshots/fry.jpg)

![Rice and fried chicken](screenshots/meal-after.jpg)

![A seated guest in the touch walkthrough](screenshots/touch-customer.jpg)

## Grow the restaurant

| Previous starter | Inherited kitchen |
| --- | --- |
| ![0.4.0 storefront](screenshots/stall-040.jpg) | ![0.5.0 starter](screenshots/stall-050.jpg) |

![Diners in the expanded Warteg Jae](screenshots/expanded.jpg)

- Open the journal to reread Kakek’s letter, see the inherited property keepsake and track career goals. Skipping the guide leaves these goals active.
- Visit Pak Hendra after renovating. Buy a tier 2 wok for **Nasi Goreng Eilla**, a tier 3 oven and mixing kit for **Cookies Annya**, or a tier 4 professional stove for **Rendang Sapi**. Check the recipe book for quantities and suppliers. Both recipes use LPG from Pak Agus.
- Close in the dashboard, finish serving, clear the tables and wash all dishes. Walk to Pak Joko at Toko Bangunan to compare floor plans and confirm a renovation. Each renovation expands the floor and adds fittings. The five layouts seat 4, 8, 16, 28 and 36 diners.
- Hire a dishwasher, server, cashier and manager as space permits. Daily wages cost Rp7,500 per employee. Unpaid wages carry forward. At tier five you can open a second outlet and ship four fresh portions once per day while the till is clear.

![Inside Pasar Melati](screenshots/market.jpg)

## The neighborhood

One game day takes 30 minutes of active play. Cross the western intersection to find the residential street. Use the map for live opening hours. Rain shifts demand toward warm food. Check stock age in the bag. The refrigerator and freezer extend shelf life. Lightning and dynamic resolution can be disabled in Settings.

Existing saves upgrade automatically. Older restaurants keep their equipment and receive enough room to use it. An older stall using the original large kitchen moves to at least tier 2.

| Kampung Melati | Storm after dark |
| --- | --- |
| ![Residential street](screenshots/kampung.jpg) | ![Suppliers at night](screenshots/storm.jpg) |

## Smartphone checklist

- Start a guided career in portrait, rotate both ways and inspect the screen edges. Move and look together, then lift both fingers.
- Buy ingredients, cook, plate, serve and wash up. Switch apps during cooking and check that the meter pauses.
- Save and export. Install if offered, launch online, check the offline indicator, then close and reopen in airplane mode. Import the export if the installed app uses separate storage.
- Check the day, balance and inventory. Save offline, reconnect and test an update when offered. Record device, OS, browser, preset and any visual or input issues.

## Development

Use Node.js 22.16 or newer with npm and local Chrome for browser checks. Run `npm ci`, then `npm run dev` and open the printed URL. The Windows wrapper `warteg.cmd` also supports a local Node runtime. Serve production files over HTTPS or localhost. Opening index.html from disk will block browser modules.

- `npm run test` runs Vitest. `npm run typecheck` checks strict TypeScript.
- `npm run test:browser` runs Playwright against a running dev server using Chrome. Override GAME_URL or BROWSER_CHANNEL when needed.
- `npm run build` produces static files in dist with relative URLs. Set VITE_BASE to override. Use `npm run preview` to test locally over HTTP.
- Run `node scripts/production.mjs guided mobile` after building for the touch-only first day. Omit `mobile` for keyboard and use `sizes` to check responsive controls. `node scripts/production.mjs pwa` uses an isolated browser profile and a temporary server to check installation eligibility, updates, offline restart, recovery and missing assets.
- On a running development server, `npm run test:browser -- keys` tests rebinding, `trainer` checks developer isolation, and `loop` exercises free play.
- **Desktop development only.** Run `npm run dev` (on this Windows workspace, `.\warteg.cmd run dev`). Open Vite’s local URL, then select **Trainer · F10** on the title or pause menu. F10 toggles the panel. F9 shows diagnostics. Filter the trainer by QA, Clock, Weather, NPC or Renovation. The performance panel shows measured timings, draw calls and level of detail.
- Starting from the title creates a fresh test session. Starting from a game copies that game. **Play test** keeps you in the isolated session. Switching to touch mode ends the session and returns you to the original game or main menu. The trainer is unavailable on mobile, GitHub Pages, installed PWAs and production previews.
- Run `npm run test:browser -- trainer` for desktop access and mode switching. Run `npm run test:browser -- trainer mobile` to verify mobile never loads the trainer.
- Run `node scripts/profile.mjs` against the development server for short desktop and touch-emulated rendering samples in test-results. See PROJECT_STATE.md for measurement limits.
- Pushes to `main` and manual runs on `main` deploy through GitHub Actions after package installation, tests, type checking, production audit and browser checks. The workflow sets Vite’s base from the repository name. Pull requests only run checks.
- See PROJECT_STATE.md for current scope, known limits and the next task.

All 3D models, procedural surfaces, UI artwork and synthesized effects were made for this project. [Three.js](public/licenses/three.txt) is MIT licensed. TypeScript is provided by Microsoft under Apache 2.0. [Lilita One](public/licenses/lilita-one.txt) and [Nunito](public/licenses/nunito.txt) are bundled via Fontsource under SIL Open Font License 1.1. License files are in public/licenses and the production archive.
