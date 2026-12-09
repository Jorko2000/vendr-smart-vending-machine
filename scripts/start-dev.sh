#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
command -v docker >/dev/null 2>&1 || { echo "Docker is required. Install Docker Desktop / Docker Engine first."; exit 1; }
cd "$ROOT"
docker compose up --build -d
echo "Customer app: http://localhost:5273"
echo "Ops console : http://localhost:4300"
echo "Swagger UI  : http://localhost:8280/swagger-ui.html"
echo "Mock API    : http://localhost:8101/docs"
