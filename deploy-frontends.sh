#!/bin/bash
set -e

echo "=== Deploying ATS Frontends ==="

# Wait for public-portal build if needed
echo "Checking if public-portal image exists..."
if ! docker images | grep -q "ats/public-portal"; then
    echo "Waiting for public-portal build..."
    sleep 30
fi

# Save images
echo "Saving frontend images..."
mkdir -p /tmp/ats-images
docker save ats/admin-ui:latest > /tmp/ats-images/admin-ui.tar
docker save ats/public-portal:latest > /tmp/ats-images/public-portal.tar

# Transfer to server
echo "Transferring images to cluster..."
scp /tmp/ats-images/admin-ui.tar ms-dev:/tmp/
scp /tmp/ats-images/public-portal.tar ms-dev:/tmp/

# Import images
echo "Importing images on cluster..."
ssh ms-dev "k3s ctr images import /tmp/admin-ui.tar && rm /tmp/admin-ui.tar"
ssh ms-dev "k3s ctr images import /tmp/public-portal.tar && rm /tmp/public-portal.tar"

# Deploy to K8s
echo "Deploying to Kubernetes..."
ssh ms-dev "k3s kubectl apply -f -" < /Volumes/Ben/Development/ats-microservices/k8s/admin-ui.yaml
ssh ms-dev "k3s kubectl apply -f -" < /Volumes/Ben/Development/ats-microservices/k8s/public-portal.yaml

# Wait for pods
echo "Waiting for pods to be ready..."
ssh ms-dev "k3s kubectl wait --for=condition=ready pod -l app=admin-ui -n ats-frontend --timeout=120s"
ssh ms-dev "k3s kubectl wait --for=condition=ready pod -l app=public-portal -n ats-frontend --timeout=120s"

# Check status
echo "Frontend deployment status:"
ssh ms-dev "k3s kubectl get pods -n ats-frontend"

echo "=== Frontends Deployed Successfully ==="
echo "Admin UI: http://91.98.159.56:30080"
echo "Public Portal: http://91.98.159.56:30081"
