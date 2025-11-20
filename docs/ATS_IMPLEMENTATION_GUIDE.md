# ATS Implementation Guide

**Project**: Applicant Tracking System Microservices
**Target**: Kubernetes cluster at 91.98.159.56
**Approach**: Spec-first with AI/agentic development

---

## Implementation Sequence

```
1. Infrastructure Setup
   ├── Create namespaces
   ├── Set up secrets
   └── Configure PostgreSQL schema

2. Backend Services (Spec-First)
   ├── Define OpenAPI specs
   ├── Generate service scaffolds
   ├── Implement business logic
   └── Deploy to K8s

3. Frontend Applications
   ├── Admin UI (React)
   └── Public Portal (Next.js)

4. Integration & Testing
   ├── Redis Streams configuration
   ├── End-to-end testing
   └── Monitoring setup

5. Production Deployment
   ├── CI/CD pipelines
   ├── TLS certificates
   └── Performance testing
```

---

## Prerequisites

### Local Development Machine

**Required**:
- kubectl configured with kubeconfig for 91.98.159.56
- Docker Desktop (for building images)
- Python 3.11+ (for FastAPI services)
- Node.js 20+ (for React frontends)
- Git

**Optional**:
- OpenAPI Generator CLI
- Postman/Insomnia (API testing)

---

### Kubernetes Cluster Access

**Test connection**:
```bash
# Set kubeconfig
export KUBECONFIG=~/.kube/microservices-dev-config.yaml

# Verify access
kubectl get nodes
kubectl get pods -n databases

# Should see PostgreSQL, Redis, ArangoDB running
```

---

## Phase 1: Infrastructure Setup

### Step 1.1: Create Kubernetes Namespaces

```bash
# Create namespaces
kubectl create namespace ats-backend
kubectl create namespace ats-frontend

# Label for network policies (optional)
kubectl label namespace ats-backend name=ats-backend
kubectl label namespace ats-frontend name=ats-frontend
```

---

### Step 1.2: Create Secrets

```bash
# Zoho API credentials
kubectl create secret generic zoho-creds \
  --from-literal=api_key=YOUR_ZOHO_API_KEY \
  --from-literal=smtp_password=YOUR_ZOHO_SMTP_PASSWORD \
  -n ats-backend

# OpenAI API (for embeddings)
kubectl create secret generic openai-creds \
  --from-literal=api_key=YOUR_OPENAI_API_KEY \
  -n ats-backend

# Database connection strings (for services to use)
kubectl create secret generic db-creds \
  --from-literal=postgres_url=postgresql://flowmaster:flowmaster_secure_2025@postgres.databases.svc.cluster.local:5432/flowmaster \
  --from-literal=redis_url=redis://:flowmaster_redis_2025@redis.databases.svc.cluster.local:6379 \
  --from-literal=arango_url=http://root:flowmaster25!@arangodb.databases.svc.cluster.local:8529 \
  -n ats-backend

# MinIO credentials (for resume storage)
kubectl create secret generic minio-creds \
  --from-literal=access_key=admin \
  --from-literal=secret_key=FlowMaster2025MinIO \
  --from-literal=endpoint=http://minio.minio.svc.cluster.local:9000 \
  -n ats-backend
```

---

### Step 1.3: Initialize PostgreSQL Schema

```bash
# Copy schema to PostgreSQL pod
kubectl cp migrations/001_initial_schema.sql databases/postgres-0:/tmp/

# Execute migration
kubectl exec -n databases postgres-0 -- psql -U flowmaster -d flowmaster -f /tmp/001_initial_schema.sql

# Verify schema created
kubectl exec -n databases postgres-0 -- psql -U flowmaster -d flowmaster -c "\dt ats.*"
```

---

### Step 1.4: Initialize ArangoDB

