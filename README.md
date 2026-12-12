# 1o

Dunder Mifflin, as a small monorepo on the 1o Supabase project.

- `supabase/` — database migrations
- `apps/dashboard` — internal ledger
- `apps/mcp` — MCP server for the same company data
- `packages/company` — shared read queries

Copy `.env.example` to `.env` and set the project URL and secret key. The secret key stays on the server. It is not sent to the browser.

```bash
pnpm dev
```

The dashboard runs at http://localhost:3000. Cursor picks up the MCP server from `.cursor/mcp.json` as `dunder-mifflin`.
