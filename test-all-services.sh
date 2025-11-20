#!/bin/bash
set -e

echo "=== ATS Microservices Comprehensive Test ==="
echo

# Test all services are reachable
echo "1. Testing Service Health Endpoints..."
for service in job-service candidate-service application-service email-service parser-service matching-service workflow-service; do
  echo -n "Testing $service... "
  k3s kubectl run test-health-$service --image=curlimages/curl:latest --rm -i --restart=Never -n ats-backend --command -- curl -sf http://$service:8080/health > /dev/null && echo "✓ OK" || echo "✗ FAILED"
done

echo
echo "2. Creating Test Job..."
JOB_RESPONSE=$(k3s kubectl run test-create-job --image=curlimages/curl:latest --rm -i --restart=Never -n ats-backend --command -- curl -sf -X POST http://job-service:8080/jobs -H "Content-Type: application/json" -d '{"title":"Senior Python Developer","description":"Build amazing systems","department":"Engineering","location":"Remote","employment_type":"full-time","salary_range":"120k-180k","hard_requirements":["Python","FastAPI","PostgreSQL"],"soft_requirements":["Docker","Kubernetes"],"posted_by":1,"status":"active"}')
echo "Job created: $JOB_RESPONSE"

echo
echo "3. Creating Test Candidate..."
CANDIDATE_RESPONSE=$(k3s kubectl run test-create-candidate --image=curlimages/curl:latest --rm -i --restart=Never -n ats-backend --command -- curl -sf -X POST http://candidate-service:8080/candidates -H "Content-Type: application/json" -d '{"first_name":"John","last_name":"Doe","email":"john.doe@example.com","phone":"555-0123","location":"San Francisco","skills":["Python","FastAPI","PostgreSQL","Docker"],"experience_years":5,"education":"BS Computer Science"}')
echo "Candidate created: $CANDIDATE_RESPONSE"

echo
echo "4. Listing Jobs..."
k3s kubectl run test-list-jobs --image=curlimages/curl:latest --rm -i --restart=Never -n ats-backend --command -- curl -sf http://job-service:8080/jobs

echo
echo "5. Listing Candidates..."
k3s kubectl run test-list-candidates --image=curlimages/curl:latest --rm -i --restart=Never -n ats-backend --command -- curl -sf http://candidate-service:8080/candidates

echo
echo "=== Test Complete ==="
