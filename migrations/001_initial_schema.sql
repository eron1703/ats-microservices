-- ATS Initial Schema
-- Create schema
CREATE SCHEMA IF NOT EXISTS ats;

-- Candidates table
CREATE TABLE IF NOT EXISTS ats.candidates (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    phone VARCHAR(50),
    github_url VARCHAR(500),
    linkedin_url VARCHAR(500),
    location VARCHAR(255),
    skills TEXT[],
    experience_years INTEGER,
    education JSONB,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Resumes table
CREATE TABLE IF NOT EXISTS ats.resumes (
    id SERIAL PRIMARY KEY,
    candidate_id INTEGER REFERENCES ats.candidates(id) ON DELETE CASCADE,
    file_url VARCHAR(1000) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_size INTEGER,
    parsed_text TEXT,
    parsing_status VARCHAR(50) DEFAULT 'pending',
    parsing_metadata JSONB,
    parsed_at TIMESTAMP,
    uploaded_at TIMESTAMP DEFAULT NOW()
);

-- Jobs table
CREATE TABLE IF NOT EXISTS ats.jobs (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(255),
    job_type VARCHAR(50),
    remote_policy VARCHAR(50),
    salary_min INTEGER,
    salary_max INTEGER,
    salary_currency VARCHAR(10) DEFAULT 'USD',
    hard_requirements JSONB NOT NULL,
    soft_requirements JSONB,
    status VARCHAR(50) DEFAULT 'open',
    created_by INTEGER,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    closed_at TIMESTAMP
);

-- Applications table
CREATE TABLE IF NOT EXISTS ats.applications (
    id SERIAL PRIMARY KEY,
    candidate_id INTEGER REFERENCES ats.candidates(id) ON DELETE CASCADE,
    job_id INTEGER REFERENCES ats.jobs(id) ON DELETE CASCADE,
    resume_id INTEGER REFERENCES ats.resumes(id),
    source VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'new',
    cover_letter TEXT,
    metadata JSONB,
    applied_at TIMESTAMP DEFAULT NOW(),
    reviewed_at TIMESTAMP,
    rejected_at TIMESTAMP,
    rejection_reason TEXT,
    CONSTRAINT unique_candidate_job UNIQUE(candidate_id, job_id)
);

-- Reviews table
CREATE TABLE IF NOT EXISTS ats.reviews (
    id SERIAL PRIMARY KEY,
    application_id INTEGER REFERENCES ats.applications(id) ON DELETE CASCADE,
    reviewer_id INTEGER,
    reviewer_name VARCHAR(255),
    score INTEGER CHECK (score >= 1 AND score <= 10),
    comments TEXT,
    review_type VARCHAR(50),
    decision VARCHAR(50),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Email log table
CREATE TABLE IF NOT EXISTS ats.email_log (
    id SERIAL PRIMARY KEY,
    zoho_message_id VARCHAR(255) UNIQUE,
    direction VARCHAR(10) NOT NULL,
    from_email VARCHAR(255) NOT NULL,
    to_email VARCHAR(255) NOT NULL,
    subject TEXT,
    body_text TEXT,
    body_html TEXT,
    attachments JSONB,
    candidate_id INTEGER REFERENCES ats.candidates(id),
    application_id INTEGER REFERENCES ats.applications(id),
    status VARCHAR(50),
    processed BOOLEAN DEFAULT FALSE,
    processed_at TIMESTAMP,
    received_at TIMESTAMP,
    sent_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Match scores table
CREATE TABLE IF NOT EXISTS ats.match_scores (
    id SERIAL PRIMARY KEY,
    candidate_id INTEGER REFERENCES ats.candidates(id) ON DELETE CASCADE,
    job_id INTEGER REFERENCES ats.jobs(id) ON DELETE CASCADE,
    overall_score DECIMAL(5,2) CHECK (overall_score >= 0 AND overall_score <= 100),
    semantic_score DECIMAL(5,2),
    hard_requirements_score DECIMAL(5,2),
    soft_requirements_score DECIMAL(5,2),
    explanation JSONB,
    calculated_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT unique_candidate_job_score UNIQUE(candidate_id, job_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_candidates_email ON ats.candidates(email);
CREATE INDEX IF NOT EXISTS idx_candidates_location ON ats.candidates(location);
CREATE INDEX IF NOT EXISTS idx_candidates_skills ON ats.candidates USING GIN(skills);
CREATE INDEX IF NOT EXISTS idx_resumes_candidate_id ON ats.resumes(candidate_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON ats.jobs(status);
CREATE INDEX IF NOT EXISTS idx_applications_candidate_id ON ats.applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_applications_job_id ON ats.applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON ats.applications(status);
CREATE INDEX IF NOT EXISTS idx_reviews_application_id ON ats.reviews(application_id);
CREATE INDEX IF NOT EXISTS idx_match_scores_job_id ON ats.match_scores(job_id);

-- Update timestamp function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers
DROP TRIGGER IF EXISTS update_candidates_updated_at ON ats.candidates;
CREATE TRIGGER update_candidates_updated_at
    BEFORE UPDATE ON ats.candidates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_jobs_updated_at ON ats.jobs;
CREATE TRIGGER update_jobs_updated_at
    BEFORE UPDATE ON ats.jobs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_reviews_updated_at ON ats.reviews;
CREATE TRIGGER update_reviews_updated_at
    BEFORE UPDATE ON ats.reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
