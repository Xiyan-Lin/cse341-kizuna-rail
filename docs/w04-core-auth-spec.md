## W04 Feature Set 1 — Core Authentication
Independent makeup in the existing Kizuna Rail project. Instructor approval of the independent assignment/team-activity arrangement is to be confirmed.

### Scope
Implement session-based local registration, login and logout, user/role schemas, standard role seeding, page/API authentication and role guards, and a protected admin dashboard. Add a minimal account page and read-only JSON endpoints to demonstrate guards. Preserve public W03 trip/train routes. Full booking dashboard, user/booking/trip editing and deletion belong to other feature sets.

### Data model
- roles: unique name (customer/admin).
- users: displayName, unique normalized username, unique normalized email, passwordHash (bcrypt, excluded from ordinary queries), role reference to Role.
- session: safe user ID, display name/name, username, email, role name; CSRF token. No password or hash in session or response.
- Public registration assigns customer on the server. Admin provisioning is an explicit local database operator command, not a public route.

### Routes and behavior
- GET /register and /login render forms; POST /register validates, hashes password, assigns customer and redirects to login (303); duplicate identity 409, invalid data 400.
- POST /login verifies password, regenerates session and redirects to /account or /admin (303); invalid credentials 401.
- POST /logout destroys session and redirects to /login (303). Forms require a session CSRF token (403 for invalid token).
- GET /account requires login; GET /admin requires admin; signed-out page requests redirect to /login and signed-in wrong role receives HTML 403.
- GET /api/account: 200 safe user JSON or 401 JSON. GET /api/admin/status: 200 JSON for admin, 401 signed out, 403 wrong role.
- Document new API routes and cookie security scheme in Swagger.

### Configuration
SESSION_SECRET from environment; bcrypt and express-session; production session store using MongoDB, secure cookies over HTTPS and explicit proxy setting. Preserve existing optional DNS override. Import seeds standard roles; separate non-destructive role seed command. Use isolated W04 database; never commit .env.

### Test plan
- [ ] npm install; npm run swagger; npm run lint; npm run test:catalog; npm test.
- [ ] Confirm role seed and registration, hash storage, duplicates, invalid input and no public role escalation.
- [ ] Guest page redirects, API 401; customer login, account access, admin page/API 403; admin login and dashboard/API 200.
- [ ] Logout invalidates session; invalid credentials and CSRF rejected; existing Trips/Trains regression tests pass.
- [ ] Walk-through video shows local behavior, key code and technical decision; attach video and verified results to PR.
- [ ] Share PR for review using instructor-approved coordination process.
