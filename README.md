# EXIT-PRO-GAMING1

## Backend Cloudflare Worker (iPhone setup)

The Worker source is `worker/worker.js`. The XCloudPhone token must be stored as a Cloudflare **Secret**, never in `index.html` or GitHub.

1. Open https://dash.cloudflare.com/ and sign in.
2. Open **Workers & Pages** → **Create** → **Create Worker**.
3. Name it `exit-auto-farm-api`, create/deploy it.
4. Open the Worker → **Edit code**. Replace the sample code with the full contents of `worker/worker.js`, then **Deploy**.
5. Open **Settings** → **Variables and Secrets**:
   - Add a **Secret** named `XCLOUD_API_TOKEN` and paste your NEW XCloudPhone API token.
   - Add a **Secret** named `DASHBOARD_KEY` and set a long, random password that you keep private. The dashboard will ask for this key when connected.
   - Add a **Variable** named `ALLOWED_ORIGIN` with value `https://ngominhtiendev1-art.github.io`.
6. Save and deploy.

Use a new XCloudPhone token with **Read & write** scope for starting/cancelling runs. The token previously pasted into chat should be revoked; do not reuse it.

### Backend routes

- `GET /api/health`
- `GET /api/me`
- `GET /api/sessions`
- `GET /api/flows`
- `GET /api/runs`
- `POST /api/run` forwards the JSON body to XCloudPhone's `POST /renters/auto-flow-runs`.
- `POST /api/cancel/{runId}`

The run request body must match the current XCloudPhone renter API schema. Do not guess its fields. The frontend is not yet wired to a deployed Worker URL; after deployment, copy the Worker URL for the next integration step.
