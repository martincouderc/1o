# 1o

Dunder Mifflin, as a small monorepo on the 1o Supabase project.

- `supabase/` — database migrations
- `apps/dashboard` — internal ledger
- `apps/mcp` — MCP server for the same company data, including stock checks and order updates
- `packages/company` — shared company queries

An order moves from new to paid one status at a time. Who can advance it, and when stock is reserved or leaves the shelf, is in [docs/orders.md](docs/orders.md). The words for each status are in [GLOSSARY.md](GLOSSARY.md).

Copy `.env.example` to `.env` and set the project URL and the Supabase secret key. Those stay on the server. They are not sent to the browser.

```bash
pnpm dev
```

The dashboard runs at http://localhost:3000. Cursor picks up the MCP server from `.cursor/mcp.json` as `dunder-mifflin`.
