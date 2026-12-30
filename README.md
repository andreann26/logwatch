# LogWatch — Server Activity Monitoring Dashboard

LogWatch is a beginner-friendly, simulated server activity monitoring dashboard. It displays sample server logs stored in MongoDB, summarises log severity counts, and highlights suspicious patterns such as repeated failed login attempts.

> **Note:** This is a simulated demo application, not a real operating-system security monitor.

## Tech Stack
- **Frontend:** React (JavaScript, Vite) served by Nginx
- **Backend:** Node.js + Express (CommonJS)
- **Database:** MongoDB (Mongoose)
- **Containerisation:** Docker + Docker Compose
- **Version Control:** Git + GitHub
- **Deployment Target:** AWS EC2

## Project Structure
```text
logwatch/
├── client/
│   ├── src/
│   │   ├── App.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── models/
│   │   └── Log.js
│   ├── routes/
│   │   └── logRoutes.js
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

## Features
- View server activity logs stored in MongoDB (newest first).
- Display timestamp, severity badge, source (username/IP/service), event type, and message.
- Filter logs by **All**, **Info**, **Warning**, and **Critical**.
- Summary cards showing counts for Total, Info, Warnings, and Critical logs.
- Automatic suspicious-activity detection: flags any source with **3 or more** `LOGIN_FAILED` events in recent logs.
- Add demo logs via a built-in form (`POST /api/logs`).
- Automatic sample-data seeding on first start (only when the collection is empty).

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Returns server status and MongoDB connection state |
| `GET` | `/api/logs` | Returns log entries (supports optional `?level=INFO\|WARNING\|CRITICAL`) |
| `GET` | `/api/logs/stats` | Returns severity counts and suspicious-activity alerts |
| `POST` | `/api/logs` | Creates a new demo log entry |

## Environment Variables
Copy `.env.example` to `.env` before running locally or on EC2. Never commit `.env` or secrets to Git.

```env
MONGO_URI=mongodb://mongo:27017/logwatch
PORT=5000
```

- `MONGO_URI` uses hostname `mongo` (the Docker Compose service name), not `localhost`.
- Environment variables keep configuration outside source code. On AWS, prefer an **EC2 IAM Instance Role** instead of storing AWS access keys in code or `.env`.

## Run Locally with Docker Compose
1. Create your local environment file:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

2. Build and start the containers:
   ```bash
   docker compose build
   docker compose up -d
   ```

3. Open the app:
   - Dashboard: `http://localhost:8088`
   - Health check: `http://localhost:8088/api/health`

## Useful Docker Commands
```bash
docker compose ps            # View container status
docker compose logs          # View logs from all services
docker compose logs -f server # Follow backend logs live
docker images                # List Docker images
docker ps                    # List running containers
docker volume ls             # List persistent volumes (logwatch_mongo_data)
docker compose down          # Stop containers (preserves MongoDB data volume)
```

> **Warning:** `docker compose down` keeps your named volume (`logwatch_mongo_data`). Do **not** run `docker compose down -v` unless you intentionally want to delete all database data.

## AWS EC2 Deployment Summary
1. Launch a Linux EC2 instance (e.g. Ubuntu or Amazon Linux).
2. Configure the Security Group to allow:
   - **SSH (port 22)** — restricted to your IP address where possible.
   - **TCP port 8088** — for the LogWatch web dashboard.
   - Do **not** expose MongoDB (`27017`) publicly.
3. Connect via SSH and install Docker + the Docker Compose plugin for your Linux distribution.
4. Clone this repository:
   ```bash
   git clone YOUR_GITHUB_REPOSITORY_URL
   cd logwatch
   ```
5. Create `.env` from `.env.example` (do not commit it):
   ```bash
   cp .env.example .env
   ```
6. Build and start the app:
   ```bash
   docker compose build
   docker compose up -d
   ```
7. Open `http://<EC2_PUBLIC_IP>:8088` in your browser.
8. Check status and logs if troubleshooting:
   ```bash
   docker compose ps
   docker compose logs server
   ```
