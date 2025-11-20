#!/bin/bash

set -e

export KUBECONFIG=~/.kube/microservices-dev-config.yaml
BASE_DIR="/Volumes/Ben/Development/ats-microservices"
SERVICES=("email-service" "parser-service" "candidate-service" "job-service" "application-service" "matching-service" "workflow-service")
SERVER="root@91.98.159.56"

echo "=== ATS Microservices Deployment ==="

# 1. Create namespaces
echo "Creating namespaces..."
kubectl apply -f "$BASE_DIR/k8s/00-namespaces.yaml"

# 2. Build all Docker images
echo "Building Docker images..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Building $SERVICE..."
  cd "$BASE_DIR/services/$SERVICE"
  docker build -t "ats/$SERVICE:latest" . || echo "Warning: Build failed for $SERVICE"
done

# 3. Save and transfer images to server
echo "Transferring images to server..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Transferring $SERVICE..."
  docker save "ats/$SERVICE:latest" | ssh $SERVER 'k3s ctr images import -' || echo "Warning: Transfer failed for $SERVICE"
done

# 4. Deploy to K8s
echo "Deploying services to K8s..."
for SERVICE in "${SERVICES[@]}"; do
  echo "Deploying $SERVICE..."
  kubectl apply -f "$BASE_DIR/k8s/$SERVICE.yaml"
done

# 5. Wait for pods to be ready
echo "Waiting for pods to be ready..."
sleep 10
kubectl get pods -n ats-backend

echo ""
echo "=== Deployment Complete ==="
echo "Check status with: kubectl get pods -n ats-backend"
echo "View logs with: kubectl logs -f <pod-name> -n ats-backend"
