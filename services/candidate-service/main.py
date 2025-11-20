from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Optional, List
import asyncpg
import os
import json
from datetime import datetime

app = FastAPI(title="candidate-service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection pool
db_pool = None

class Candidate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    location: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    skills: List[str]
    experience_years: int
    education: Optional[dict] = None
    metadata: Optional[dict] = None

class CandidateUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    skills: Optional[List[str]] = None
    experience_years: Optional[int] = None
    education: Optional[dict] = None
    metadata: Optional[dict] = None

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
    return {"status": "healthy", "service": "candidate-service"}

@app.get("/ready")
async def ready():
    try:
        async with db_pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        return {"status": "ready"}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Database not ready: {str(e)}")

@app.post("/candidates")
async def create_candidate(candidate: Candidate):
    """Create a new candidate profile"""
    try:
        async with db_pool.acquire() as conn:
            result = await conn.fetchrow(
                """
                INSERT INTO ats.candidates (
                    name, email, phone, location, github_url, linkedin_url,
                    skills, experience_years, education, metadata
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                RETURNING *
                """,
                candidate.name, candidate.email, candidate.phone, candidate.location,
                candidate.github_url, candidate.linkedin_url, candidate.skills,
                candidate.experience_years, json.dumps(candidate.education) if candidate.education else None,
                json.dumps(candidate.metadata) if candidate.metadata else None
            )
            return dict(result)
    except Exception as e:
        if "unique constraint" in str(e).lower():
            raise HTTPException(status_code=409, detail="Candidate with this email already exists")
        raise HTTPException(status_code=500, detail=f"Failed to create candidate: {str(e)}")

@app.get("/candidates")
async def get_all_candidates(search: Optional[str] = None):
    """Get all candidates with optional search"""
    try:
        async with db_pool.acquire() as conn:
            query = "SELECT * FROM ats.candidates WHERE 1=1"
            params = []

            if search:
                params.append(f"%{search}%")
                query += f" AND (name ILIKE ${len(params)} OR email ILIKE ${len(params)})"

            query += " ORDER BY created_at DESC"

            rows = await conn.fetch(query, *params)
            return [dict(row) for row in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get candidates: {str(e)}")

@app.get("/candidates/{candidate_id}")
async def get_candidate(candidate_id: int):
    """Get a specific candidate by ID"""
    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                "SELECT * FROM ats.candidates WHERE id = $1",
                candidate_id
            )
            if not row:
                raise HTTPException(status_code=404, detail="Candidate not found")
            return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get candidate: {str(e)}")

@app.get("/candidates/email/{email}")
async def get_candidate_by_email(email: str):
    """Get a candidate by email address"""
    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                "SELECT * FROM ats.candidates WHERE email = $1",
                email
            )
            if not row:
                raise HTTPException(status_code=404, detail="Candidate not found")
            return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get candidate: {str(e)}")

@app.patch("/candidates/{candidate_id}")
async def update_candidate(candidate_id: int, candidate_update: CandidateUpdate):
    """Update a candidate profile"""
    try:
        async with db_pool.acquire() as conn:
            # Build dynamic update query
            updates = []
            params = []
            param_count = 1

            for field, value in candidate_update.dict(exclude_unset=True).items():
                if value is not None:
                    if field == 'skills':
                        params.append(json.dumps(value))
                    else:
                        params.append(value)
                    updates.append(f"{field} = ${param_count}")
                    param_count += 1

            if not updates:
                raise HTTPException(status_code=400, detail="No fields to update")

            params.append(candidate_id)
            query = f"UPDATE ats.candidates SET {', '.join(updates)} WHERE id = ${param_count} RETURNING *"

            row = await conn.fetchrow(query, *params)
            if not row:
                raise HTTPException(status_code=404, detail="Candidate not found")
            return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update candidate: {str(e)}")

@app.delete("/candidates/{candidate_id}")
async def delete_candidate(candidate_id: int):
    """Delete a candidate profile"""
    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                "DELETE FROM ats.candidates WHERE id = $1 RETURNING id",
                candidate_id
            )
            if not row:
                raise HTTPException(status_code=404, detail="Candidate not found")
            return {"message": "Candidate deleted successfully", "id": row['id']}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete candidate: {str(e)}")
