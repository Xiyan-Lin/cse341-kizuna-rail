# W04 local verification

Use Node.js 24 as in W03. Fetch the feature branch, npm install, npm run swagger, npm run lint, npm run test:catalog, npm test. Dependency installation and tests are pending on the student's PC.

Set PORT=3100, NODE_ENV=development, MONGODB_DB_NAME=kizuna-rail-w04-makeup (new isolated database), SESSION_SECRET to a fresh random value, and retain the valid Atlas URI and optional DNS setting. Only run npm run db:import on the isolated database: it clears starter collections and confirmations. npm run db:roles seeds roles without clearing data.

To provision an admin, temporarily set ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD and optionally ADMIN_DISPLAY_NAME in the PowerShell process environment, run npm run db:admin, then remove the variables. Never commit secrets. Start npm run dev. Use private windows or separate profiles to test guest, customer and admin; open /register, /login, /account, /admin, /api/account, /api/admin/status, /api-docs/. Verify logout. Swagger uses the same browser session cookie. Keep passwords and cookies out of recording. Commit package-lock.json and swagger.json after successful tests; send actual results and video URL to update the PR. Production deployment requires HTTPS, correct trusted proxy and separate secrets; no public deployment has been verified.
