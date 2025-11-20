#!/bin/bash
set -e

BASE_DIR="/Volumes/Ben/Development/ats-microservices"
SERVICES=("email-service" "parser-service" "candidate-service" "job-service" "application-service" "matching-service" "workflow-service")

echo "=== Rebuilding All Services for linux/amd64 ==="

# 1. Build all images for linux/amd64
echo "Building Docker images..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Building $SERVICE..."
  cd "$BASE_DIR/services/$SERVICE"
  docker buildx build --platform linux/amd64 -t "ats/$SERVICE:latest" --load .
done

# 2. Save images to tar files
echo "Saving images to tar files..."
mkdir -p /tmp/ats-images
for SERVICE in "${SERVICES[@]}"; do
  echo "Saving $SERVICE..."
  docker save "ats/$SERVICE:latest" > "/tmp/ats-images/$SERVICE.tar"
done

# 3. Transfer to server
echo "Transferring images to server..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Transferring $SERVICE..."
  scp -o StrictHostKeyChecking=no "/tmp/ats-images/$SERVICE.tar" ms-dev:/tmp/
done

# 4. Import images on server
echo "Importing images on server..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Importing $SERVICE..."
  ssh ms-dev "k3s ctr images import /tmp/$SERVICE.tar && rm /tmp/$SERVICE.tar"
done

# 5. Restart pods to pick up new images
echo "Restarting pods..."
ssh ms-dev "k3s kubectl rollout restart deployment --all -n ats-backend"

# 6. Wait for pods to be ready
echo "Waiting for pods to be ready..."
ssh ms-dev "k3s kubectl wait --for=condition=ready pod --all -n ats-backend --timeout=120s"

# 7. Check status
echo "Checking pod status..."
ssh ms-dev "k3s kubectl get pods -n ats-backend"

echo "=== Deployment Complete ==="