```bash
# Access ArangoDB web UI
open http://91.98.159.56:30529

# Login: root / flowmaster25!
# Create database: ats
# Create collections:
#   - candidate_embeddings
#   - job_embeddings
#   - match_results (edge collection)

# Or via CLI:
kubectl exec -n databases arangodb-0 -- arangosh \
  --server.password flowmaster25! \
  --javascript.execute-string '
    db._createDatabase("ats");
    db._useDatabase("ats");
    db._create("candidate_embeddings");
    db._create("job_embeddings");
    db._createEdgeCollection("match_results");
  '
```

---

## Phase 2: Backend Services Implementation

### General Service Structure

Each service follows this structure:
```
services/
├── email-service/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py
│   ├── api/
│   │   ├── __init__.py
│   │   ├── routes.py
│   │   └── models.py
│   ├── core/
│   │   ├── config.py
│   │   ├── database.py
│   │   └── dependencies.py
│   ├── services/
│   │   └── zoho_client.py
│   ├── tests/
│   │   ├── test_api.py
│   │   └── test_services.py
│   └── k8s/
│       ├── deployment.yaml
│       ├── service.yaml
│       └── ingress.yaml
```

---

### Step 2.1: Email Service

**Spec**: `specs/email-service.openapi.yaml`

```yaml
openapi: 3.1.0
info:
  title: Email Service
  version: 1.0.0
  description: Zoho email integration for ATS

servers:
  - url: http://email-service.ats-backend.svc.cluster.local

paths:
  /send:
    post:
      summary: Send email via Zoho
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [to, template]
              properties:
                to:
                  type: string
                  format: email
                template:
                  type: string
                  enum: [interview_invite, rejection, status_update]
                variables:
                  type: object
                  additionalProperties: true
      responses:
        '202':
          description: Email queued for sending
        '400':
          description: Invalid request

  /inbox:
    get:
      summary: Fetch new emails from Zoho inbox
      responses:
        '200':
          description: List of new emails
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Email'

components:
  schemas:
    Email:
      type: object
      properties:
        id:
          type: string
        from:
          type: string
          format: email
        subject:
          type: string
        body:
          type: string
        attachments:
          type: array
          items:
            type: object
            properties:
              filename:
                type: string
              url:
                type: string
        received_at:
          type: string
          format: date-time
```

**Implementation (`services/email-service/main.py`)**:
```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr
import os
import redis.asyncio as redis
from zoho_mail_api import ZohoMail  # Hypothetical client

app = FastAPI(title="Email Service")

# Redis connection for streams
redis_client = redis.from_url(os.getenv("REDIS_URL"))

# Zoho client
zoho = ZohoMail(api_key=os.getenv("ZOHO_API_KEY"))

class SendEmailRequest(BaseModel):
    to: EmailStr
    template: str
    variables: dict = {}

@app.post("/send")
async def send_email(request: SendEmailRequest):
    # Queue email for sending
    await redis_client.xadd(
        'email-send-queue',
        {
            'to': request.to,
            'template': request.template,
            'variables': json.dumps(request.variables)
        }
    )
    return {"status": "queued"}

@app.get("/inbox")
async def get_inbox():
    # Fetch unread emails from Zoho
    emails = await zoho.get_unread_emails()

    # Publish to Redis Stream for processing
    for email in emails:
        await redis_client.xadd(
            'email-events',
            {
                'event': 'email.received',
                'email_id': email.id,
                'from': email.from_address,
                'subject': email.subject,
                'body': email.body,
                'attachments': json.dumps(email.attachments)
            }
        )

    return emails

@app.get("/health")
async def health():
    return {"status": "healthy"}
```

**Dockerfile**:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
```

**Kubernetes Deployment**:
```yaml
# services/email-service/k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: email-service
  namespace: ats-backend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: email-service
  template:
    metadata:
      labels:
        app: email-service
    spec:
      containers:
      - name: email-service
        image: ats/email-service:latest
        ports:
        - containerPort: 8080
        env:
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: db-creds
              key: redis_url
        - name: ZOHO_API_KEY
          valueFrom:
            secretKeyRef:
              name: zoho-creds
              key: api_key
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
---
apiVersion: v1
kind: Service
metadata:
  name: email-service
  namespace: ats-backend
