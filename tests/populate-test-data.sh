#!/bin/bash

SERVER="91.98.159.56"

echo "Creating test job..."
JOB_RESPONSE=$(curl -s -X POST http://$SERVER:30080/api/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Senior Full Stack Engineer",
    "description": "Build modern web applications with React and FastAPI",
    "department": "Engineering",
    "location": "Remote",
    "employment_type": "full-time",
    "salary_range": "120k-180k",
    "hard_requirements": ["Python", "React", "TypeScript", "PostgreSQL"],
    "soft_requirements": ["Docker", "Kubernetes", "AWS"],
    "posted_by": 1,
    "status": "active"
  }')

echo "$JOB_RESPONSE"
JOB_ID=$(echo "$JOB_RESPONSE" | grep -o '"id":[0-9]*' | grep -o '[0-9]*' | head -1)
echo "Created job with ID: $JOB_ID"

echo ""
echo "Creating test candidate..."
CANDIDATE_RESPONSE=$(curl -s -X POST http://$SERVER:30080/api/candidates \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sarah Johnson",
    "email": "sarah.johnson@example.com",
    "phone": "+1-555-0123",
    "resume_url": "https://example.com/resume-sarah.pdf",
    "skills": ["Python", "React", "TypeScript", "PostgreSQL", "FastAPI", "Docker"],
    "experience_years": 8
  }')

echo "$CANDIDATE_RESPONSE"
CANDIDATE_ID=$(echo "$CANDIDATE_RESPONSE" | grep -o '"id":[0-9]*' | grep -o '[0-9]*' | head -1)
echo "Created candidate with ID: $CANDIDATE_ID"

echo ""
echo "Creating application..."
if [ -n "$JOB_ID" ] && [ -n "$CANDIDATE_ID" ]; then
  APPLICATION_RESPONSE=$(curl -s -X POST http://$SERVER:30080/api/applications \
    -H "Content-Type: application/json" \
    -d "{
      \"candidate_id\": $CANDIDATE_ID,
      \"job_id\": $JOB_ID,
      \"cover_letter\": \"I am excited to apply for this position. My 8 years of experience in full-stack development makes me a great fit.\",
      \"status\": \"submitted\"
    }")

  echo "$APPLICATION_RESPONSE"
  echo ""
  echo "Test data created successfully!"
else
  echo "Failed to get IDs, skipping application creation"
fi

echo ""
echo "Fetching all data to verify..."
echo "Jobs:"
curl -s http://$SERVER:30080/api/jobs | head -500
echo ""
echo "Candidates:"
curl -s http://$SERVER:30080/api/candidates | head -500
echo ""
echo "Applications:"
curl -s http://$SERVER:30080/api/applications | head -500
