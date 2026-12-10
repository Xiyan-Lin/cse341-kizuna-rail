# Feature Set 1 — Pagination
Issue #5. API returns data and pagination metadata. Default page 1, limit 10, max limit 50. Stable sorting by name then id. Invalid queries return 400.
Use an isolated W05 database and run db:import once, then db:demo:w05 for 18 clearly labeled demo trips (24 total with starter seeds). Demo entries are catalog fixtures; they have no separate schedules. Do not book demo entries.
Filters are temporarily disabled in this PR and restored as server filters in the next PR.
Verification: npm run swagger, npm run lint, npm run test:catalog, npm test. Check page 1 and 2, final page, invalid limit, sorting, Swagger and public trip detail. Local results pending.
