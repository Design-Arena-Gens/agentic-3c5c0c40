# VelocitySphere IT Service Management Platform

A dual-container, production-ready reference implementation that demonstrates how to orchestrate a professional IT Service Management (ITSM) experience for small businesses and enterprises. The solution combines a responsive HTML/CSS/ES6 frontend with an Express.js backend, packaged as independent Docker services and delivered through a multi-stage GitLab CI/CD pipeline.

---

## 1. Executive Overview
- **Purpose**: Showcase an enterprise-grade ITSM dashboard with service, client, booking, analytics, and authentication flows.
- **Audience**: Newcomers gain a guided setup path; practitioners receive structured automation; stakeholders see deployment readiness.
- **Deliverables**: Complete source, Dockerfiles, GitLab pipeline, deployment scripts, and operational documentation.

---

## 2. Architecture at a Glance
- **Frontend (`frontend/`)**: Static single-page experience served by `http-server`; consumes backend REST endpoints.
- **Backend (`backend/`)**: Express API exposing CRUD for services, clients, bookings, reports, and simple auth, backed by in-memory data stores for demo purposes.
- **Containers**: Dedicated Docker images for frontend and backend for clean separation of concerns.
- **CI/CD**: GitLab pipeline builds/pushes both images, runs quality gates, and executes staging/production deploy scripts.
- **Deployment Script (`scripts/deploy.sh`)**: Secure SSH-based promotion that reuses a shared Docker Compose file.

```
text
├── frontend/
│   ├── Dockerfile                # Image that serves the SPA via http-server
│   ├── index.html                # Responsive ITSM dashboard
│   ├── styles.css                # Modern, enterprise styling
│   ├── app.js                    # ES6 logic & API integration
│   └── package.json              # Frontend tooling (linting + server)
├── backend/
│   ├── Dockerfile                # Express API container
│   ├── package.json              # API + test dependencies
│   ├── server.js                 # Application bootstrap
│   ├── routes/                   # Feature routers (services, clients, etc.)
│   ├── data/inMemoryStore.js     # Demo data & helper utilities
│   └── tests/api.test.js         # Jest + Supertest smoke coverage
├── deploy/docker-compose.yml     # Shared deployment definition
├── scripts/deploy.sh             # Remote deployment helper
└── .gitlab-ci.yml                # Multi-stage GitLab pipeline
```

---

## 3. Frontend Experience (HTML/CSS/JS)
- **Dashboards**: KPI cards, custom canvas visualizations, and scheduling timeline.
- **CRUD Workflows**: Modals enable add/edit/delete for services, clients, and bookings.
- **Analytics**: Report tiles surface SLA and automation metrics.
- **Authentication**: Register & login forms update UI state (demo-grade authentication).
- **Responsive**: Adaptive layout across desktop, tablet, and mobile breakpoints.

Launch locally:
```bash
cd frontend
npm install
npm start  # http://localhost:3000
```
Ensure the backend is running (port `5000`) to unlock dynamic data.

---

## 4. Backend API (Node.js + Express)
- **Routes**:
  - `GET/POST/PUT/DELETE /api/services`
  - `GET/POST/PUT/DELETE /api/clients`
  - `GET/POST/PUT/DELETE /api/bookings`
  - `GET /api/reports`, `GET /api/dashboard`
  - `POST /api/auth/register`, `POST /api/auth/login`
- **Data Layer**: `backend/data/inMemoryStore.js` seeds representative enterprise data and provides helper utilities for CRUD + analytics.
- **Testing**: `npm test` runs Jest + Supertest smoke tests that cover dashboard, service listing, and booking creation.

Run locally:
```bash
cd backend
npm install
npm run dev  # uses nodemon, listens on http://localhost:5000
```

---

## 5. Dockerized Workflow
### Build Images Locally
```bash
# Backend
cd backend
docker build -t velocitysphere/backend:dev .

# Frontend
cd ../frontend
docker build -t velocitysphere/frontend:dev .
```

### Compose Both Services
```bash
cd ..
FRONTEND_IMAGE=velocitysphere/frontend:dev \
BACKEND_IMAGE=velocitysphere/backend:dev \
docker compose -f deploy/docker-compose.yml up
```
Access the UI via `http://localhost:8080` (frontend) and the API at `http://localhost:5000`.

---

## 6. GitLab CI/CD End-to-End Setup
This section walks from zero to production.

### 6.1 Repository Initialization (Beginner Friendly)
1. Create a new GitLab project (choose “Blank Project”).
2. Clone the repository and copy this codebase into it.
3. Commit and push:
   ```bash
   git add .
   git commit -m "Initial VelocitySphere ITSM platform"
   git push origin main
   ```

