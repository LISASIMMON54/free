# Mini Render-like control-plane (prototype)

This repository is a minimal control-plane scaffold for a Render-like hosting platform. It's intended as an MVP prototype to run on Railway.

Features included:
- Express API with `/health`, `/webhook` and `/projects` endpoints
- PostgreSQL helper and simple migration SQL

Quick start (locally):

1. Copy `.env.example` to `.env` and set `DATABASE_URL`.
2. Run migrations: `psql $DATABASE_URL -f migrations/init.sql`
3. Install dependencies: `npm install`
4. Start: `npm run dev`

Auth & API notes:
- POST /signup { email, password } → { user, token }
- POST /login { email, password } → { user, token }
- GET /projects (Authorization: Bearer <token>) → list user's projects
- POST /projects { name, repo } (Authorization: Bearer <token>) → create project owned by user

Database migrations create `users`, `projects` and `webhooks` tables. Make sure to run the migration before starting the server.


Deploying to Render.com
This project can be deployed on Render using the included `render.yaml` or directly from the Render dashboard.

Quick steps (recommended):
1. Push this repository to GitHub (if not already).
2. Go to https://dashboard.render.com and create a new Web Service.
	- Connect your GitHub repo and select the repository.
	- Choose "Docker" or let Render build from the `Dockerfile` (we included one).
	- After creation, Render provides a `DATABASE_URL` for the database.
4. In the Web Service's Environment settings, add the following environment variables:
	- `JWT_SECRET` = (a long random string)
	- `NODE_ENV` = production
5. Deploy the service. Render will build the Docker image and start your service.

Running migrations on Render database
---------------------------------
Render doesn't automatically run arbitrary SQL for you. To apply the SQL migration in `migrations/init.sql`:

- Option A (recommended): Open the Render PostgreSQL dashboard, click "Connect" to copy the DATABASE_URL, and run the SQL from your local machine:

```powershell
# set the env var locally (PowerShell)
$env:DATABASE_URL = 'postgres://user:pass@host:5432/dbname'
psql $env:DATABASE_URL -f migrations/init.sql
- Option B: Use the SQL editor in the Render dashboard for the PostgreSQL instance and paste the contents of `migrations/init.sql` and execute.

Option C: Run the migrations using the included Node migration script
---------------------------------------------------------------
This repo includes a small migration runner that executes `migrations/init.sql`
using the same Postgres connection string (`DATABASE_URL`) used by the app.

Locally (after setting `DATABASE_URL`):
```powershell
# set DATABASE_URL in your shell (PowerShell)
$env:DATABASE_URL = 'postgres://user:pass@host:5432/dbname'
# then run
npm install
npm run migrate
```

On Render (recommended approach):
- Deploy the Web Service from this repo.
- In the Render dashboard, open your service and use the "Shell" (Console) or
	"Run a command" feature to run: `npm run migrate` — this will execute the
	migration against the `DATABASE_URL` configured for the service.

Note: We also included a commented example job in `render.yaml` that shows how
most reliable place to run one-off commands for initial migrations.

- GET /health
- POST /signup { email, password } → returns token
- POST /login { email, password } → returns token
- Use token to call GET /projects and POST /projects

Notes and best practices
---------------------------------
- For CI-driven builds, you can use GitHub Actions to build/push images to a registry and point Render to a private image.
- If you expect many apps and high scale, consider deploying runtime clusters (k8s) for user apps later; Render is fine for early MVPs.
Continuous Integration (GitHub Actions)
-------------------------------------
This repository includes a GitHub Actions workflow at `.github/workflows/ci.yml` which:
- Builds the Docker image using the repository `Dockerfile`.
- Pushes to GitHub Container Registry (GHCR) by default as `ghcr.io/<owner>/mini-render-clone:latest`.
- Optionally pushes to Docker Hub if you set `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` as repository secrets.
- Optionally triggers a Render deploy hook if you set `RENDER_DEPLOY_HOOK` as a secret.

Required / optional repository secrets for the workflow
- `GITHUB_TOKEN` (provided automatically by GitHub; used for GHCR pushes).  
- `DOCKERHUB_USERNAME` (optional)  
- `DOCKERHUB_TOKEN` (optional) — Docker Hub access token or password.  
- `RENDER_DEPLOY_HOOK` (optional) — if you'd like the workflow to notify Render to deploy after pushing an image. Use a Deploy Hook URL from the Render dashboard.

- If you want Render to deploy images you push via CI, set the Web Service to use a Private Image and provide the image path (e.g. `ghcr.io/<owner>/mini-render-clone:latest`) and credentials. Then create a Deploy Hook in Render and add it to repository secrets as `RENDER_DEPLOY_HOOK` so the workflow can call it after pushing.

