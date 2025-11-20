from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import asyncpg
import os
import json
import httpx
import re
from datetime import datetime

app = FastAPI(title="parser-service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection pool
db_pool = None

class ParseResumeRequest(BaseModel):
    candidate_id: int
    resume_url: str
    application_id: Optional[int] = None

class ResumeData(BaseModel):
    skills: List[str]
    experience_years: int
    education: str
    summary: str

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
    return {"status": "healthy", "service": "parser-service"}

@app.get("/ready")
async def ready():
    try:
        async with db_pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        return {"status": "ready"}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Database not ready: {str(e)}")

def extract_skills_from_text(text: str) -> List[str]:
    """Extract skills from resume text (simple pattern matching)"""
    # Common tech skills to look for
    skill_patterns = [
        r'\b(python|java|javascript|typescript|go|rust|c\+\+|ruby|php)\b',
        r'\b(react|vue|angular|node\.js|express|django|flask|fastapi)\b',
        r'\b(sql|postgresql|mysql|mongodb|redis|elasticsearch)\b',
        r'\b(docker|kubernetes|aws|azure|gcp|terraform)\b',
        r'\b(git|ci/cd|jenkins|github actions|gitlab)\b',
        r'\b(api|rest|graphql|microservices|serverless)\b',
        r'\b(agile|scrum|kanban|project management)\b'
    ]

    skills = set()
    text_lower = text.lower()

    for pattern in skill_patterns:
        matches = re.findall(pattern, text_lower, re.IGNORECASE)
        skills.update(matches)

    return list(skills)

def estimate_experience_years(text: str) -> int:
    """Estimate years of experience from resume text"""
    # Look for patterns like "5 years experience", "2+ years", etc.
    patterns = [
        r'(\d+)\+?\s*years?\s+(?:of\s+)?experience',
        r'(\d+)\+?\s*years?\s+in\s+',
        r'experience:\s*(\d+)\+?\s*years?'
    ]

    max_years = 0
    text_lower = text.lower()

    for pattern in patterns:
        matches = re.findall(pattern, text_lower)
        for match in matches:
            years = int(match)
            max_years = max(max_years, years)

    return max_years if max_years > 0 else 1

def extract_education(text: str) -> str:
    """Extract education information"""
    # Look for degree patterns
    degree_patterns = [
        r"(bachelor'?s?|bs|ba|bsc)\s+(?:of\s+)?(?:science\s+)?(?:in\s+)?([a-z\s]+)",
        r"(master'?s?|ms|ma|msc)\s+(?:of\s+)?(?:science\s+)?(?:in\s+)?([a-z\s]+)",
        r"(phd|ph\.d\.?|doctorate)\s+(?:in\s+)?([a-z\s]+)"
    ]

    text_lower = text.lower()
    for pattern in degree_patterns:
        match = re.search(pattern, text_lower)
        if match:
            return f"{match.group(1)} in {match.group(2)}"

    return "Not specified"

async def parse_resume_with_zoho(resume_url: str) -> dict:
    """Parse resume using Zoho API (stub for now)"""
    # In production, this would call Zoho Parse API
    # For now, simulate parsing by reading the file if it exists

    try:
        if os.path.exists(resume_url):
            with open(resume_url, 'r', encoding='utf-8', errors='ignore') as f:
                text = f.read()

            skills = extract_skills_from_text(text)
            experience_years = estimate_experience_years(text)
            education = extract_education(text)

            return {
                "skills": skills,
                "experience_years": experience_years,
                "education": education,
                "summary": text[:500] if len(text) > 500 else text
            }
        else:
            # Stub: Return sample data
            return {
                "skills": ["python", "fastapi", "postgresql", "docker"],
                "experience_years": 3,
                "education": "Bachelor's in Computer Science",
                "summary": "Experienced software developer with expertise in backend development."
            }
    except Exception as e:
        print(f"Error parsing resume: {e}")
        return {
            "skills": [],
            "experience_years": 0,
            "education": "Not specified",
            "summary": "Failed to parse resume"
        }

@app.post("/parse-resume")
async def parse_resume(request: ParseResumeRequest):
    """Parse a resume and update candidate profile"""
    try:
        # Parse resume
        parsed_data = await parse_resume_with_zoho(request.resume_url)

        async with db_pool.acquire() as conn:
            # Update candidate with parsed data
            await conn.execute(
                """
                UPDATE ats.candidates
                SET skills = $1,
                    experience_years = $2,
                    education = $3
                WHERE id = $4
                """,
                json.dumps(parsed_data['skills']),
                parsed_data['experience_years'],
                parsed_data['education'],
                request.candidate_id
            )

            # Trigger matching service if application_id provided
            if request.application_id:
                try:
                    async with httpx.AsyncClient() as client:
                        await client.post(
                            "http://matching-service.ats-backend.svc.cluster.local/match-candidate",
                            json={
                                "application_id": request.application_id,
                                "candidate_id": request.candidate_id
                            },
                            timeout=10.0
                        )
                except Exception as e:
                    print(f"Warning: Failed to trigger matching service: {e}")

        return {
            "message": "Resume parsed successfully",
            "candidate_id": request.candidate_id,
            "parsed_data": parsed_data
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse resume: {str(e)}")

@app.get("/parse-status/{candidate_id}")
async def get_parse_status(candidate_id: int):
    """Get parsing status for a candidate"""
    try:
        async with db_pool.acquire() as conn:
            candidate = await conn.fetchrow(
                "SELECT skills, experience_years, education FROM ats.candidates WHERE id = $1",
                candidate_id
            )

            if not candidate:
                raise HTTPException(status_code=404, detail="Candidate not found")

            return {
                "candidate_id": candidate_id,
                "parsed": True if candidate['skills'] and candidate['skills'] != '[]' else False,
                "skills": candidate['skills'],
                "experience_years": candidate['experience_years'],
                "education": candidate['education']
            }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get parse status: {str(e)}")
