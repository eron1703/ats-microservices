#!/bin/bash

set -e

export KUBECONFIG=~/.kube/microservices-dev-config.yaml
BASE_DIR="/Volumes/Ben/Development/ats-microservices"
SERVICES=("email-service" "parser-service" "candidate-service" "job-service" "application-service" "matching-service" "workflow-service")
SERVER="ms-dev"
TEMP_DIR="/tmp/ats-images"

echo "=== ATS Microservices Deployment (SCP Method) ==="

# 1. Create temp directory
mkdir -p "$TEMP_DIR"

# 2. Build images for linux/amd64 platform
echo "Building Docker images for linux/amd64..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Building $SERVICE..."
  cd "$BASE_DIR/services/$SERVICE"
  docker buildx build --platform linux/amd64 -t "ats/$SERVICE:latest" --load .
done

# 3. Save images to tar files
echo "Saving Docker images to tar files..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Saving $SERVICE..."
  docker save "ats/$SERVICE:latest" -o "$TEMP_DIR/$SERVICE.tar"
done

# 4. Transfer tar files to server
echo "Transferring images to server..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Transferring $SERVICE..."
  scp "$TEMP_DIR/$SERVICE.tar" "$SERVER:/tmp/$SERVICE.tar"
done

# 5. Import images on server
echo "Importing images on server..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Importing $SERVICE..."
  ssh "$SERVER" "k3s ctr images import /tmp/$SERVICE.tar && rm /tmp/$SERVICE.tar"
done

# 6. Cleanup local temp files
echo "Cleaning up local temp files..."
rm -rf "$TEMP_DIR"

# 7. Delete existing pods to force image pull
echo "Restarting deployments..."
for SERVICE in "${SERVICES[@]}"; do
  kubectl rollout restart deployment/$SERVICE -n ats-backend || echo "Warning: Could not restart $SERVICE"
done

# 8. Wait for pods to be ready
echo "Waiting for pods to be ready..."
sleep 15
kubectl get pods -n ats-backend

echo ""
echo "=== Deployment Complete ==="
echo "Check status with: kubectl get pods -n ats-backend"
echo "View logs with: kubectl logs -f <pod-name> -n ats-backend"
