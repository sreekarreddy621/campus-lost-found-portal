# Project status

Last updated: 2026-11-29

## Completed in this workspace

- Reviewed the Express, Mongoose, browser UI, seed/admin utilities and Postman collection.
- Added duplicate-item checks, owner claim review, student listing actions and admin listing moderation.
- Added input validation, safe search matching, same-origin CORS handling, security headers and request limits.
- Fixed the page asset paths and replaced the starter styling with a responsive navy, white and teal design.
- Added setup, API and Render deployment documentation, architecture/workflow/database diagrams and real desktop/mobile screenshots.
- Added a one-time admin creation command and blocked remote/production seeding by default.
- Added `render.yaml` for a free Singapore Node web service with `/api/health` checks, production settings and private secret placeholders.
- Added production GridFS image storage in Atlas; local development continues to use the `uploads/` directory.
- Created a free Atlas M0 cluster in Singapore and a database user scoped to `readWrite` on `campus_lost_found`. The connection URI remains in encrypted temporary storage and is not in the project.
- Installed the official Atlas, Render and GitHub CLIs. Atlas and Render are authenticated, and GitHub device authorization is complete.
- Prepared a 22-page HTML project report and draft PDF. Personal details and authentic student/faculty signatures remain for the student to complete.

## Checks actually run

- `node --check` passed for the server and changed route/storage modules.
- The app ran against an isolated local MongoDB database in GridFS mode. `npm run test:api` passed all 38 checks, including registration/login, item creation/search/filtering, uploaded image retrieval, claim approval/rejection, access control, and admin routes.
- Newman ran the Postman collection against an isolated local database: 16 requests, 21 assertions, 0 failures. Newman emitted deprecation warnings from transitive dependencies; the run passed.
- Earlier browser checks verified the responsive home page, login/register modal, report form, admin dashboard, CSS/JS loading and no console/network errors.
- The temporary local validation databases were removed after their tests. No sample records have been seeded into Atlas.
- `npm audit` reported 0 vulnerabilities in the current dependency tree.

## Deployment state

- Atlas project `CampusFind` and free M0 cluster `campusfind-m0` in Singapore: active.
- Atlas access list for the cluster includes the two Render Singapore egress CIDRs: `74.220.52.0/24` and `74.220.60.0/24`. The temporary local-machine entry used for admin bootstrap was removed.
- The initial administrator was created with the guarded `npm run admin:create` command. Admin sign-in and protected `GET /api/auth/me` returned the `admin` role.
- GitHub commit `ecd3eab` (`docs: prepare CampusFind project report and status`) was pushed to the private repository.
- Render service `campusfind` is live at `https://campusfind-hinj.onrender.com`; the first successful production deployment used application commit `ecd3eab` on 2026-11-29.
- The production homepage and `/api/health` both returned HTTP 200. The deployment build completed successfully.
- Production listing CRUD, claims, image upload, and search/filter workflows have not been exercised. No demo listings were added to Atlas.
- The local seed script verified ten sample listings in an isolated local database; that test database was removed afterward.
- The report remains a draft until the student/faculty details and genuine signatures are completed.

## Remaining work

1. Complete production listing, claim, image-upload, and search/filter checks with a dedicated demo account if required for the viva; do not use real personal reports as test data.
2. Fill in student and faculty details, obtain authentic signatures, and review the draft PDF against the prescribed university template.
3. Attach genuine Postman evidence and the deployed URL to the Google Classroom submission.
