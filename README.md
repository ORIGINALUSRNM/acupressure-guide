# Meridian

Run `npm ci` and `npm run dev`. Open http://localhost:3000.

Run `npm test` for data and matching tests. With the server running, use `npx playwright install chromium` and `npm run e2e`. Build with `npm run build`.

The atlas displays 12 primary channels from [Acu361](https://github.com/Elwyn921/Acu361) by Yuyue Zhang, Timothy G Reese, Yang He and Michael Zhu. The viewer colors paths and smooths pelvic detail. The Acu361 data and our adaptations are licensed under [CC BY-SA 4.0](LICENSE-DATA). See [anatomy credits and changes](public/ATTRIBUTIONS.md).

Educational only. WHO-based positions and original location summaries have not been checked point by point against Deadman. Browse 35 guides locally by concern, category or point code. Each includes a source, comfort measures and precautions. Point order is for navigation. Some guides use a subset of the source points available in the atlas.

The Reference view uses the source data. Male and Female are fitted teaching models with estimated locations. To regenerate their GLB and JSON files, enable MPFB 2.0.18 in Blender 5.3.1 and run `blender --background --offline-mode --python-exit-code 1 --python scripts/models.py`.

## Optional OpenAI matching

Set `OPENAI_API_KEY` in the ignored `.env.local` or your host's server secrets and restart Next.js. Keep it out of client code. With no key, search stays local. AI matching is opt-in and sends free text to OpenAI. Direct guide names, quick picks and flagged safety terms stay local. See [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data).

GPT-6 Luna selects IDs from [the recipe library](app/recipes.json). The server sets `store: false`, limits input to 400 characters and output to 128 tokens, and logs token counts. No retries. Provider failures fall back to keywords.

Use a dedicated project and [enable a hard spending limit](https://help.openai.com/en/articles/9186755-managing-your-work-in-the-api-platform-with-projects). The local limits of 10 requests per minute and 100 per UTC day are shared per process and reset on restart. For a public deployment, rate-limit `/api/match` at the host across replicas.
