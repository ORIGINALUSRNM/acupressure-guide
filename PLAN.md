# Acupressure guide

- [x] Scaffold Next.js, TypeScript, Three.js, test scripts and .gitignore. Use the alpine blue, cloud white and meadow green palette from image.png.
- [x] Check sources and usage rights. Map all 12 channels, point codes and location instructions. Record any limits to Deadman verification.
- [x] Build a responsive client atlas. Rotate and zoom the body, isolate channels, inspect points and match typed complaints to safe educational guidance.
- [x] Run unit tests for data completeness, geometry and symptom matching. Pass type checks and production build.
- [x] Exercise desktop and mobile workflows in Playwright, inspect rendering, fix defects and leave a verified server running.

## Outstanding source check

- [ ] Compare all 309 codes and location notes with Deadman’s A Manual of Acupuncture. No licensed copy was available in the workspace. The current positions use Acu361 v1.0.1 based on WHO locations.

## Verification

28 unit tests and 13 Chromium workflows passed, including a mobile viewport. TypeScript and the production build passed. Browser tests cover the 12 directories, direct 3D selection, rotation, zoom, side switching, point filtering, help, symptom matches and safety fallbacks.

## Male and female atlas

- [x] Review and install the two skills, verify Blender and MPFB locally without MCP.
- [x] Generate two adult teaching mannequins with shared topology, reproducible exports and credits.
- [x] Transfer 618 sites and paths to each variant. Check geometry and distinguish estimates from source locations.
- [x] Add a model switch, retain the original and verify selection, rotation and zoom on desktop and mobile.
- [x] Pass unit tests, browser tests and production build, and check the local server.

The tests compare all 618 sites and 10,322 path samples per variant with the exported surface. Both variants still require anatomical review.

## Frosted glass

- [x] Apply a shared glass finish, sculpting light and contact shadow without changing geometry.
- [x] Illuminate paths, shade points and add an accessible selection pulse.
- [x] Inspect desktop and mobile renders and verify models, controls, tests, build and server.

## Hybrid guide lookup

- [x] Keep recipes, sources and point selections local. Constrain OpenAI to known guide IDs.
- [x] Offer opt-in server-side interpretation with request limits, local safety checks and fallback.
- [x] Verify API responses with mocks, browser flows, build and server. Record live-test availability.

Automated tests use mocked OpenAI responses. A separate live lookup with synthetic input returned both stress and sleep (131 input tokens, 51 output tokens).

- [x] Expand the five starter guides to 35 sourced guides, with suggested navigation order and precautions.

## Recipe expansion

- [x] Check sources and expand to 30–50 guides with explicit limitations and separate entries for erectile dysfunction and low libido.
- [x] Add accessible browsing, ordered point steps, safety notes and local and AI matching.
- [x] Test all guides, mixed concerns, safety overrides, browser navigation and the production build.

## Guided recipes

- [x] Step through each multi-point recipe in its own order and focus the 3D viewer.
- [x] Verify previous, next, side switching, exit, finish and single-point behavior on desktop and mobile.

## Bilateral walkthrough

- [x] Visit every recipe point on the left, then the right, including single-point guides. Explain the suggested order.
- [x] Verify both passes for all recipes, desktop and mobile navigation, type checks and production build.

## Prototype disclaimer

- [x] Show the validation limits and practitioner guidance before search and above recommendations.
- [x] Check desktop and mobile visibility, unit tests, TypeScript and production build.
