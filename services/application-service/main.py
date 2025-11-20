from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import asyncpg
import os
import json
import httpx
from datetime import datetime

app = FastAPI(title="application-service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection pool
db_pool = None

class ApplicationStatus(BaseModel):
    status: str
    notes: Optional[str] = None

@app.on_event("startup")
async def startup():
    global db_pool
    db_url = os.getenv("POSTGRES_URL", "postgresql://flowmaster:flowmaster_secure_2025@postgres.databases.svc.cluster.local:5432/flowmaster")
    db_pool = await asyncpg.create_pool(db_url, min_size=1, max_size=10)

@app.on_event("shutdown")
async def shutdown():
    await db_pool.close()

@app.get("/health")
async def health():
    return {"status": "healthy", "service": "application-service"}

@app.get("/ready")
async def ready():
    try:
        async with db_pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        return {"status": "ready"}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Database not ready: {str(e)}")

@app.post("/applications")
async def submit_application(
    job_id: int = Form(...),
    first_name: str = Form(...),
    last_name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    location: str = Form(None),
    linkedin_url: str = Form(None),
    cover_letter: str = Form(None),
    resume: UploadFile = File(...)
):
    """Submit a job application with resume"""
    try:
        # Save resume file
        resume_path = f"/tmp/resumes/{job_id}_{email}_{resume.filename}"
        os.makedirs(os.path.dirname(resume_path), exist_ok=True)

        with open(resume_path, "wb") as f:
            content = await resume.read()
            f.write(content)

        async with db_pool.acquire() as conn:
            # Check if job exists
            job = await conn.fetchrow("SELECT id FROM ats.jobs WHERE id = $1 AND status = 'active'", job_id)
            if not job:
                raise HTTPException(status_code=404, detail="Job not found or not active")

            # Create or get candidate
            candidate = await conn.fetchrow(
                "SELECT id FROM ats.candidates WHERE email = $1",
                email
            )

            if not candidate:
                # Create new candidate
                candidate = await conn.fetchrow(
                    """
                    INSERT INTO ats.candidates (
                        first_name, last_name, email, phone, location,
                        linkedin_url, resume_url, skills, experience_years, source
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                    RETURNING id
                    """,
                    first_name, last_name, email, phone, location,
                    linkedin_url, resume_path, json.dumps([]), 0, "application"
                )

            candidate_id = candidate['id']

            # Create application
            application = await conn.fetchrow(
                """
                INSERT INTO ats.applications (
                    job_id, candidate_id, status, cover_letter, resume_url
                )
                VALUES ($1, $2, $3, $4, $5)
                RETURNING *
                """,
                job_id, candidate_id, "submitted", cover_letter, resume_path
            )

            # Trigger parser service to process resume
            try:
                async with httpx.AsyncClient() as client:
                    await client.post(
                        "http://parser-service.ats-backend.svc.cluster.local/parse-resume",
                        json={
                            "candidate_id": candidate_id,
                            "resume_url": resume_path,
                            "application_id": application['id']
                        },
                        timeout=5.0
                    )
            except Exception as e:
                print(f"Warning: Failed to trigger parser service: {e}")

            return dict(application)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to submit application: {str(e)}")

@app.get("/applications")
async def get_all_applications(
    job_id: Optional[int] = None,
    candidate_id: Optional[int] = None,
    status: Optional[str] = None
):
    """Get all applications with optional filters"""
    try:
        async with db_pool.acquire() as conn:
            query = """
                SELECT
                    a.*,
                    c.first_name, c.last_name, c.email, c.phone,
                    j.title as job_title, j.department
                FROM ats.applications a
                LEFT JOIN ats.candidates c ON a.candidate_id = c.id
                LEFT JOIN ats.jobs j ON a.job_id = j.id
                WHERE 1=1
            """
            params = []

            if job_id:
                params.append(job_id)
                query += f" AND a.job_id = ${len(params)}"

            if candidate_id:
                params.append(candidate_id)
                query += f" AND a.candidate_id = ${len(params)}"

            if status:
                params.append(status)
                query += f" AND a.status = ${len(params)}"

            query += " ORDER BY a.applied_at DESC"

            rows = await conn.fetch(query, *params)
            return [dict(row) for row in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get applications: {str(e)}")

@app.get("/applications/{application_id}")
async def get_application(application_id: int):
    """Get a specific application by ID"""
    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                SELECT
                    a.*,
                    c.first_name, c.last_name, c.email, c.phone, c.skills, c.experience_years,
                    j.title as job_title, j.department, j.hard_requirements, j.soft_requirements
                FROM ats.applications a
                LEFT JOIN ats.candidates c ON a.candidate_id = c.id
                LEFT JOIN ats.jobs j ON a.job_id = j.id
                WHERE a.id = $1
                """,
                application_id
            )
            if not row:
                raise HTTPException(status_code=404, detail="Application not found")
            return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get application: {str(e)}")

@app.patch("/applications/{application_id}/status")
async def update_application_status(application_id: int, status_update: ApplicationStatus):
    """Update application status"""
    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                UPDATE ats.applications
                SET status = $1,
                    notes = COALESCE($2, notes),
                    reviewed_at = CASE WHEN $1 != 'submitted' THEN CURRENT_TIMESTAMP ELSE reviewed_at END
                WHERE id = $3
                RETURNING *
                """,
                status_update.status, status_update.notes, application_id
            )
            if not row:
                raise HTTPException(status_code=404, detail="Application not found")

            # Trigger email notification
            try:
                async with httpx.AsyncClient() as client:
                    await client.post(
                        "http://email-service.ats-backend.svc.cluster.local/send-email",
                        json={
                            "application_id": application_id,
                            "status": status_update.status
                        },
                        timeout=5.0
                    )
            except Exception as e:
                print(f"Warning: Failed to send email notification: {e}")

            return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update application: {str(e)}")

@app.get("/applications/job/{job_id}/stats")
async def get_job_application_stats(job_id: int):
    """Get application statistics for a job"""
    try:
        async with db_pool.acquire() as conn:
            stats = await conn.fetchrow(
                """
                SELECT
                    COUNT(*) as total_applications,
                    COUNT(CASE WHEN status = 'submitted' THEN 1 END) as submitted,
                    COUNT(CASE WHEN status = 'under_review' THEN 1 END) as under_review,
                    COUNT(CASE WHEN status = 'interview' THEN 1 END) as interview,
                    COUNT(CASE WHEN status = 'offer' THEN 1 END) as offer,
                    COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
                    COUNT(CASE WHEN status = 'hired' THEN 1 END) as hired
                FROM ats.applications
                WHERE job_id = $1
                """,
                job_id
            )
            return dict(stats)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get statistics: {str(e)}")
