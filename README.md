# nest

Nest Group site (Next.js 16). Georgian at `/`, English at `/en`.

## Admin panel

`/admin` edits all site copy (both languages), projects, contact details, partner and client logos, and photos.

- Copy is stored in Postgres (`site_content`: one JSON row each for `ka`, `en`, `shared`). Until a section is saved,
  the site shows the defaults in `src/content`, which are also the seed and the shape saved data must match.
- Uploaded photos are stored in Postgres (`media`) and served from `/media/<id>`.
- Tables are created automatically on first use.
- One admin account from env: `ADMIN_USERNAME` (default `admin`), `ADMIN_PASSWORD`, `AUTH_SECRET`.

## Run locally

```bash
cp .env.example .env.local   # fill in the values
pnpm install
pnpm dev
```

## Deploy (Railway)

Project `nest-group`: a `Postgres` service and a `web` service built from this repo (`pnpm build`, `pnpm start`).
`web` variables: `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `AUTH_SECRET`.