spec:
  selector:
    app: email-service
  ports:
  - port: 80
    targetPort: 8080
```

**Deploy**:
```bash
# Build image
cd services/email-service
docker build -t ats/email-service:1.0.0 .

# Push to registry (or load directly if k3s on same machine)
docker save ats/email-service:1.0.0 | \
  ssh root@91.98.159.56 'k3s ctr images import -'

# Deploy to K8s
kubectl apply -f k8s/
```

---

### Step 2.2: Parser Service

**Key Dependencies**:
- PyMuPDF (PDF parsing)
- python-docx (DOCX parsing)
- spaCy (NLP)
- OpenAI API (optional, for advanced extraction)

**Implementation Approach**:
1. Receive parse request via POST /parse
2. Download file from MinIO
3. Extract text (PyMuPDF or python-docx)
4. Run NLP pipeline (spaCy NER for name, skills, experience)
5. Optionally use LLM for structured extraction
6. Publish `resume.parsed` event to Redis Stream

---

### Step 2.3: Candidate Service

**CRUD Operations**:
- GET /candidates (list with pagination)
- GET /candidates/:id (detail)
- POST /candidates (create)
- PATCH /candidates/:id (update)
- DELETE /candidates/:id (delete)
- GET /candidates/search (semantic search via ArangoDB)

**Deduplication Logic**:
```python
async def get_or_create_candidate(email: str, data: dict):
    # Check if candidate exists
    existing = await db.fetchone(
        "SELECT * FROM ats.candidates WHERE email = $1", [email]
    )

    if existing:
        # Update with new data
        await db.execute(
            "UPDATE ats.candidates SET name = $1, skills = $2 WHERE id = $3",
            [data['name'], data['skills'], existing['id']]
        )
        return existing['id']
    else:
        # Create new candidate
        result = await db.fetchone(
            "INSERT INTO ats.candidates (email, name, skills) VALUES ($1, $2, $3) RETURNING id",
            [email, data['name'], data['skills']]
        )
        return result['id']
```

---

### Step 2.4: Job Service

**Public vs Internal Endpoints**:
- GET /jobs/public - Public job listings (no auth)
- GET /jobs - Internal (requires auth)
- POST /jobs - Create (admin only)

**Embedding Generation**:
```python
@app.post("/jobs")
async def create_job(job: JobCreate):
    # Insert into PostgreSQL
    job_id = await db.execute(
        "INSERT INTO ats.jobs (title, description, hard_requirements, soft_requirements) VALUES (...) RETURNING id"
    )

    # Generate embedding
    text = f"{job.title}. {job.description}. Requirements: {', '.join(job.hard_requirements)}"
    embedding = await generate_embedding(text)

    # Store in ArangoDB
    await arango.collection('job_embeddings').insert({
        '_key': f'job_{job_id}',
        'job_id': job_id,
        'vector': embedding,
        'source_text': text
    })

    # Publish event
    await redis_client.xadd('job-events', {'event': 'job.created', 'job_id': job_id})

    return {"id": job_id}
```

---

### Step 2.5: Application Service

**Key Functionality**:
- Link candidates to jobs
- Track application source (email, webform, manual)
- Manage status workflow
- Prevent duplicate applications (UNIQUE constraint)

**Status Transitions**:
```python
ALLOWED_TRANSITIONS = {
    'new': ['reviewed', 'rejected'],
    'reviewed': ['interview', 'rejected'],
    'interview': ['offer', 'rejected'],
    'offer': ['rejected'],  # Can reject offer
    'rejected': []  # Terminal state
}

async def update_status(application_id: int, new_status: str):
    current = await db.fetchone("SELECT status FROM ats.applications WHERE id = $1", [application_id])

    if new_status not in ALLOWED_TRANSITIONS[current['status']]:
        raise HTTPException(400, "Invalid status transition")

    await db.execute(
        "UPDATE ats.applications SET status = $1, reviewed_at = NOW() WHERE id = $2",
        [new_status, application_id]
    )
