from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import asyncpg
import os
import json
from datetime import datetime

app = FastAPI(title="job-service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection pool
db_pool = None

class Job(BaseModel):
    title: str
    description: str
    department: str
    location: str
    employment_type: str
    salary_range: Optional[str] = None
    hard_requirements: List[str]
    soft_requirements: List[str]
    posted_by: str
    status: str = "active"

class JobUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    employment_type: Optional[str] = None
    salary_range: Optional[str] = None
    hard_requirements: Optional[List[str]] = None
    soft_requirements: Optional[List[str]] = None
    status: Optional[str] = None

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
    return {"status": "healthy", "service": "job-service"}

@app.get("/ready")
async def ready():
    try:
        async with db_pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        return {"status": "ready"}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Database not ready: {str(e)}")

@app.post("/jobs")
async def create_job(job: Job):
    """Create a new job posting"""
    try:
        async with db_pool.acquire() as conn:
            result = await conn.fetchrow(
                """
                INSERT INTO ats.jobs (
                    title, description, department, location, employment_type,
                    salary_range, hard_requirements, soft_requirements, posted_by, status
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                RETURNING id, title, description, department, location, employment_type,
                          salary_range, hard_requirements, soft_requirements, posted_by, status, created_at
                """,
                job.title, job.description, job.department, job.location, job.employment_type,
                job.salary_range, json.dumps(job.hard_requirements), json.dumps(job.soft_requirements),
                job.posted_by, job.status
            )
            return dict(result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create job: {str(e)}")

@app.get("/jobs")
async def get_all_jobs(status: Optional[str] = None, department: Optional[str] = None):
    """Get all jobs with optional filters"""
    try:
        async with db_pool.acquire() as conn:
            query = "SELECT * FROM ats.jobs WHERE 1=1"
            params = []

            if status:
                params.append(status)
                query += f" AND status = ${len(params)}"

            if department:
                params.append(department)
                query += f" AND department = ${len(params)}"

            query += " ORDER BY created_at DESC"

            rows = await conn.fetch(query, *params)
            return [dict(row) for row in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get jobs: {str(e)}")

@app.get("/jobs/public")
async def get_public_jobs():
    """Get all active jobs for public portal"""
    try:
        async with db_pool.acquire() as conn:
            rows = await conn.fetch(
                "SELECT id, title, description, department, location, employment_type, salary_range, created_at FROM ats.jobs WHERE status = 'active' ORDER BY created_at DESC"
            )
            return [dict(row) for row in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get public jobs: {str(e)}")

@app.get("/jobs/{job_id}")
async def get_job(job_id: int):
    """Get a specific job by ID"""
    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                "SELECT * FROM ats.jobs WHERE id = $1",
                job_id
            )
            if not row:
                raise HTTPException(status_code=404, detail="Job not found")
            return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get job: {str(e)}")

@app.patch("/jobs/{job_id}")
async def update_job(job_id: int, job_update: JobUpdate):
    """Update a job posting"""
    try:
        async with db_pool.acquire() as conn:
            # Build dynamic update query
            updates = []
            params = []
            param_count = 1

            for field, value in job_update.dict(exclude_unset=True).items():
                if value is not None:
                    if field in ('hard_requirements', 'soft_requirements'):
                        params.append(json.dumps(value))
                    else:
                        params.append(value)
                    updates.append(f"{field} = ${param_count}")
                    param_count += 1

            if not updates:
                raise HTTPException(status_code=400, detail="No fields to update")

            params.append(job_id)
            query = f"UPDATE ats.jobs SET {', '.join(updates)} WHERE id = ${param_count} RETURNING *"

            row = await conn.fetchrow(query, *params)
            if not row:
                raise HTTPException(status_code=404, detail="Job not found")
            return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update job: {str(e)}")

@app.delete("/jobs/{job_id}")
async def delete_job(job_id: int):
    """Delete a job posting (soft delete by setting status to 'deleted')"""
    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                "UPDATE ats.jobs SET status = 'deleted' WHERE id = $1 RETURNING id",
                job_id
            )
            if not row:
                raise HTTPException(status_code=404, detail="Job not found")
            return {"message": "Job deleted successfully", "id": row['id']}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete job: {str(e)}")
