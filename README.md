# Campus Lost & Found Portal

Sai University Web Technology project built with HTML, CSS, browser JavaScript, Node.js, Express, MongoDB, and Mongoose.

## Features

- Responsive CampusFind interface using a navy, teal, and white palette, with locally available system fonts and no required remote icon or font service
- Student registration, login, logout, and protected endpoints
- Lost and found listings with photo upload, keyword search, category, type, and location filters
- Similar listing alerts based on item name, category, and location
- Owner listing management and claim review; students can track their listings and claims
- Admin statistics, listing moderation, and claim review
- Password hashing, JWT authentication, role checks, rate limiting, input validation, and security headers
- Postman collection for the REST API

## Requirements

- Node.js 20 or later and npm
- MongoDB Community Server for local work, or a MongoDB Atlas database

## Run locally

1. Copy `.env.example` to `.env` and set a local `MONGODB_URI`, a random `JWT_SECRET` with at least 32 characters, and unique passwords for `ADMIN_PASSWORD` and `DEMO_PASSWORD` (at least 12 characters each).
2. Install packages with `npm install`.
3. For local sample data only, run `npm run seed`. The seed script refuses production mode and refuses remote MongoDB unless `ALLOW_REMOTE_SEED=true` is deliberately set. It creates ten sample listings only when the database has no items.
4. Start the development server with `npm run dev` (or `npm start`).
5. Open `http://localhost:5000` in a browser. Use the server URL instead of opening `public/index.html` directly so API requests work.

The HTML loads `./css/style.css` and `./js/app.js` relative to `public/index.html`. Keep those files in their current folders when moving the frontend.

For local API smoke checks, use a separate local test database with a seeded administrator, start the app, then run `npm run test:api` in another terminal with `SMOKE_TEST_BASE_URL`, `SMOKE_ADMIN_EMAIL`, and `SMOKE_ADMIN_PASSWORD` set for that local database. The script refuses non-local URLs. It creates temporary student accounts and a listing; keep it away from production data.

The seed command never prints passwords. It does not change passwords on existing accounts. Do not reuse the sample database or sample account credentials for a public deployment.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port; Render supplies this automatically |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Private signing key, at least 32 characters |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `CLIENT_URL` | Optional comma-separated allowed browser origins; same-origin requests work without it |
| `IMAGE_STORAGE` | `local` for development; `gridfs` stores production uploads in MongoDB instead of the temporary app filesystem |
| `ADMIN_EMAIL` | Email for the locally seeded administrator |
| `ADMIN_PASSWORD` | Unique local seed administrator password; never commit it |
| `DEMO_PASSWORD` | Unique local seed demo account password; never commit it |
| `ADMIN_SETUP_CONFIRM` | Must be exactly `true` for the one-time `npm run admin:create` command |
| `ALLOW_REMOTE_SEED` | Must be exactly `true` to allow deliberate remote seeding; keep `false` for normal use |

Keep `.env` private. Never paste passwords, one-time codes, tokens, or database connection strings into chat or commit them to Git.

## REST API

- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Items: `GET /api/items`, `GET /api/items/:id`, `GET /api/items/mine`, `POST /api/items/duplicates`, `POST /api/items`, `PATCH /api/items/:id`, `DELETE /api/items/:id`
- Claims: `POST /api/claims`, `GET /api/claims/mine`, `GET /api/claims/received`, `PATCH /api/claims/:id/status`
- Admin: `GET /api/admin/stats`, `GET /api/admin/items`, `PATCH /api/admin/items/:id/status`, `DELETE /api/admin/items/:id`, `GET /api/admin/claims`
- Health: `GET /api/health`

## Postman

Import `postman/Campus-Lost-Found.postman_collection.json`. Set its `baseUrl` to the local or deployed base URL. The ordered collection exercises registration, login, item CRUD, claims, invalid input, and role access. Use a test database and keep tokens private. Run the collection against a database you control, then save genuine Postman results; the collection itself is not evidence that tests passed.

## Render deployment notes

Create a Node Web Service from the Git repository using `render.yaml` (or use its `npm ci --omit=dev` build command and `npm start` start command). The blueprint selects Render's free Singapore region and checks `/api/health`. Set the private `MONGODB_URI` and `ADMIN_PASSWORD` values in Render; Render generates `JWT_SECRET`. Do not run the sample seed on production. Create the initial admin once using `npm run admin:create` from a trusted machine with the private production `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SETUP_CONFIRM=true` set in its private environment. The command refuses to alter an existing account and does not run during service startup.

Render's free web service is intended for demos and hobby use: it sleeps after 15 minutes without traffic and can take about a minute to wake. Its local filesystem is temporary, so production uploads use Atlas GridFS. The free Atlas M0 cluster provisioned for this project has 0.5 GB of storage; avoid storing real sensitive identity documents or relying on it for a production service with uptime requirements.

For Render, set `IMAGE_STORAGE=gridfs`. Uploaded images are stored in a MongoDB GridFS bucket in the Atlas database and served through `GET /api/images/:id`, so uploads survive service restarts and redeploys without a separate image-hosting account. Local development defaults to disk storage under `uploads/`.

## Assignment report

Use the official Sai University brief and report template to finish the report. Include actual app screenshots and test evidence only after capturing them. Add an accurate AI-use disclosure and make sure you can explain the implementation in your viva.