```

---

### Step 2.6: Matching Service

**Embedding Generation**:
```python
from openai import AsyncOpenAI

client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

async def generate_embedding(text: str) -> list[float]:
    response = await client.embeddings.create(
        model="text-embedding-3-small",
        input=text
    )
    return response.data[0].embedding
```

**Similarity Search**:
```python
async def find_matching_candidates(job_id: int, limit: int = 100):
    # Get job embedding
    job_emb = await arango.collection('job_embeddings').get(f'job_{job_id}')

    # AQL query for cosine similarity
    query = """
    FOR candidate IN candidate_embeddings
        LET similarity = COSINE_SIMILARITY(candidate.vector, @job_vector)
        FILTER similarity > 0.7
        SORT similarity DESC
        LIMIT @limit
        RETURN {
            candidate_id: candidate.candidate_id,
            similarity: similarity
        }
    """

    cursor = await arango.aql.execute(
        query,
        bind_vars={'job_vector': job_emb['vector'], 'limit': limit}
    )

    return [doc async for doc in cursor]
```

**Scoring Algorithm**:
```python
def calculate_match_score(candidate: dict, job: dict, similarity: float) -> dict:
    # Semantic similarity (40%)
    semantic_score = similarity * 40

    # Hard requirements (40%)
    hard_met = sum(1 for req in job['hard_requirements'] if matches_requirement(candidate, req))
    hard_score = (hard_met / len(job['hard_requirements'])) * 40

    # Soft requirements (20%)
    soft_met = sum(1 for req in job['soft_requirements'] if matches_requirement(candidate, req))
    soft_score = (soft_met / len(job['soft_requirements'])) * 20 if job['soft_requirements'] else 0

    overall = semantic_score + hard_score + soft_score

    return {
        'overall_score': overall,
        'semantic_score': semantic_score,
        'hard_requirements_score': hard_score,
        'soft_requirements_score': soft_score,
        'explanation': {
            'semantic_similarity': similarity,
            'hard_requirements_met': hard_met,
            'hard_requirements_total': len(job['hard_requirements']),
            'soft_requirements_met': soft_met,
            'soft_requirements_total': len(job['soft_requirements'])
        }
    }
```

---

### Step 2.7: Workflow Service

**Review Creation**:
```python
@app.post("/reviews")
async def create_review(review: ReviewCreate):
    # Insert review
    review_id = await db.execute(
        "INSERT INTO ats.reviews (application_id, reviewer_id, score, comments) VALUES ($1, $2, $3, $4) RETURNING id",
        [review.application_id, review.reviewer_id, review.score, review.comments]
    )

    # Update application status based on review
    if review.decision == 'proceed':
        await update_application_status(review.application_id, 'interview')
    elif review.decision == 'reject':
        await update_application_status(review.application_id, 'rejected')

    return {"id": review_id}

@app.post("/reviews/{id}/action")
async def take_action(id: int, action: ReviewAction):
    if action.type == 'send_email':
        # Publish email send event
        await redis_client.xadd(
            'email-send-queue',
            {
                'to': action.recipient,
                'template': action.template,
                'variables': json.dumps(action.variables)
            }
        )

    return {"status": "action_queued"}
```

---

## Phase 3: Frontend Applications

### Step 3.1: Admin UI (React + Vite)

**Setup**:
```bash
cd frontends
npm create vite@latest admin-ui -- --template react-ts
cd admin-ui
npm install @tanstack/react-query axios react-router-dom
```

**Auto-generate API client from OpenAPI specs**:
```bash
npx openapi-typescript-codegen \
  --input ../../specs/candidate-service.openapi.yaml \
  --output ./src/api/candidate \
  --client axios
