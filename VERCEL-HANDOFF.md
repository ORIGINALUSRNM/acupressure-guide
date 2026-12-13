# Acupressure Guide deployment handoff

Resume at **step 5, GitHub Actions**. The user completed steps 1–4, including the GitHub branch ruleset. This note is local and may be untracked. Read AGENTS.md and README.md and check `git status -sb` before editing. Keep the note when switching branches.

## Current state

- Project root is `~/projects/acupressure-guide`. At handoff, `main` tracked `origin/main` at `9b124b8`. The working tree was clean before this note. No CI workflow exists yet.
- Goal is automatic production deployment only after updates to protected `main` through merged PRs. No previews or deployments for other Git branches. Keep the existing `vercel.json` rules that disable `**` and enable `main`. Verify them with a slash-containing branch after import.
- Next.js 16, Node 24, npm, Three.js, local GLBs and 35 recipe guides. No database. The server route `/api/match` optionally calls OpenAI. Local search works without a key. Never expose the key. `.env.local` is ignored and untracked. Local development usually runs on port 3000.
- Last local checks passed with 28 unit tests, 13 Playwright workflows and a production build. Three browser selectors were fixed and rerun. Recheck on Linux CI. PLAN.md tracks remaining clinical and source review.

## Remaining steps

5. [ ] **GitHub Actions.** Start a branch such as `ci/github-actions` from up-to-date main. Add `.github/workflows/ci.yml` for pull requests targeting main with read-only contents access, a stable job name and no API secrets. On Ubuntu with Node 24 run `npm ci`, `npm test`, `npm run build`, `npx tsc --noEmit` and `npx playwright install --with-deps chromium`. Start the built server, wait for readiness, then run `npm run e2e`. Playwright uses `TEST_URL` or `http://127.0.0.1:3000` and does not start a server itself. Use port 3100 for a local production smoke test if 3000 is busy. Test locally, then arrange the PR. After a successful GitHub run, add the actual check name to the existing main ruleset and verify it blocks failing PRs.
6. [ ] **Vercel account.** Sign in with GitHub. Use Hobby for the personal noncommercial project if eligible. Grant access only to this repository.
7. [ ] **Import.** Select the GitHub repository, Next.js framework, repository root, Node 24 if available and default build settings. Confirm main is the production branch. Importing can launch the first public deployment, so review readiness first.
8. [ ] **Production secrets.** Configure a separate OpenAI project key as `OPENAI_API_KEY` for Production only. Enter it directly in Vercel. Keep AI disabled until cost controls are ready. Redeploy after changing production variables.
9. [ ] **Deploy.** Verify Production branch tracking is main, automatic production domain assignment is enabled and there are no separate staging rules. Check the public URL and record it.
10. [ ] **Protection.** Before exposing paid matching, configure a Vercel firewall rule for POST `/api/match` (suggested starting limit 5/minute/IP). Set OpenAI alerts and a proposed $5 monthly enforced spend limit where available. In-memory limits reset per instance. Before public release review privacy disclosures, medical disclaimers, licensing, source accuracy and secret exclusion.
11. [ ] **Acceptance.** Push a test feature branch, open and update a PR. Verify CI runs and Vercel creates no preview. Verify closing without merging does not deploy. Merge an approved passing change into main and confirm one successful production deployment. Test all models, guided navigation, mobile, local search, and AI availability. Use only synthetic text for any authorized paid test. Record production URL and rollback procedure.

This handoff records the plan. No CI setup, push, merge, Vercel import or deployment was performed during the handoff.
