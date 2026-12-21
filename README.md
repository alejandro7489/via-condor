# Vía Cóndor · Andean Mail

Deliver a letter across a mountain railway with one gesture or one switch. Wait for the line to Bloom to turn gold. Smile to send the train, relax, then smile again on the bridge. It stops so you can look around. The llamas will wait.

![The Andean Mail locomotive crossing the viaduct](docs/cover.png)

Seven stations share ten tracks. Plan a route through five mail runs, work around closed lines and collect a different stamp for each delivery. **Free ride** lets you wander and change the light over the valley. English and Spanish are built in.

## Run the game

Use Node.js 22.15 or later and a current desktop browser with WebGL 2. Tested on Windows x64 with Node 24. From the project root run

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm test
npm start
```

Open [the local game in English](http://127.0.0.1:4217/?lang=en) or [in Spanish](http://127.0.0.1:4217/?lang=es). Stop the server with Ctrl+C. You can also double-click `dist/Via-Condor.html` and switch languages in the top bar. This self-contained file supports switch, keyboard and touch play offline. Its camera input is unavailable by design.

## Play with SmartSpectra

The optional controller uses the [Presage desktop SDK](https://github.com/Presage-Security/SmartSpectra) for Node.js, version 3.5.0. Use a [supported desktop](https://presagetech.com/docs/smartspectra-sdk) with a webcam, an internet connection and **your own** [developer key](https://physiology.presagetech.com/). Review [Presage's terms](https://physiology.presagetech.com/tos) before installing the optional package. Check your credit allowance before starting a session. The game never asks you to enter payment details.

1. Build as above, then run `npm ci --prefix controller --ignore-scripts --no-audit --no-fund`.
2. Run `node scripts/play.mjs`, or open `Jugar-con-gesto.cmd` on Windows. The Windows prompt is masked. The **Pegar** button pastes the key. On a terminal, enter the key at the hidden prompt. The launcher serves the game on a fresh loopback port. Use the printed game URL if your browser did not open automatically.
3. Choose **Play with a smile**, check the settings and read the consent text. Optional blink and second-gesture controls start off. **I agree and start camera** starts one session. The native SDK uses the default camera, so your OS may ask for permission for Node.
4. Face a front light, relax for 1.5 seconds, smile comfortably for 0.6 seconds and relax again. Look for the ring, percentage and **Live** status. Hold a smile while **Bloom** is highlighted. Relax between actions. Try stopping the train with a second smile and continuing with a third.
5. Use the red **Stop** button to end capture and continue with a switch. Closing or hiding the game tab stops the sensor. Exit the launcher with Ctrl+C to end the local server and release its key.

To isolate camera setup, run `node scripts/play.mjs --check` or `Probar-senal.cmd`. After consent and calibration, trigger three separate actions, then move out of frame. The checker should report a block without adding an action. Close the checker or stop its session before playing. If the camera is busy, close other camera apps. If tracking is intermittent, improve the lighting or reposition the camera. The game remains playable with no key or SDK.

### Reproduce the live-signal segment

On a machine that struggles with WebGL and simultaneous video capture, open `Prueba-ligera.cmd` or run `npm run record:panel`. Use desktop Chrome. The masked key field is on a one-time `127.0.0.1` page. It sends the key to the local Node process, then closes that page before the control panel appears. Camera access and recording still require a separate explicit click.

The instructions outside the panel are in Spanish. **Acepto e inicio la prueba** means “I agree and start the test”. The recorded panel gives live cues in English. Relax, smile, release, then give three distinct smiles with a release between each. The compact view uses the same SDK adapter, calibration switch and first route as the 3D game. It isolates the first track, stop and resume controls in a small 2D view. After the third action it automatically stops. Choose **Guardar el video local** to download just this panel.

In the demo, the left panel is a continuous excerpt from this recording at its original speed. The 3D view on the right replays the actions at their recorded times. The two views were rendered separately to avoid running the full scene and encoder alongside the native camera session.

## Controls

| Moment | One input | Other options |
| --- | --- | --- |
| At a station | Smile, press Space or tap the gold button to choose the highlighted track | Select any directly connected open station on the map |
| Moving | Activate once to stop, then again to continue | C cycles Cinema, Driver, Follow, Condor and Map. Drag while stopped to look around in a scenic view |
| Delivery | Activate to open the next mail run | Replay the delivery to try for a shorter route |
| Exploring | Follow any open track | Change the time of day with the sun control |
| Route planning | Let the highlight cycle, with no deadline | H hints, U undoes a move and P pauses |

Settings include high contrast, reduced motion, four scan speeds, local spoken cues where supported and a manual scan. **Manual** waits for you. A short activation cycles tracks. Hold for 700 ms to depart. With the smile controller, that interval starts after the initial dwell. A switch mapped to Space works throughout a run. Menu setup and explicit camera consent use ordinary browser controls.

The gesture threshold and hold time are adjustable. The percentage is the score returned by Presage, while the ring shows progress toward an action. Each sustained smile can trigger once. Relax to rearm. Optional **Blink assist** holds the highlight for 490 ms. An optional **O gesture** (open mouth, raised eyebrows) can cycle tracks or viewpoints. Recognition depends on the person. It never authorizes a departure on its own. The entire route can be played without it.

## How the signal travels

- [controller/session.mjs](controller/session.mjs) creates the native SmartSpectra session only after consent. [controller/signal.mjs](controller/signal.mjs) decodes the SDK's protobuf messages and reads stable expression confidence. `HAPPY` is a switch input. `SURPRISE` is an optional second control. The game makes no inference about mood or health.
- [server.mjs](server.mjs) binds to `127.0.0.1`. One same-origin POST streams transient control values to the game over a local connection. The server never serves the key, the controller files or a directory listing.
- [src/gesture.js](src/gesture.js) learns a comfortable range, holds the current track during an activation, rejects stale input and requires release. Signal gaps over 520 ms disarm the control. [src/main.js](src/main.js) connects that control to the same route actions used by a switch.
- [src/railway.js](src/railway.js) models routes as station and remaining deliveries. The hint and shortest-route solver respect closed tracks. [src/world.js](src/world.js) draws the scene. [src/ride.js](src/ride.js) positions engine and carriage along the track, with views checked against scenery in [src/clearance.js](src/clearance.js).

## Consent and data handling

Camera control is optional. Starting the launcher, entering the key or opening a page does not turn on the camera. The native SDK processes camera frames. The game UI receives temporary control scores, tracking status and optional blink events. It never receives a camera preview. It writes no frames, signal history, face template or calibration profile to disk. Stop, hide or close the tab to clear the session. A session also ends after 12 minutes, with an earlier timeout for missing input.

The launcher keeps the key in process memory. Clear your clipboard after pasting if appropriate. The optional developer server (`npm start`) also understands `SMARTSPECTRA_API_KEY` from the environment or a local `.env`. A file you create persists until you delete it. Never commit a key. Browser-local preferences such as language, sound and scan speed remain until site data is cleared.

The SDK connects to Presage for authentication and service. [SDK telemetry](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy) is explicitly disabled with `enableTelemetry: false`. Presage governs its own account and service records. The game has no analytics backend and sends no camera data or game input to an AI service.

Two optional recording modes have their own local consent flow. Their initial key field posts only to the one-use loopback origin. That page has no recorder, screen capture permission or camera access. Neither mode records microphone or system audio.

- `Prueba-ligera.cmd` or `npm run record:panel` records the 960 × 540 control canvas, including the visible percentages, prompts and actions, after the user explicitly agrees. Esc, hiding the tab, completing the three actions or a 90-second limit ends the test. The WebM stays in memory until the user chooses to download it, starts again or closes the page.
- `Grabar-demo.cmd` or `npm run record:tab` adds **Record this tab** for desktop Chrome. A separate share prompt and handle check restrict recording to the current game tab, including any visible indicators. Press R or wait up to two minutes to download a WebM. Camera start and stop are separate from tab recording.

There is no automatic upload. Delete any downloaded clips yourself. Normal play creates no videos. If you choose to publish a demo, check what is visible and remember that removing the local file will not delete copies you shared.

## Verification and credits

`npm test` runs the logic, privacy, route and controller checks. The vendor-codec test uses fixtures and a stub transport and skips when the SDK is absent. To run the browser suite, build the game and set `CHROMIUM_BIN` to a compatible Chromium executable or install Chromium for your Playwright version. Then run `npm run test:browser`. Set `VIA_SOFTWARE=1` for an isolated software-rendered test if required.

The suite plays the five routes, tests alternate viewpoints and checks the input paths using fixture workers. The lightweight recorder test verifies a WebM in memory, discards it and never writes or exports a recording. None of these tests start real camera hardware. The actual video demonstration was captured separately.

The train, scenery, animals, stamps and interface were built in code. Music and sound effects are synthesized with Web Audio. OpenAI Codex assisted with design, implementation, tests and documentation. Rendering uses [Three.js](https://threejs.org/). Embedded typefaces are Fraunces, DM Sans and Barlow Condensed from Fontsource. The standalone build includes their license notices. The optional SmartSpectra SDK is installed separately under Presage's terms.