```

**Key Pages**:
- Dashboard (metrics, charts)
- Candidates (list, search, detail)
- Jobs (list, create, edit)
- Applications (review interface)
- Analytics

---

### Step 3.2: Public Portal (Next.js)

**Setup**:
```bash
npx create-next-app@latest public-portal --typescript --tailwind
cd public-portal
npm install @tanstack/react-query axios
```

**Pages**:
- / (homepage)
- /jobs (job listings)
- /jobs/[id] (job detail + application form)
- /apply (application form)

---

## Phase 4: Integration & Testing

### Step 4.1: Redis Streams Configuration

**Create consumer groups**:
```bash
kubectl exec -n databases redis-0 -- redis-cli -a flowmaster_redis_2025 \
  XGROUP CREATE email-events parser-workers 0 MKSTREAM

kubectl exec -n databases redis-0 -- redis-cli -a flowmaster_redis_2025 \
  XGROUP CREATE parse-events candidate-workers 0 MKSTREAM
```

---

### Step 4.2: End-to-End Testing

**Puppeteer E2E test**:
```javascript
const puppeteer = require('puppeteer');

describe('Application Submission Flow', () => {
  test('submit application via web form', async () => {
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();

    // Navigate to job listing
    await page.goto('http://ats-public.yourdomain.com/jobs/1');

    // Fill form
    await page.type('#name', 'Test Candidate');
    await page.type('#email', 'test@example.com');

    // Upload resume
    const fileInput = await page.$('input[type=file]');
    await fileInput.uploadFile('./test-resume.pdf');

    // Submit
    await page.click('button[type=submit]');

    // Verify success
    await page.waitForSelector('.success-message');

    // Take screenshot
    await page.screenshot({ path: './screenshots/application-success.png' });

    await browser.close();
  });
});
```

---

## Phase 5: Production Deployment

### Step 5.1: Configure Traefik Ingress

```yaml
# k8s/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: ats-api
  namespace: ats-backend
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    traefik.ingress.kubernetes.io/router.entrypoints: websecure
spec:
  tls:
  - hosts:
    - ats-api.yourdomain.com
    secretName: ats-api-tls
  rules:
  - host: ats-api.yourdomain.com
    http:
      paths:
      - path: /email
        pathType: Prefix
        backend:
          service:
            name: email-service
            port:
              number: 80
      - path: /candidates
        pathType: Prefix
        backend:
          service:
            name: candidate-service
            port:
              number: 80
      # ... other services
```

---

### Step 5.2: Set Up Monitoring

**Grafana Dashboard**:
```bash
# Access Grafana
open http://91.98.159.56:30080

# Create new dashboard
# Add panels for:
# - Service health (up/down)
# - Request rate (requests/sec)
# - Error rate (errors/sec)
# - Response time (p50, p95, p99)
# - Database connection pool usage
```

---

### Step 5.3: Configure Alerting

**Prometheus Alert Rules**:
```yaml
groups:
- name: ats_alerts
  rules:
  - alert: ServiceDown
    expr: up{namespace="ats-backend"} == 0
    for: 2m
    labels:
      severity: critical
    annotations:
      summary: "Service {{ $labels.job }} is down"

  - alert: HighErrorRate
    expr: rate(http_requests_total{namespace="ats-backend",status=~"5.."}[5m]) > 0.05
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "High error rate on {{ $labels.service }}"
```

---

## Troubleshooting

### Common Issues

**Service can't connect to database**:
```bash
# Check DNS resolution
kubectl run -it --rm debug --image=busybox --restart=Never -- \
  nslookup postgres.databases.svc.cluster.local

# Check network policy
kubectl get networkpolicies -n ats-backend
```

**Redis Stream not processing**:
```bash
# Check consumer groups
kubectl exec -n databases redis-0 -- redis-cli -a flowmaster_redis_2025 \
  XINFO GROUPS email-events

# Check pending messages
kubectl exec -n databases redis-0 -- redis-cli -a flowmaster_redis_2025 \
  XPENDING email-events parser-workers
```

---

**Last Updated**: 2025-01-19
**Version**: 1.0
