#!/bin/bash

# Script to generate all microservices

SERVICES=("email-service" "parser-service" "candidate-service" "job-service" "application-service" "matching-service" "workflow-service")
BASE_DIR="/Volumes/Ben/Development/ats-microservices/services"

for SERVICE in "${SERVICES[@]}"; do
  echo "Generating $SERVICE..."

  cd "$BASE_DIR/$SERVICE"

  # Create requirements.txt
  cat > requirements.txt <<EOF
fastapi==0.109.0
uvicorn[standard]==0.27.0
pydantic==2.5.3
pydantic-settings==2.1.0
asyncpg==0.29.0
redis==5.0.1
httpx==0.26.0
python-multipart==0.0.6
EOF

  # Create Dockerfile
  cat > Dockerfile <<'EOF'
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
EOF

  # Create main.py
  cat > main.py <<EOF
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

app = FastAPI(title="$SERVICE")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health():
    return {"status": "healthy", "service": "$SERVICE"}

@app.get("/ready")
async def ready():
    # TODO: Check database connections
    return {"status": "ready"}

# Import routes here
# from api import routes
# app.include_router(routes.router)
EOF

  echo "Generated $SERVICE"
done

echo "All services generated!"
