# ATS Microservices Architecture

**Project**: Applicant Tracking System (ATS)
**Architecture**: Microservices on Kubernetes
**Development Approach**: Spec-First with AI/Agentic Development
**Infrastructure**: K8s cluster at 91.98.159.56

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Principles](#architecture-principles)
3. [Microservices Inventory](#microservices-inventory)
4. [Infrastructure](#infrastructure)
5. [Data Architecture](#data-architecture)
6. [Communication Patterns](#communication-patterns)
7. [Security Architecture](#security-architecture)
8. [Deployment Architecture](#deployment-architecture)
9. [Observability](#observability)
10. [Scalability & Performance](#scalability--performance)

---

## System Overview

### Purpose

Full-featured Applicant Tracking System enabling:
- Automated candidate ingestion via Zoho email and web form
- Resume parsing with NLP/ML
- Job management with hard/soft requirements
- AI-powered candidate-job matching using embeddings
- Human review workflow
- Email communication via Zoho

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         API Gateway (Traefik)                   │
│                     ats-api.yourdomain.com                      │
└─────────────────────────────────────────────────────────────────┘
                                 │
                 ┌───────────────┼───────────────┐
                 │               │               │
        ┌────────▼────────┐ ┌───▼─────┐  ┌─────▼──────┐
        │ Admin Frontend  │ │ Public  │  │  Backend   │
        │   (React SPA)   │ │ Portal  │  │ Services   │
        └─────────────────┘ └─────────┘  └────┬───────┘
                                               │
                   ┌───────────────────────────┼──────────────┐
                   │                           │              │
         ┌─────────▼──────────┐    ┌──────────▼──────┐  ┌───▼─────────┐
         │  Email Service     │    │ Parser Service  │  │  Candidate  │
         │  (Zoho Read/Write) │    │  (Resume NLP)   │  │   Service   │
         └─────────┬──────────┘    └────────┬────────┘  └──────┬──────┘
                   │                        │                   │
         ┌─────────▼──────────┐    ┌───────▼─────────┐  ┌─────▼───────┐
         │  Job Service       │    │ Application Svc │  │  Matching   │
         │  (Jobs CRUD)       │    │  (Link C+J)     │  │   Service   │
         └─────────┬──────────┘    └────────┬────────┘  └──────┬──────┘
                   │                        │                   │
                   └───────────┬────────────┘                   │
                               │                                │
                    ┌──────────▼──────────┐         ┌──────────▼────────┐
                    │  Workflow Service   │         │   ArangoDB        │
                    │  (Reviews/Ratings)  │         │   (Embeddings)    │
                    └──────────┬──────────┘         └───────────────────┘
                               │
                               │
         ┌─────────────────────┼─────────────────────┐
         │                     │                     │
    ┌────▼─────┐        ┌─────▼──────┐      ┌──────▼─────┐
    │PostgreSQL│        │   Redis    │      │  MinIO/S3  │
    │   (DB)   │        │  (Streams) │      │  (Resumes) │
    └──────────┘        └────────────┘      └────────────┘
```

### Key Characteristics

- **10 Microservices**: 7 backend (FastAPI), 2 frontend (React), 1 gateway (Traefik)
- **Event-Driven**: Redis Streams for async communication
- **Container-Native**: Kubernetes deployment with auto-scaling
- **Polyglot Persistence**: PostgreSQL (relational), ArangoDB (graph/embeddings), Redis (cache/streams)
- **Observability-First**: Prometheus + Grafana + Loki from day 1

---

## Architecture Principles

### 1. Spec-First Development
- OpenAPI 3.1 specifications define all service contracts
- Tests auto-generated from specs
- Client SDKs auto-generated
- AI agents implement from specs

### 2. Single Responsibility
- Each microservice has one clear domain responsibility
- No overlapping concerns between services
- Clear ownership and boundaries

### 3. Event-Driven Communication
- Asynchronous processing via Redis Streams
- Decoupled services
- Guaranteed delivery with acknowledgments
- Retry logic and dead-letter queues

### 4. Fail-Safe Design
- Circuit breakers for external dependencies
- Health checks on all services
- Graceful degradation
- No silent failures - fail fast and loud

### 5. Observable by Default
- Structured logging to Loki
- Prometheus metrics on all services
- Distributed tracing with correlation IDs
- Grafana dashboards for all services

### 6. Security in Depth
- JWT authentication at gateway
- Service-to-service API keys
- Secrets via Kubernetes secrets
- TLS for all external communication

---

## Microservices Inventory

### Backend Services (FastAPI + Python)

#### 1. Email Service
**Responsibility**: Zoho email integration (read/write)
**Port**: 8080
**Endpoints**:
- `POST /send` - Send email via Zoho
- `GET /inbox` - Fetch new emails from Zoho
- `GET /inbox/:id` - Get email details
- `POST /sync` - Manual sync trigger

**Events Published**:
- `email.received` - New application email received
- `email.sent` - Email sent successfully

**Dependencies**: Zoho Mail API, Redis Streams, PostgreSQL (email_log)

---

#### 2. Parser Service
**Responsibility**: Resume parsing with NLP
**Port**: 8080
**Endpoints**:
- `POST /parse` - Parse resume file (PDF/DOCX)
- `GET /parse/:id/status` - Get parsing status
- `GET /parse/:id/result` - Get parsed data

**Events Subscribed**:
- `email.received` - Trigger parsing for email attachments

**Events Published**:
- `resume.parsed` - Parsing complete with extracted data

**Dependencies**: PyMuPDF, spaCy, OpenAI API (optional), Redis Streams, MinIO (file storage)

**ML Models**: spaCy NER, custom resume parser, optional LLM for entity extraction

---

#### 3. Candidate Service
**Responsibility**: Candidate profile management
**Port**: 8080
**Endpoints**:
- `GET /candidates` - List candidates (paginated, filterable)
- `GET /candidates/:id` - Get candidate details
- `POST /candidates` - Create candidate
- `PATCH /candidates/:id` - Update candidate
- `DELETE /candidates/:id` - Delete candidate
- `GET /candidates/search` - Semantic search

**Events Subscribed**:
- `resume.parsed` - Create/update candidate from parsed data

**Events Published**:
- `candidate.created` - New candidate created
- `candidate.updated` - Candidate profile updated

**Dependencies**: PostgreSQL (candidates table), Redis (cache)

**Deduplication**: Email-based, fuzzy matching for name+phone

---

#### 4. Job Service
**Responsibility**: Job posting management
**Port**: 8080
**Endpoints**:
- `GET /jobs` - List jobs (internal)
- `GET /jobs/public` - Public job listings
- `GET /jobs/:id` - Get job details
- `POST /jobs` - Create job
- `PATCH /jobs/:id` - Update job
- `DELETE /jobs/:id` - Delete job

**Events Published**:
- `job.created` - New job posted
- `job.updated` - Job details changed

**Dependencies**: PostgreSQL (jobs table), ArangoDB (job embeddings)

---

#### 5. Application Service
**Responsibility**: Link candidates to jobs, manage application lifecycle
**Port**: 8080
**Endpoints**:
- `GET /applications` - List all applications
- `GET /applications/:id` - Get application details
- `POST /applications` - Create application
- `PATCH /applications/:id/status` - Update status
- `GET /jobs/:jobId/applications` - Get applications for job
- `GET /candidates/:candidateId/applications` - Get candidate's applications

**Events Subscribed**:
- `resume.parsed` - Create application if email mentions job
- `candidate.created` - Link to job if applicable

**Events Published**:
- `application.created` - New application submitted
- `application.status_changed` - Status updated

**Dependencies**: PostgreSQL (applications table), Candidate Service, Job Service

**States**: new → reviewed → interview → offer | rejected

---

#### 6. Matching Service
**Responsibility**: AI-powered candidate-job matching
**Port**: 8080
**Endpoints**:
- `POST /match` - Score candidate for job
- `GET /jobs/:jobId/matches` - Get ranked candidates for job
- `POST /embeddings/candidate/:id` - Generate candidate embedding
- `POST /embeddings/job/:id` - Generate job embedding

**Events Subscribed**:
- `candidate.created` - Generate embedding
- `job.created` - Generate embedding
- `application.created` - Calculate match score

**Events Published**:
- `match.calculated` - Score calculated with explanation

**Dependencies**: ArangoDB (embeddings, vector search), OpenAI/sentence-transformers, PostgreSQL (match cache)

**ML Models**: sentence-transformers (all-MiniLM-L6-v2 or OpenAI text-embedding-3-small)

**Scoring Algorithm**:
1. Semantic similarity (embeddings) - 40%
2. Hard requirements match - 40%
3. Soft requirements match - 20%

---

#### 7. Workflow Service
**Responsibility**: Human review, ratings, recruiter actions
**Port**: 8080
**Endpoints**:
- `GET /reviews` - List pending reviews
- `GET /reviews/:id` - Get review details
- `POST /reviews` - Create review
- `PATCH /reviews/:id` - Update review (score, comments)
- `POST /reviews/:id/action` - Take action (send email, update status)

**Events Subscribed**:
- `match.calculated` - Create review task if score > threshold

**Events Published**:
- `review.completed` - Review finished
- `action.requested` - Email send, status update requested

**Dependencies**: PostgreSQL (reviews table), Email Service, Application Service

---

### Frontend Services (React + TypeScript)

#### 8. Admin UI
**Responsibility**: Recruiter dashboard and candidate management
**Port**: 3000
**Framework**: React 18 + TypeScript + Vite
**Features**:
- Dashboard (metrics, pipeline overview)
- Candidate search and filtering
- Job management (CRUD)
- Application review interface
- Match results visualization
- Email composer
- Analytics and reports

**API Communication**: TanStack Query (React Query) with auto-generated client from OpenAPI specs

---

#### 9. Public Portal
**Responsibility**: Career page and application submission
**Port**: 3000
**Framework**: Next.js 14 (SSR for SEO)
**Features**:
- Job listings (filterable by location, type)
- Job detail pages
- Application form with resume upload
- Application status tracking

**API Communication**: Next.js API routes + auto-generated client

---

### Gateway

#### 10. Traefik Ingress
**Responsibility**: API Gateway, routing, TLS termination
**Type**: Already deployed in K8s
**Configuration**: Ingress rules only

**Routes**:
- `/email/*` → email-service
- `/parse/*` → parser-service
- `/candidates/*` → candidate-service
- `/jobs/*` → job-service
- `/applications/*` → application-service
- `/match/*` → matching-service
- `/reviews/*` → workflow-service

**Features**:
- JWT validation
- Rate limiting
- CORS handling
- TLS certificates (cert-manager)

---

## Infrastructure

### Kubernetes Cluster

**Server**: 91.98.159.56 (ubuntu-16gb-fsn1-1)
**Type**: k3s single-node cluster
**Version**: v1.33.5+k3s1
**Resources**: 16GB RAM, 4 vCPUs, 160GB SSD

**Namespaces**:
- `ats-backend` - All backend services
- `ats-frontend` - Admin UI and public portal
- `databases` - PostgreSQL, Redis, ArangoDB (already running)
- `monitoring` - Prometheus, Grafana, Loki (already running)
- `traefik` - Ingress controller (already running)

---

### Databases

#### PostgreSQL
**Host**: `postgres.databases.svc.cluster.local:5432`
**Database**: `flowmaster`
**Schema**: `ats`
**Version**: 16.10
**Storage**: 20Gi PV

**Usage**:
- Candidates, jobs, applications, reviews
- Relational data with ACID guarantees

---

#### Redis
**Host**: `redis.databases.svc.cluster.local:6379`
**Version**: 7-alpine
**Storage**: 5Gi PV

**Usage**:
- Redis Streams (event bus)
- Cache layer (candidate search, job listings)
- Session storage

---

#### ArangoDB
**Host**: `arangodb.databases.svc.cluster.local:8529`
**Web UI**: `http://91.98.159.56:30529`
**Version**: 3.12.6-1
**Storage**: 25Gi PV

**Usage**:
- Embeddings (candidate_embeddings, job_embeddings)
- Vector similarity search
- Graph relationships (optional)

---

### Storage

**MinIO (S3-compatible)**:
**Console**: `http://91.98.159.56:30901`
**API**: `http://91.98.159.56:30900`
**Storage**: 50Gi PV

**Buckets**:
- `ats-resumes` - Candidate resume files
- `ats-backups` - Application backups

---

### CI/CD

**Jenkins**: `http://91.98.159.56:30800`
**Pipelines**: One per service
**Workflow**: Build → Test → Deploy

---

## Data Architecture

### Data Flow: Application Submission via Email

```
1. Zoho Email → Email Service
   ↓ (publishes: email.received)
2. Parser Service (subscribes to email.received)
   ↓ (downloads attachment from email, parses)
   ↓ (publishes: resume.parsed)
3. Candidate Service (subscribes to resume.parsed)
   ↓ (creates/updates candidate)
   ↓ (publishes: candidate.created)
4. Application Service (subscribes to candidate.created)
   ↓ (creates application if job mentioned in email)
   ↓ (publishes: application.created)
5. Matching Service (subscribes to application.created)
   ↓ (calculates match score)
   ↓ (publishes: match.calculated)
6. Workflow Service (subscribes to match.calculated)
   ↓ (creates review task if score > 70)
```

### Data Flow: Application Submission via Web Form

```
1. Public Portal → Application Service
   ↓ (POST /applications with resume file)
2. Application Service
   ↓ (uploads resume to MinIO)
   ↓ (publishes: application.created)
3. Parser Service (subscribes to application.created)
   ↓ (parses resume)
   ↓ (publishes: resume.parsed)
4. Candidate Service (subscribes to resume.parsed)
   ↓ (updates candidate with parsed data)
5. Matching Service (auto-triggered)
   ↓ (calculates score)
   ↓ (publishes: match.calculated)
6. Workflow Service
   ↓ (creates review task)
```

---

## Communication Patterns

### Synchronous Communication (REST)

**Client → API Gateway → Service**

- All external requests go through Traefik
- JWT validated at gateway
- Service-to-service calls use Kubernetes DNS
- Circuit breakers on all external calls

**Example**:
```
GET /candidates/123
→ Traefik validates JWT
→ Routes to candidate-service.ats-backend.svc.cluster.local
→ Returns JSON response
```

---

### Asynchronous Communication (Redis Streams)

**Event-Driven via Redis Streams**

**Producer**:
```python
await redis.xadd(
    'email-events',
    {
        'event': 'email.received',
        'email_id': '123',
        'from': 'applicant@example.com',
        'attachment_url': 's3://resumes/resume.pdf'
    }
)
```

**Consumer**:
```python
messages = await redis.xreadgroup(
    'GROUP', 'parser-workers', 'worker-1',
    'COUNT', 10,
    'BLOCK', 5000,
    'STREAMS', 'email-events', '>'
)

for stream, items in messages:
    for msg_id, fields in items:
        await process_event(fields)
        await redis.xack('email-events', 'parser-workers', msg_id)
```

**Benefits**:
- Guaranteed delivery (persistent)
- At-least-once semantics
- Consumer groups for parallel processing
- Automatic retry on failure

---

## Security Architecture

### Authentication & Authorization

**JWT Tokens**:
- Issued by auth service (future)
- Validated at API Gateway
- Claims: user_id, role, permissions

**RBAC Roles**:
- `admin` - Full access
- `recruiter` - Create jobs, review candidates
- `hiring_manager` - Review assigned candidates only
- `public` - Submit applications only

---

### Service-to-Service Security

**API Keys**:
- Each service has unique API key
- Stored in Kubernetes secrets
- Validated in middleware

---

### Secrets Management

**Kubernetes Secrets**:
```bash
kubectl create secret generic zoho-creds \
  --from-literal=api_key=xxx \
  -n ats-backend
```

**Mounted as env vars**:
```yaml
env:
- name: ZOHO_API_KEY
  valueFrom:
    secretKeyRef:
      name: zoho-creds
      key: api_key
```

---

### Network Security

**Network Policies**:
- Default deny all
- Explicit allow per service

**Firewall (UFW)**:
- Only expose necessary ports
- Block direct database access from internet

---

## Deployment Architecture

### Container Images

**Registry**: Docker Hub or GitHub Container Registry
**Naming**: `ats/<service-name>:<version>`
**Example**: `ats/email-service:1.0.0`

---

### Kubernetes Resources

**Per Service**:
- Deployment (2 replicas)
- Service (ClusterIP)
- Ingress (Traefik)
- ConfigMap (configuration)
- Secret (credentials)

---

### Deployment Strategy

**Rolling Update**:
```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxSurge: 1
    maxUnavailable: 0
```

**Health Checks**:
```yaml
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
```

---

## Observability

### Logging

**Loki** - Centralized log aggregation
**Promtail** - Log collector
**Format**: Structured JSON with correlation IDs

**Example**:
```json
{
  "timestamp": "2025-01-19T10:30:00Z",
  "level": "info",
  "service": "email-service",
  "correlation_id": "req-123-456",
  "message": "Email sent successfully",
  "email_id": "789",
  "recipient": "candidate@example.com"
}
```

---

### Metrics

**Prometheus** - Metrics collection
**Grafana** - Visualization

**Standard Metrics** (per service):
- `http_requests_total{service, method, status}`
- `http_request_duration_seconds{service, method}`
- `http_requests_in_flight{service}`
- Service-specific business metrics

---

### Distributed Tracing

**Correlation IDs**:
- Generated at API Gateway
- Propagated via `X-Correlation-ID` header
- Logged in all services
- Used to trace requests across services

---

### Dashboards

**Grafana Dashboards**:
1. **ATS Overview** - System health, request rates, errors
2. **Service Detail** - Per-service metrics
3. **Database Performance** - PostgreSQL/Redis/ArangoDB metrics
4. **Business Metrics** - Applications/day, match scores, pipeline stats

---

## Scalability & Performance

### Horizontal Scaling

**Auto-scaling** (HPA):
```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: email-service
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: email-service
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

---

### Caching Strategy

**Redis Cache**:
- Candidate search results (TTL: 5 min)
- Job listings (TTL: 10 min)
- Match scores (TTL: 1 hour)

**Cache Invalidation**:
- Event-driven (subscribe to update events)
- TTL-based expiration

---

### Performance Targets

- **API Response Time**: p95 < 200ms
- **Resume Parsing**: < 10s per document
- **Matching Calculation**: < 500ms per candidate
- **Web Page Load**: < 2s (p95)

---

## Disaster Recovery

### Backups

**Velero** - Kubernetes backup
**Schedule**: Daily at 2 AM
**Retention**: 30 days
**Storage**: MinIO

**Database Backups**:
- PostgreSQL: pg_dump daily
- Redis: AOF + RDB snapshots
- ArangoDB: Built-in backup

---

### Recovery Procedures

**RTO**: 4 hours
**RPO**: 1 hour

**Steps**:
1. Restore K8s resources from Velero
2. Restore databases from backups
3. Verify service health
4. Run smoke tests

---

## Compliance & Privacy

### Data Retention

- Candidate data: Retained until deleted by user or admin
- Application data: 2 years
- Logs: 30 days
- Backups: 30 days

### GDPR Compliance

- Right to deletion (DELETE /candidates/:id)
- Data export (GET /candidates/:id/export)
- Consent tracking (future)

---

**Last Updated**: 2025-01-19
**Version**: 1.0
**Maintained By**: ATS Development Team
