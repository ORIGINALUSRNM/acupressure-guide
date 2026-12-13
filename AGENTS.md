# Acupressure Project

## Business Requirements

- An MVP of an Acupressure app for users that teaches shows them the main meridians and acupressure points and tells them what points to massage for a given condition that they type in
- The user should be able to enter the complaint or issue they have and the app will figure out a set of acupressur points as a prescription.
- The app hows a beauituflly rendered human body that moves in 3-D and shows all 12 meridians.
- Each meridian can be highlighted by selecting which one the user looks at while they others faded.
- All points show on the meridians as well with the option to zoom in. Each point has an info button that explains how to locate.
- Acupressure points should align with the traditional acupuncture points as outlined in the Deadman book.

## Technical Details

- Implemented as a modern NextJS app, client rendered
- Use Three.js for the 3-D modeling and images.
- Use popular libraries
- As simple as possible but with an elegant UI

## Color Scheme

- Create a color palatte from the colors you find in the image.png image in this directory

## Strategy

1. Write plan with success criteria for each phase to be checked off. Include project scaffolding, including .gitignore, and rigorous unit testing.
2. Execute the plan ensuring all critiera are met
3. Carry out extensive integration testing with Playwright or similar, fixing defects
4. Only complete when the MVP is finished and tested, with the server running and ready for the user

## Coding standards

1. Use latest versions of libraries and idiomatic approaches as of today
2. Keep it simple - NEVER over-engineer, ALWAYS simplify, NO unnecessary defensive programming. No extra features - focus on simplicity.
3. Be concise. Keep README minimal. IMPORTANT: no emojis ever

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