### 6.2 Enable the GitLab Container Registry
1. Navigate to **Settings ▸ General ▸ Visibility, project features, permissions**.
2. Expand **Container Registry** and toggle it **On**.
3. Note the project registry path (`registry.gitlab.com/<group>/<project>`); it will fuel the pipeline image tags.

### 6.3 Configure CI/CD Variables
Add the following in **Settings ▸ CI/CD ▸ Variables**. Protect/mask sensitive ones.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `CI_REGISTRY_USER` | Protected | GitLab-provided; typically already set |
| `CI_REGISTRY_PASSWORD` | Protected | GitLab-provided; typically already set |
| `SSH_HOST` | Protected | Remote Docker host or bastion for deployment |
| `SSH_USER` | Protected | SSH user with deploy privileges |
| `SSH_PRIVATE_KEY` | Protected, masked | Base64 or literal private key used for SSH auth |
| `STACK_NAME` | Protected | Logical stack name (defaults to `itsm` if omitted) |
| `COMPOSE_FILE` | Protected | Optional override (defaults to `deploy/docker-compose.yml`) |
| `STAGING_URL` | Protected | Optional environment URL for staging |
| `PRODUCTION_URL` | Protected | Optional environment URL for production |

> **Tip for Beginners**: copy/paste your private key into the value field (include the BEGIN/END lines). Make sure “Mask variable” is checked.

### 6.4 Understand the Pipeline (Intermediate Level)
- **Stages**: `build-frontend` → `build-backend` → `test` → `deploy-staging` → `deploy-production`.
- **Docker Builds**: Each build job uses Docker-in-Docker to produce and push versioned images (`$CI_REGISTRY_IMAGE/frontend:$CI_COMMIT_SHORT_SHA`, etc.).
- **Quality Gates**: Frontend job runs ESLint; backend job executes Jest API smoke tests.
- **Deployment**: The `deploy_staging` job triggers automatically on the `develop` branch; `deploy_production` is a manual action on `main`.
- **Artifact Sharing**: `reports:dotenv` artifacts propagate image tags to downstream jobs, removing hard-coded references.

### 6.5 First Pipeline Run
1. Push a commit to `develop` (for staging) or open a Merge Request.
2. Monitor **CI/CD ▸ Pipelines**. Expect five jobs to execute.
3. When `deploy_staging` starts, the `scripts/deploy.sh` script will:
   - Copy `deploy/docker-compose.yml` to the remote host.
   - Run `docker compose up -d` with the freshly pushed images.

### 6.6 Production Release (Executive Summary)
- Merge into `main` when staging is approved.
- Trigger the manual `deploy_production` job.
- The same script applies the latest images to the production stack (distinct project name ensures isolation).
- Rollbacks: rerun the deployment referencing an older commit’s image tags (available in the GitLab Container Registry).

---

## 7. Detailed Deployment Script (Operations View)
`scripts/deploy.sh` expects SSH connectivity and a Docker-capable target. It performs the following:
1. Validates required environment variables.
2. Writes the `SSH_PRIVATE_KEY` into a temporary file with secure permissions.
3. Uses `scp` to upload `deploy/docker-compose.yml`.
4. Runs `docker compose` remotely with environment-specific project naming (`STACK_NAME_environment`).

Customize the compose file to match your infrastructure (load balancer, overlay networks, secrets, etc.).

---

## 8. Verification & Quality
- **Local Smoke Test**: `curl http://localhost:5000/api/dashboard` should return KPI JSON.
- **Automated Tests**: `npm test` inside `backend/` ensures major flows stay intact.
- **Linting**: Frontend ESLint prevents accidental regressions.
- **Manual QA**: Review CRUD flows, ensure bookings reflect service/client updates, and validate responsiveness across breakpoints.

---

## 9. Extensibility Roadmap
1. Introduce a persistent datastore (PostgreSQL) and replace the in-memory adapters.
2. Add JWT-backed authentication with role-based access control.
3. Integrate real charting libraries (Chart.js/D3) and real analytics sources.
4. Expand CI/CD to include automated accessibility and performance audits (Lighthouse, Pa11y).
5. Parameterize infrastructure for infrastructure-as-code outputs (Terraform, Pulumi).

---

## 10. Getting Help
- **Beginners**: Follow sections 6.1–6.5 sequentially; expect to spend ~45 minutes on first deployment.
- **Intermediate Developers**: Jump into sections 4–7 to extend APIs and pipeline stages.
- **Executives & Stakeholders**: Review sections 1, 6.6, and 9 for capability snapshot and roadmap.

VelocitySphere delivers a polished, demonstrable ITSM platform ready for client showcases or portfolio inclusion.
