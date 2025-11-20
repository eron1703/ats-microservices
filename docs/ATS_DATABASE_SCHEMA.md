# ATS Database Schema

**Database Systems**: PostgreSQL, Redis, ArangoDB
**Version**: 1.0
**Date**: 2025-01-19

---

## Table of Contents

1. [PostgreSQL Schema](#postgresql-schema)
2. [Redis Data Structures](#redis-data-structures)
3. [ArangoDB Collections](#arangodb-collections)
4. [Data Relationships](#data-relationships)
5. [Indexes](#indexes)
6. [Migrations](#migrations)

---

## PostgreSQL Schema

### Connection Details
- **Host**: `postgres.databases.svc.cluster.local:5432`
- **Database**: `flowmaster`
- **Schema**: `ats`
- **User**: `flowmaster`

---

### Tables

#### 1. ats.candidates

Stores candidate profile information.

```sql
CREATE TABLE ats.candidates (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    phone VARCHAR(50),
    github_url VARCHAR(500),
    linkedin_url VARCHAR(500),
    location VARCHAR(255),
    skills TEXT[],  -- Array of skills
    experience_years INTEGER,
    education JSONB,  -- Structured education data
    metadata JSONB,  -- Additional parsed data
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_candidates_email ON ats.candidates(email);
CREATE INDEX idx_candidates_location ON ats.candidates(location);
CREATE INDEX idx_candidates_skills ON ats.candidates USING GIN(skills);
CREATE INDEX idx_candidates_created_at ON ats.candidates(created_at DESC);

-- Comments
COMMENT ON TABLE ats.candidates IS 'Candidate profiles with parsed resume data';
COMMENT ON COLUMN ats.candidates.skills IS 'Array of extracted skills';
COMMENT ON COLUMN ats.candidates.education IS 'JSON structure: [{degree, institution, year}]';
COMMENT ON COLUMN ats.candidates.metadata IS 'Additional data from resume parsing';
```

**Example Data**:
```json
{
    "id": 1,
    "email": "john.doe@example.com",
    "name": "John Doe",
    "phone": "+1234567890",
    "github_url": "https://github.com/johndoe",
    "linkedin_url": "https://linkedin.com/in/johndoe",
    "location": "San Francisco, CA",
    "skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "Kubernetes"],
    "experience_years": 5,
    "education": [
        {
            "degree": "B.S. Computer Science",
            "institution": "Stanford University",
            "year": 2018
        }
    ],
    "metadata": {
        "certifications": ["AWS Certified Solutions Architect"],
        "languages": ["English", "Spanish"]
    }
}
```

---

#### 2. ats.resumes

Stores resume files and parsing metadata.

```sql
CREATE TABLE ats.resumes (
    id SERIAL PRIMARY KEY,
    candidate_id INTEGER REFERENCES ats.candidates(id) ON DELETE CASCADE,
    file_url VARCHAR(1000) NOT NULL,  -- MinIO S3 URL
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL,  -- 'pdf' or 'docx'
    file_size INTEGER,  -- bytes
    parsed_text TEXT,  -- Extracted text
    parsing_status VARCHAR(50) DEFAULT 'pending',  -- 'pending', 'parsing', 'completed', 'failed'
    parsing_metadata JSONB,  -- Parser output, confidence scores
    parsed_at TIMESTAMP,
    uploaded_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_resumes_candidate_id ON ats.resumes(candidate_id);
CREATE INDEX idx_resumes_status ON ats.resumes(parsing_status);
CREATE INDEX idx_resumes_uploaded_at ON ats.resumes(uploaded_at DESC);

-- Full-text search on parsed text
CREATE INDEX idx_resumes_parsed_text_fts ON ats.resumes USING GIN(to_tsvector('english', parsed_text));

-- Comments
COMMENT ON TABLE ats.resumes IS 'Resume files and parsing results';
COMMENT ON COLUMN ats.resumes.file_url IS 'S3/MinIO URL for resume file';
COMMENT ON COLUMN ats.resumes.parsing_metadata IS 'Confidence scores, entities extracted, etc.';
```

---

#### 3. ats.jobs

Job postings with requirements.

```sql
CREATE TABLE ats.jobs (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(255),
    job_type VARCHAR(50),  -- 'full-time', 'part-time', 'contract', 'internship'
    remote_policy VARCHAR(50),  -- 'remote', 'hybrid', 'on-site'
    salary_min INTEGER,
    salary_max INTEGER,
    salary_currency VARCHAR(10) DEFAULT 'USD',
    hard_requirements JSONB NOT NULL,  -- Must-have requirements
    soft_requirements JSONB,  -- Nice-to-have requirements
    status VARCHAR(50) DEFAULT 'open',  -- 'open', 'closed', 'draft'
    created_by INTEGER,  -- User ID (future)
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    closed_at TIMESTAMP
);

-- Indexes
CREATE INDEX idx_jobs_status ON ats.jobs(status);
CREATE INDEX idx_jobs_location ON ats.jobs(location);
CREATE INDEX idx_jobs_created_at ON ats.jobs(created_at DESC);

-- Full-text search on description
CREATE INDEX idx_jobs_description_fts ON ats.jobs USING GIN(to_tsvector('english', description));

-- Comments
COMMENT ON TABLE ats.jobs IS 'Job postings with requirements and metadata';
COMMENT ON COLUMN ats.jobs.hard_requirements IS 'Array of must-have requirements';
COMMENT ON COLUMN ats.jobs.soft_requirements IS 'Array of nice-to-have requirements';
```

**Example Data**:
```json
{
    "id": 1,
    "title": "Senior Backend Engineer",
    "description": "We're looking for an experienced backend engineer...",
    "location": "San Francisco, CA",
    "job_type": "full-time",
    "remote_policy": "hybrid",
    "salary_min": 150000,
    "salary_max": 200000,
    "salary_currency": "USD",
    "hard_requirements": [
        "5+ years Python experience",
        "PostgreSQL expertise",
        "Microservices architecture",
        "Kubernetes production experience"
    ],
    "soft_requirements": [
        "FastAPI framework",
        "CI/CD experience",
        "Open source contributions"
    ],
    "status": "open"
}
```

---

#### 4. ats.applications

Links candidates to jobs with application metadata.

```sql
CREATE TABLE ats.applications (
    id SERIAL PRIMARY KEY,
    candidate_id INTEGER REFERENCES ats.candidates(id) ON DELETE CASCADE,
    job_id INTEGER REFERENCES ats.jobs(id) ON DELETE CASCADE,
    resume_id INTEGER REFERENCES ats.resumes(id),
    source VARCHAR(50) NOT NULL,  -- 'email', 'webform', 'manual'
    status VARCHAR(50) DEFAULT 'new',  -- 'new', 'reviewed', 'interview', 'offer', 'rejected', 'withdrawn'
    cover_letter TEXT,
    metadata JSONB,  -- Email subject, referral info, etc.
    applied_at TIMESTAMP DEFAULT NOW(),
    reviewed_at TIMESTAMP,
    rejected_at TIMESTAMP,
    rejection_reason TEXT,

    -- Prevent duplicate applications
    CONSTRAINT unique_candidate_job UNIQUE(candidate_id, job_id)
);

-- Indexes
CREATE INDEX idx_applications_candidate_id ON ats.applications(candidate_id);
CREATE INDEX idx_applications_job_id ON ats.applications(job_id);
CREATE INDEX idx_applications_status ON ats.applications(status);
CREATE INDEX idx_applications_source ON ats.applications(source);
CREATE INDEX idx_applications_applied_at ON ats.applications(applied_at DESC);

-- Comments
COMMENT ON TABLE ats.applications IS 'Candidate applications to jobs';
COMMENT ON COLUMN ats.applications.source IS 'How the application was submitted';
COMMENT ON COLUMN ats.applications.metadata IS 'Email subject, referral source, notes';
```

**Status Flow**:
```
new → reviewed → interview → offer
                        ↓
                    rejected
```

---

#### 5. ats.reviews

Recruiter reviews and ratings.

```sql
CREATE TABLE ats.reviews (
    id SERIAL PRIMARY KEY,
    application_id INTEGER REFERENCES ats.applications(id) ON DELETE CASCADE,
    reviewer_id INTEGER,  -- User ID (future)
    reviewer_name VARCHAR(255),
    score INTEGER CHECK (score >= 1 AND score <= 10),
    comments TEXT,
    review_type VARCHAR(50),  -- 'initial_screen', 'technical', 'final'
    decision VARCHAR(50),  -- 'proceed', 'reject', 'hold'
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_reviews_application_id ON ats.reviews(application_id);
CREATE INDEX idx_reviews_reviewer_id ON ats.reviews(reviewer_id);
CREATE INDEX idx_reviews_score ON ats.reviews(score);
CREATE INDEX idx_reviews_created_at ON ats.reviews(created_at DESC);

-- Comments
COMMENT ON TABLE ats.reviews IS 'Recruiter reviews and ratings';
COMMENT ON COLUMN ats.reviews.score IS 'Rating from 1-10';
```

---

#### 6. ats.email_log

Email communication log.

```sql
CREATE TABLE ats.email_log (
    id SERIAL PRIMARY KEY,
    zoho_message_id VARCHAR(255) UNIQUE,
    direction VARCHAR(10) NOT NULL,  -- 'inbound', 'outbound'
    from_email VARCHAR(255) NOT NULL,
    to_email VARCHAR(255) NOT NULL,
    subject TEXT,
    body_text TEXT,
    body_html TEXT,
    attachments JSONB,  -- Array of attachment metadata
    candidate_id INTEGER REFERENCES ats.candidates(id),
    application_id INTEGER REFERENCES ats.applications(id),
    status VARCHAR(50),  -- 'received', 'sent', 'failed', 'bounced'
    processed BOOLEAN DEFAULT FALSE,
    processed_at TIMESTAMP,
    received_at TIMESTAMP,
    sent_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_email_log_zoho_id ON ats.email_log(zoho_message_id);
CREATE INDEX idx_email_log_candidate_id ON ats.email_log(candidate_id);
CREATE INDEX idx_email_log_direction ON ats.email_log(direction);
CREATE INDEX idx_email_log_processed ON ats.email_log(processed);
CREATE INDEX idx_email_log_received_at ON ats.email_log(received_at DESC);

-- Comments
COMMENT ON TABLE ats.email_log IS 'All email communication via Zoho';
COMMENT ON COLUMN ats.email_log.direction IS 'inbound from candidates, outbound to candidates';
COMMENT ON COLUMN ats.email_log.attachments IS 'Array of {filename, size, url}';
```

---

#### 7. ats.match_scores

Cached matching scores.

```sql
CREATE TABLE ats.match_scores (
    id SERIAL PRIMARY KEY,
    candidate_id INTEGER REFERENCES ats.candidates(id) ON DELETE CASCADE,
    job_id INTEGER REFERENCES ats.jobs(id) ON DELETE CASCADE,
    overall_score DECIMAL(5,2) CHECK (overall_score >= 0 AND overall_score <= 100),
    semantic_score DECIMAL(5,2),  -- Embedding similarity
    hard_requirements_score DECIMAL(5,2),
    soft_requirements_score DECIMAL(5,2),
    explanation JSONB,  -- Detailed breakdown
    calculated_at TIMESTAMP DEFAULT NOW(),

    -- Only one score per candidate-job pair (update on recalculation)
    CONSTRAINT unique_candidate_job_score UNIQUE(candidate_id, job_id)
);

-- Indexes
CREATE INDEX idx_match_scores_candidate_id ON ats.match_scores(candidate_id);
CREATE INDEX idx_match_scores_job_id ON ats.match_scores(job_id);
CREATE INDEX idx_match_scores_overall ON ats.match_scores(overall_score DESC);
CREATE INDEX idx_match_scores_calculated_at ON ats.match_scores(calculated_at DESC);

-- Comments
COMMENT ON TABLE ats.match_scores IS 'Cached candidate-job matching scores';
COMMENT ON COLUMN ats.match_scores.explanation IS 'JSON breakdown of scoring factors';
```

**Example explanation**:
```json
{
    "overall": 87.5,
    "semantic_similarity": 0.82,
    "hard_requirements_met": 4,
    "hard_requirements_total": 4,
    "soft_requirements_met": 2,
    "soft_requirements_total": 3,
    "matched_skills": ["Python", "PostgreSQL", "Kubernetes", "FastAPI"],
    "missing_skills": ["AWS"],
    "strengths": ["Strong Python experience", "Production Kubernetes"],
    "concerns": ["No AWS experience mentioned"]
}
```

---

### Database Functions

#### Update Timestamp Trigger

```sql
-- Function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER update_candidates_updated_at
    BEFORE UPDATE ON ats.candidates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at
    BEFORE UPDATE ON ats.jobs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reviews_updated_at
    BEFORE UPDATE ON ats.reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

---

## Redis Data Structures

### Connection Details
- **Host**: `redis.databases.svc.cluster.local:6379`
- **Password**: `flowmaster_redis_2025`

---

### Streams (Event Bus)

#### 1. email-events

Email-related events.

```
Stream: email-events
Consumer Groups:
  - parser-workers (for resume parsing)
  - application-workers (for application creation)

Message Format:
{
    "event": "email.received",
    "email_id": "123",
    "from": "applicant@example.com",
    "subject": "Application for Senior Backend Engineer",
    "attachments": ["s3://ats-resumes/resume-123.pdf"],
    "timestamp": "2025-01-19T10:30:00Z"
}
```

---

#### 2. parse-events

Resume parsing events.

```
Stream: parse-events
Consumer Groups:
  - candidate-workers (for profile updates)

Message Format:
{
    "event": "resume.parsed",
    "resume_id": "456",
    "candidate_id": "789",
    "parsed_data": {
        "name": "John Doe",
        "email": "john@example.com",
        "skills": ["Python", "FastAPI"],
        ...
    },
    "confidence": 0.95,
    "timestamp": "2025-01-19T10:31:00Z"
}
```

---

#### 3. application-events

Application lifecycle events.

```
Stream: application-events
Consumer Groups:
  - matching-workers (for score calculation)
  - workflow-workers (for review creation)

Message Format:
{
    "event": "application.created",
    "application_id": "101",
    "candidate_id": "789",
    "job_id": "42",
    "source": "email",
    "timestamp": "2025-01-19T10:32:00Z"
}
```

---

#### 4. match-events

Matching score events.

```
Stream: match-events
Consumer Groups:
  - workflow-workers (for high-score notifications)

Message Format:
{
    "event": "match.calculated",
    "application_id": "101",
    "candidate_id": "789",
    "job_id": "42",
    "score": 87.5,
    "explanation": {...},
    "timestamp": "2025-01-19T10:33:00Z"
}
```

---

### Cache Keys

#### Candidate Search Results

```
Key: cache:candidates:search:{query_hash}
Type: String (JSON)
TTL: 300 seconds (5 minutes)
Value: Serialized search results
```

#### Job Listings

```
Key: cache:jobs:public
Type: String (JSON)
TTL: 600 seconds (10 minutes)
Value: Serialized public job listings
```

#### Match Scores

```
Key: cache:match:{candidate_id}:{job_id}
Type: String (JSON)
TTL: 3600 seconds (1 hour)
Value: Cached match score
```

---

### Session Storage

```
Key: session:{session_id}
Type: Hash
TTL: 86400 seconds (24 hours)
Fields:
  - user_id
  - role
  - created_at
  - last_accessed
```

---

## ArangoDB Collections

### Connection Details
- **Host**: `arangodb.databases.svc.cluster.local:8529`
- **Database**: `ats`
- **Root Password**: `flowmaster25!`

---

### Collections

#### 1. candidate_embeddings

Vector embeddings for candidates.

```javascript
// Document structure
{
    "_key": "candidate_789",  // Corresponds to PostgreSQL candidate.id
    "candidate_id": 789,
    "vector": [0.123, -0.456, 0.789, ...],  // 384-dim or 1536-dim vector
    "model": "all-MiniLM-L6-v2",  // or "text-embedding-3-small"
    "model_version": "v1",
    "source_text": "Python engineer with 5 years experience...",  // Text used for embedding
    "created_at": "2025-01-19T10:30:00Z",
    "updated_at": "2025-01-19T10:30:00Z"
}
```

**Indexes**:
```javascript
// Vector similarity index
db.candidate_embeddings.ensureIndex({
    type: "inverted",
    name: "vector_index",
    fields: ["vector[*]"]
});
```

---

#### 2. job_embeddings

Vector embeddings for jobs.

```javascript
// Document structure
{
    "_key": "job_42",
    "job_id": 42,
    "vector": [0.234, -0.567, 0.890, ...],
    "model": "all-MiniLM-L6-v2",
    "model_version": "v1",
    "source_text": "Senior Backend Engineer. Requirements: Python, FastAPI...",
    "created_at": "2025-01-19T10:30:00Z",
    "updated_at": "2025-01-19T10:30:00Z"
}
```

---

#### 3. match_results (Edge Collection - Optional)

Graph relationships between candidates and jobs.

```javascript
{
    "_from": "candidate_embeddings/candidate_789",
    "_to": "job_embeddings/job_42",
    "similarity_score": 0.87,
    "calculated_at": "2025-01-19T10:33:00Z"
}
```

---

### Vector Search Queries

#### Find Similar Candidates for Job

```javascript
// AQL query for semantic search
FOR candidate IN candidate_embeddings
    LET similarity = COSINE_SIMILARITY(candidate.vector, @job_vector)
    FILTER similarity > 0.7
    SORT similarity DESC
    LIMIT 100
    RETURN {
        candidate_id: candidate.candidate_id,
        similarity: similarity
    }
```

---

## Data Relationships

### Entity Relationship Diagram

```
candidates (1) ←→ (M) resumes
candidates (1) ←→ (M) applications ←→ (M) jobs
applications (1) ←→ (M) reviews
candidates (1) ←→ (M) email_log
applications (1) ←→ (M) email_log
candidates (1) ←→ (1) candidate_embeddings
jobs (1) ←→ (1) job_embeddings
(candidate, job) ←→ (1) match_scores
```

---

## Indexes

### Critical Indexes for Performance

**PostgreSQL**:
- `candidates.email` - Unique lookups, deduplication
- `applications.job_id` - List applications per job
- `match_scores.overall_score DESC` - Ranked candidate lists
- Full-text search on `resumes.parsed_text` and `jobs.description`

**ArangoDB**:
- Vector similarity index on embeddings

**Redis**:
- Automatic indexing for streams and keys

---

## Migrations

### Migration Strategy

**Tool**: Alembic (Python) or Flyway (SQL)

**Directory Structure**:
```
migrations/
├── versions/
│   ├── 001_initial_schema.sql
│   ├── 002_add_match_scores.sql
│   └── 003_add_email_log.sql
└── alembic.ini
```

### Initial Migration

```sql
-- migrations/versions/001_initial_schema.sql

-- Create schema
CREATE SCHEMA IF NOT EXISTS ats;

-- Create all tables (as defined above)
CREATE TABLE ats.candidates (...);
CREATE TABLE ats.resumes (...);
CREATE TABLE ats.jobs (...);
CREATE TABLE ats.applications (...);
CREATE TABLE ats.reviews (...);
CREATE TABLE ats.email_log (...);
CREATE TABLE ats.match_scores (...);

-- Create indexes
CREATE INDEX ...;

-- Create triggers
CREATE TRIGGER ...;
```

---

### Running Migrations

```bash
# Connect to PostgreSQL
kubectl exec -n databases postgres-0 -- psql -U flowmaster -d flowmaster

# Run migration
\i /path/to/migrations/001_initial_schema.sql
```

---

## Sample Data (Development/Testing)

### Seed Data Script

```sql
-- Insert sample candidate
INSERT INTO ats.candidates (email, name, phone, skills, experience_years)
VALUES (
    'john.doe@example.com',
    'John Doe',
    '+1234567890',
    ARRAY['Python', 'FastAPI', 'PostgreSQL', 'Docker', 'Kubernetes'],
    5
);

-- Insert sample job
INSERT INTO ats.jobs (title, description, location, hard_requirements, soft_requirements)
VALUES (
    'Senior Backend Engineer',
    'We are looking for an experienced backend engineer...',
    'San Francisco, CA',
    '["5+ years Python", "PostgreSQL", "Microservices", "Kubernetes"]'::jsonb,
    '["FastAPI", "CI/CD", "Open source contributions"]'::jsonb
);

-- Insert sample application
INSERT INTO ats.applications (candidate_id, job_id, source)
VALUES (1, 1, 'webform');
```

---

**Last Updated**: 2025-01-19
**Version**: 1.0
**Schema Owner**: ATS Development Team
