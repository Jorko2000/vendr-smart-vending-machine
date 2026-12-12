# VENDR — Render deployment guide

This patch adapts the existing four-service Docker project for Render. It keeps local Docker Compose ports working:

- React: `http://localhost:5273`
- Angular: `http://localhost:4300`
- Spring Boot: `http://localhost:8280`
- FastAPI: `http://localhost:8101/docs`

On Render, each Docker service listens on Render's injected `PORT` (normally `10000`). For free Render web services, use the public HTTPS service URLs for service-to-service requests: Render documents that free web services can send private-network requests but cannot receive them. The Nginx frontends proxy browser API requests to the public backend URL, and Spring Boot calls the public catalogue URL.

## Before deployment

1. Merge these files into the root of your existing VENDR repository, replacing only the matching paths.
2. Keep the rest of the project unchanged.
3. Commit and push the changes to the GitHub `main` branch.
4. In Render, create four separate **Web Services** from the same GitHub repository. Select **Docker** as the runtime for each one and choose the **Free** plan if you accept cold starts.
5. Put all four services in the same Render region (Frankfurt is a reasonable choice for Bulgaria).

## Create the services in this order

### 1. Catalogue API

- New + → Web Service → select the VENDR GitHub repository.
- Name: `vendr-catalog`
- Runtime: Docker
- Root Directory: `catalog-mock`
- Dockerfile Path: `Dockerfile` (or `./Dockerfile`, as accepted by the form)
- Plan: Free
- Health Check Path: `/catalog/health`
- Deploy.
- After deploy, open the service's public `onrender.com` URL and confirm `/catalog/health` returns JSON with `status: UP`.
- Save the public base URL, e.g. `https://YOUR-CATALOG.onrender.com` (do not add `/docs`).

### 2. Java Spring Boot API

- Create another Web Service from the same repository.
- Name: `vendr-backend`
- Runtime: Docker
- Root Directory: `backend`
- Dockerfile Path: `Dockerfile`
- Plan: Free
- Health Check Path: `/actuator/health`
- Add environment variable:
  - `CATALOG_API_URL` = the catalogue public base URL saved above, e.g. `https://YOUR-CATALOG.onrender.com`
- Do not set `SERVER_PORT`; Render provides `PORT` and `application.yml` now reads it.
- Deploy.
- Save the public backend base URL, e.g. `https://YOUR-BACKEND.onrender.com`.

### 3. React customer application

- Create another Web Service from the same repository.
- Name: `vendr-frontend`
- Runtime: Docker
- Root Directory: `frontend`
- Dockerfile Path: `Dockerfile`
- Plan: Free
- Health Check Path: `/`
- Add environment variables:
  - `BACKEND_URL` = `https://YOUR-BACKEND.onrender.com` (full URL, no trailing slash)
  - `ADMIN_APP_URL` = temporary value `https://example.com` until the Angular URL is available
- Deploy.
- Save its public URL, e.g. `https://YOUR-FRONTEND.onrender.com`.

### 4. Angular operations dashboard

- Create another Web Service from the same repository.
- Name: `vendr-admin`
- Runtime: Docker
- Root Directory: `admin`
- Dockerfile Path: `Dockerfile`
- Plan: Free
- Health Check Path: `/`
- Add environment variables:
  - `BACKEND_URL` = `https://YOUR-BACKEND.onrender.com` (full URL, no trailing slash)
  - `CUSTOMER_APP_URL` = the React public URL saved above, e.g. `https://YOUR-FRONTEND.onrender.com`
- Deploy.
- Save its public URL.

### 5. Finish the React-to-Angular link

- Open the React service → Environment.
- Set `ADMIN_APP_URL` to the actual Angular public URL, e.g. `https://YOUR-ADMIN.onrender.com`.
- Save and redeploy.

## Final public links

Use the actual URLs shown in each Render service dashboard:

- Customer app: `https://YOUR-FRONTEND.onrender.com`
- Operations dashboard: `https://YOUR-ADMIN.onrender.com`
- Spring Boot Swagger: `https://YOUR-BACKEND.onrender.com/swagger-ui.html`
- Spring Boot health: `https://YOUR-BACKEND.onrender.com/actuator/health`
- Python API docs: `https://YOUR-CATALOG.onrender.com/docs`
- Python health: `https://YOUR-CATALOG.onrender.com/catalog/health`

## Verify the end-to-end application

1. Open the React public URL in a private/incognito browser window.
2. Wait for the first load if the free service is waking up; refresh once if the initial API call times out.
3. Confirm products load from the Python-backed catalogue through Spring Boot.
4. Insert an accepted coin, buy an affordable product, verify change, and test Reset.
5. Open the Angular URL and confirm the machine telemetry loads.
6. Test both applications on a phone using mobile data.

## Free-plan availability warning

Render Free web services spin down after 15 minutes without inbound traffic and can take about a minute to wake. Free instance hours are 750 per workspace per calendar month and are shared across running Free web services. Four services can therefore use the allowance faster when all are active. The public URLs remain assigned, but cold starts and monthly usage limits mean this is not a guaranteed 24/7 production setup. Paid web services avoid idle spin-down. Check Render's current usage and pricing before upgrading.

## Important notes

- Do not upload `.env` files, API keys, passwords, or credentials to GitHub.
- The frontend and admin use Nginx to proxy `/api` requests to the backend, so browser-side API calls stay same-origin and do not require browser CORS configuration.
- The backend's catalogue connection is server-to-server over the public HTTPS catalogue URL.
- The machine state and React product edits are in memory. A backend restart resets the coin escrow/reserve state; React product CRUD is session-only as required by the challenge.
