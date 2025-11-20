#!/bin/bash

# Generate K8s manifests for all services

SERVICES=("email-service" "parser-service" "candidate-service" "job-service" "application-service" "matching-service" "workflow-service")
K8S_DIR="/Volumes/Ben/Development/ats-microservices/k8s"

for SERVICE in "${SERVICES[@]}"; do
  echo "Generating K8s manifests for $SERVICE..."

  cat > "$K8S_DIR/$SERVICE.yaml" <<EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: $SERVICE
  namespace: ats-backend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: $SERVICE
  template:
    metadata:
      labels:
        app: $SERVICE
    spec:
      containers:
      - name: $SERVICE
        image: ats/$SERVICE:latest
        ports:
        - containerPort: 8080
        env:
        - name: POSTGRES_URL
          value: "postgresql://flowmaster:flowmaster_secure_2025@postgres.databases.svc.cluster.local:5432/flowmaster"
        - name: REDIS_URL
          value: "redis://:flowmaster_redis_2025@redis.databases.svc.cluster.local:6379"
        - name: ARANGO_URL
          value: "http://root:flowmaster25!@arangodb.databases.svc.cluster.local:8529"
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: $SERVICE
  namespace: ats-backend
spec:
  selector:
    app: $SERVICE
  ports:
  - port: 80
    targetPort: 8080
EOF

  echo "Generated $K8S_DIR/$SERVICE.yaml"
done

echo "All K8s manifests generated!"
