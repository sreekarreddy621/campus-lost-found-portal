# Test results — 28 November 2026

The first five rows record actual local runs on 28 November. The production smoke checks at the end were performed on 29 November.

| Check | Environment | Result |
|---|---|---|
| API smoke suite | Local MongoDB validation database; GridFS mode | 38 checks passed. This included registration/login, listing create/update/search/filter, image upload and retrieval, claim submission/approval/rejection, role restrictions and admin routes. |
| Postman collection via Newman | Separate local MongoDB validation database | 16 requests, 21 assertions, 0 failures. |
| Postman collection via official Postman CLI v1.95.0 | Separate local MongoDB database; local Express server on port 5123 | 16 requests, 21 assertions, 0 failures; 2.8 seconds total, 88 ms average response. The health, registration/login, item CRUD, search, claim approval, validation, and student/admin access checks passed. |
| Local seed script | Isolated local MongoDB database | Seeded and verified 10 sample items. The isolated test database was removed after the Postman run. |
| Browser checks | Local Express server in Edge, desktop and 390px mobile viewports | 13 checks passed for asset loading, responsive layout, login/register modes, report form, admin dashboard and console/network errors. |

Temporary local validation databases were removed after the runs. The Render build and production smoke checks are recorded separately below.

The Newman CLI reported deprecation warnings for transitive packages and Node APIs. The Postman CLI passed but warned that its default user-profile log directory is not writable in this execution environment; the run itself exited successfully. The project dependency audit should be rerun before submission.

## Production smoke checks — 29 November 2026

| Check | Result |
|---|---|
| Render deployment | Commit `ecd3eab` built successfully and is live. |
| Public homepage | HTTP 200. |
| `GET /api/health` | HTTP 200 with the API success response. |
| Administrator login | Successful; the response identified the `admin` role. |
| Protected `GET /api/auth/me` | HTTP 200 and returned the `admin` role. |
| Production data writes | No sample listings, claims, or uploads were created. The administrator account was created by the guarded setup script. |

These production checks cover reachability and administrator authentication. They do not verify production listing CRUD, claims, image uploads, or search/filter behavior.
