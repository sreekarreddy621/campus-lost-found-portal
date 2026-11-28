# Test results — 28 November 2026

These results were captured from actual local runs. They are not production results.

| Check | Environment | Result |
|---|---|---|
| API smoke suite | Local MongoDB validation database; GridFS mode | 38 checks passed. This included registration/login, listing create/update/search/filter, image upload and retrieval, claim submission/approval/rejection, role restrictions and admin routes. |
| Postman collection via Newman | Separate local MongoDB validation database | 16 requests, 21 assertions, 0 failures. |
| Browser checks | Local Express server in Edge, desktop and 390px mobile viewports | 13 checks passed for asset loading, responsive layout, login/register modes, report form, admin dashboard and console/network errors. |

Temporary local validation databases were removed after the runs. Atlas and Render have not yet been used for application tests; live verification remains pending until the GitHub and Render CLI authorizations are complete and the service is deployed.

The Newman CLI reported deprecation warnings for transitive packages and Node APIs. The project dependency audit should be rerun before release.
