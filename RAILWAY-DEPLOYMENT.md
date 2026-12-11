# VENDR — Railway deployment quick guide

GitHub stores the source code; it does not keep the applications running. Deploy the four Docker services to Railway to get public HTTPS links that open from phones and other computers.

## Required services

Create one Railway service per project folder, all in the same Railway project/environment and connected to the same GitHub repository:

| Service name | Root directory | Container port |
|---|---|---:|
| `catalog-mock` | `/catalog-mock` | `8001` |
| `backend` | `/backend` | `8080` |
| `frontend` | `/frontend` | `80` |
| `admin` | `/admin` | `80` |

Use the Dockerfile found in each root directory. Railway monorepo instructions: https://docs.railway.com/deployments/monorepo

## Service variables

`backend`:

```text
SERVER_PORT=8080
CATALOG_API_URL=http://catalog-mock.railway.internal:8001
```

`frontend`:

```text
BACKEND_HOST=backend.railway.internal
ADMIN_APP_URL=https://YOUR-ADMIN-DOMAIN
```

`admin`:

```text
BACKEND_HOST=backend.railway.internal
CUSTOMER_APP_URL=https://YOUR-FRONTEND-DOMAIN
```

`catalog-mock`: no extra variables.

The `BACKEND_HOST` variables are used by the Nginx templates to proxy `/api` and `/actuator` over Railway's private network. The runtime config files set the cross-links between React and Angular without hardcoding public domains into the JavaScript build.

## Generate public domains

Once the services deploy, generate a public domain for each service under **Settings → Networking → Public Networking → Generate Domain**. Set the target port as shown:

- frontend: `80`
- admin: `80`
- backend: `8080`
- catalog-mock: `8001`

Set health-check paths if Railway prompts for them:

- frontend: `/`
- admin: `/`
- backend: `/actuator/health`
- catalog-mock: `/catalog/health`

Then copy the admin public domain into `ADMIN_APP_URL` on frontend; copy the frontend public domain into `CUSTOMER_APP_URL` on admin. Deploy both frontend services again.

## Public links to send to DXC

- Customer app: `https://YOUR-FRONTEND-DOMAIN`
- Operations dashboard: `https://YOUR-ADMIN-DOMAIN`
- Swagger: `https://YOUR-BACKEND-DOMAIN/swagger-ui.html`
- Mock catalogue docs: `https://YOUR-CATALOG-DOMAIN/docs`

## Availability and cost

Railway Free currently permits up to three services and sleeps services when idle. VENDR has four services. For always-on deployment, use a paid persistent-service plan. Railway Hobby is listed at US$5/month with US$5 usage included; usage above that is billed additionally. Set a usage alert and a hard limit you can afford; reaching a hard limit stops workloads. Check the current plan and pricing before enabling billing.

No hosting provider can promise 100% uninterrupted availability. A paid always-on plan avoids free-tier idle sleep, but provider incidents, deployments and billing limits can still cause downtime.
