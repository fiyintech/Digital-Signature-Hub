---
name: Duplicate workflow port conflict
description: SignOut has two API server workflows that both try to bind port 8080, crashing the real server.
---

## Rule
If the API server stops responding, check for a duplicate "API Server" workflow (legacy, with `PORT=8080 pnpm --filter @workspace/api-server run dev`). Remove it — the correct workflow is `artifacts/api-server: API Server` (no PORT prefix, managed by the artifact system).

**Why:** An old manually-created workflow was not cleaned up when the artifact workflow was set up. Both race for port 8080 on startup; whichever wins causes the other to fail with EADDRINUSE, and Replit may then kill the winner too.

**How to apply:** Run `listWorkflows()` whenever the API server shows FAILED. If two workflows serve the API, remove the non-artifact one with `removeWorkflow({ name: "API Server" })`, then restart `artifacts/api-server: API Server`.
