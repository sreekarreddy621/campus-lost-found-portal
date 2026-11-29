# Test results — 28 November 2026

These results were captured from actual local runs. They are not production results.

| Check | Environment | Result |
|---|---|---|
| API smoke suite | Local MongoDB validation database; GridFS mode | 38 checks passed. This included registration/login, listing create/update/search/filter, image upload and retrieval, claim submission/approval/rejection, role restrictions and admin routes. |
| Postman collection via Newman | Separate local MongoDB validation database | 16 requests, 21 assertions, 0 failures. |
| Postman collection via official Postman CLI v1.95.0 | Separate local MongoDB database; local Express server on port 5123 | 16 requests, 21 assertions, 0 failures; 2.8 seconds total, 88 ms average response. The health, registration/login, item CRUD, search, claim approval, validation, and student/admin access checks passed. |
| Local seed script | Isolated local MongoDB database | Seeded and verified 10 sample items. The isolated test database was removed after the Postman run. |
| Browser checks | Local Express server in Edge, desktop and 390px mobile viewports | 13 checks passed for asset loading, responsive layout, login/register modes, report form, admin dashboard and console/network errors. |

Temporary local validation databases were removed after the runs. GitHub and Render CLI authorization are complete, and the GitHub repository is private. The Render build succeeded, but the service failed to start because Atlas has no Render outbound CIDR entries yet. Production application tests remain pending.

The Newman CLI reported deprecation warnings for transitive packages and Node APIs. The Postman CLI passed but warned that its default user-profile log directory is not writable in this execution environment; the run itself exited successfully. The project dependency audit should be rerun before release.
