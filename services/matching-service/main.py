from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import asyncpg
import os
import json
from datetime import datetime

app = FastAPI(title="matching-service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection pool
db_pool = None

class MatchRequest(BaseModel):
    application_id: int
    candidate_id: int

class JobMatchRequest(BaseModel):
    candidate_id: int
    limit: int = 10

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
    return {"status": "healthy", "service": "matching-service"}

@app.get("/ready")
async def ready():
    try:
        async with db_pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        return {"status": "ready"}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Database not ready: {str(e)}")

def calculate_match_score(candidate_skills: List[str], job_requirements: dict, experience_years: int) -> int:
    """Calculate match score between candidate and job (0-100)"""
    score = 0

    # Parse job requirements
    hard_reqs = set(job_requirements.get('hard_requirements', []))
    soft_reqs = set(job_requirements.get('soft_requirements', []))

    # Convert candidate skills to set (case insensitive)
    candidate_skill_set = set(skill.lower() for skill in candidate_skills)

    # Hard requirements match (60% weight)
    if hard_reqs:
        hard_match = len([req for req in hard_reqs if req.lower() in candidate_skill_set]) / len(hard_reqs)
        score += hard_match * 60
    else:
        score += 30  # If no hard requirements, give partial score

    # Soft requirements match (30% weight)
    if soft_reqs:
        soft_match = len([req for req in soft_reqs if req.lower() in candidate_skill_set]) / len(soft_reqs)
        score += soft_match * 30
    else:
        score += 15  # If no soft requirements, give partial score

    # Experience factor (10% weight)
    min_experience = job_requirements.get('min_experience', 0)
    if experience_years >= min_experience:
        score += 10
    elif experience_years >= min_experience * 0.7:
        score += 5

    return min(int(score), 100)

@app.post("/match-candidate")
async def match_candidate(request: MatchRequest):
    """Calculate match score for a candidate's application"""
    try:
        async with db_pool.acquire() as conn:
            # Get candidate and job data
            data = await conn.fetchrow(
                """
                SELECT
                    c.skills, c.experience_years,
                    j.hard_requirements, j.soft_requirements, j.title
                FROM ats.applications a
                JOIN ats.candidates c ON a.candidate_id = c.id
                JOIN ats.jobs j ON a.job_id = j.id
                WHERE a.id = $1
                """,
                request.application_id
            )

            if not data:
                raise HTTPException(status_code=404, detail="Application not found")

            # Parse skills and requirements
            candidate_skills = json.loads(data['skills']) if data['skills'] else []
            hard_reqs = json.loads(data['hard_requirements']) if data['hard_requirements'] else []
            soft_reqs = json.loads(data['soft_requirements']) if data['soft_requirements'] else []

            job_requirements = {
                'hard_requirements': hard_reqs,
                'soft_requirements': soft_reqs,
                'min_experience': 0  # Could be extracted from job data
            }

            # Calculate match score
            match_score = calculate_match_score(
                candidate_skills,
                job_requirements,
                data['experience_years'] or 0
            )

            # Update application with match score
            await conn.execute(
                "UPDATE ats.applications SET match_score = $1 WHERE id = $2",
                match_score, request.application_id
            )

            return {
                "application_id": request.application_id,
                "candidate_id": request.candidate_id,
                "match_score": match_score,
                "job_title": data['title']
            }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to match candidate: {str(e)}")

@app.post("/find-matches")
async def find_job_matches(request: JobMatchRequest):
    """Find best job matches for a candidate"""
    try:
        async with db_pool.acquire() as conn:
            # Get candidate data
            candidate = await conn.fetchrow(
                "SELECT skills, experience_years FROM ats.candidates WHERE id = $1",
                request.candidate_id
            )

            if not candidate:
                raise HTTPException(status_code=404, detail="Candidate not found")

            # Get active jobs
            jobs = await conn.fetch(
                "SELECT id, title, department, hard_requirements, soft_requirements FROM ats.jobs WHERE status = 'active'"
            )

            # Calculate match scores for all jobs
            matches = []
            candidate_skills = json.loads(candidate['skills']) if candidate['skills'] else []

            for job in jobs:
                hard_reqs = json.loads(job['hard_requirements']) if job['hard_requirements'] else []
                soft_reqs = json.loads(job['soft_requirements']) if job['soft_requirements'] else []

                job_requirements = {
                    'hard_requirements': hard_reqs,
                    'soft_requirements': soft_reqs,
                    'min_experience': 0
                }

                match_score = calculate_match_score(
                    candidate_skills,
                    job_requirements,
                    candidate['experience_years'] or 0
                )

                if match_score >= 50:  # Only include jobs with 50%+ match
                    matches.append({
                        'job_id': job['id'],
                        'title': job['title'],
                        'department': job['department'],
                        'match_score': match_score
                    })

            # Sort by match score and limit
            matches.sort(key=lambda x: x['match_score'], reverse=True)
            matches = matches[:request.limit]

            return {
                "candidate_id": request.candidate_id,
                "total_matches": len(matches),
                "matches": matches
            }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to find matches: {str(e)}")

@app.get("/match-score/{application_id}")
async def get_match_score(application_id: int):
    """Get match score for an application"""
    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                "SELECT match_score FROM ats.applications WHERE id = $1",
                application_id
            )

            if not row:
                raise HTTPException(status_code=404, detail="Application not found")

            return {
                "application_id": application_id,
                "match_score": row['match_score']
            }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get match score: {str(e)}")
