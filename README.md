# NEON MONOPOLY
Server-authoritative multiplayer Monopoly. React+Vite+Tailwind+Framer Motion+Zustand / Node+Express+Socket.IO / PostgreSQL.

## Local
1. `cp .env.example .env` and set DATABASE_URL, SESSION_SECRET
2. `npm install && npm run migrate`
3. `npm run dev:server` and `npm run dev:client`

## Railway
New project -> deploy repo -> add PostgreSQL -> set SESSION_SECRET, CLIENT_ORIGIN. `railway.json` runs migrations on start; `/health` is the healthcheck. The server serves `client/dist`.

## Status (see TODO in code)
Done: structure, migrations, board data, secure dice, socket skeleton, design tokens, jelly motion variants.
Next: auth routes, full rules engine (rent, auctions, build, mortgage, trade, jail, bankruptcy), room CRUD, reconnection, UI screens, tests.
