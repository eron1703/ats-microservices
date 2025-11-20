from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Optional
import asyncpg
import os
import httpx
from datetime import datetime

app = FastAPI(title="email-service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection pool
db_pool = None

class EmailRequest(BaseModel):
    application_id: int
    status: str

class DirectEmailRequest(BaseModel):
    to_email: EmailStr
    subject: str
    body: str
    template: Optional[str] = None

# Email templates
EMAIL_TEMPLATES = {
    "submitted": {
        "subject": "Application Received - {job_title}",
        "body": "Dear {candidate_name},\n\nThank you for applying to {job_title} at our company. We have received your application and will review it shortly.\n\nBest regards,\nThe Hiring Team"
    },
    "under_review": {
        "subject": "Application Under Review - {job_title}",
        "body": "Dear {candidate_name},\n\nYour application for {job_title} is currently under review. We will get back to you soon.\n\nBest regards,\nThe Hiring Team"
    },
    "interview": {
        "subject": "Interview Invitation - {job_title}",
        "body": "Dear {candidate_name},\n\nCongratulations! We would like to invite you for an interview for the {job_title} position.\n\nSomeone from our team will contact you shortly to schedule the interview.\n\nBest regards,\nThe Hiring Team"
    },
    "offer": {
        "subject": "Job Offer - {job_title}",
        "body": "Dear {candidate_name},\n\nWe are pleased to extend you an offer for the {job_title} position!\n\nOur HR team will reach out with the offer details.\n\nCongratulations!\nThe Hiring Team"
    },
    "rejected": {
        "subject": "Application Status - {job_title}",
        "body": "Dear {candidate_name},\n\nThank you for your interest in the {job_title} position. After careful consideration, we have decided to move forward with other candidates.\n\nWe appreciate the time you invested in the application process and wish you the best in your job search.\n\nBest regards,\nThe Hiring Team"
    },
    "hired": {
        "subject": "Welcome to the Team! - {job_title}",
        "body": "Dear {candidate_name},\n\nWelcome to the team! We're excited to have you join us as {job_title}.\n\nOur HR team will be in touch with onboarding details.\n\nLooking forward to working with you!\nThe Hiring Team"
    }
}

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
    return {"status": "healthy", "service": "email-service"}

@app.get("/ready")
async def ready():
    try:
        async with db_pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        return {"status": "ready"}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Database not ready: {str(e)}")

async def send_zoho_email(to_email: str, subject: str, body: str):
    """Send email via Zoho API (stub for now)"""
    # In production, this would use actual Zoho API credentials
    zoho_api_url = os.getenv("ZOHO_API_URL", "https://api.zoho.com/mail/v1/send")
    zoho_api_key = os.getenv("ZOHO_API_KEY", "")

    # For now, just log the email
    print(f"[EMAIL] To: {to_email}")
    print(f"[EMAIL] Subject: {subject}")
    print(f"[EMAIL] Body: {body}")
    print(f"[EMAIL] Would send via Zoho API in production")

    # Stub: Return success
    return {"sent": True, "email": to_email}

@app.post("/send-email")
async def send_application_status_email(email_request: EmailRequest):
    """Send status update email for an application"""
    try:
        async with db_pool.acquire() as conn:
            # Get application details with candidate and job info
            app_data = await conn.fetchrow(
                """
                SELECT
                    a.id, a.status,
                    c.first_name, c.last_name, c.email,
                    j.title as job_title
                FROM ats.applications a
                JOIN ats.candidates c ON a.candidate_id = c.id
                JOIN ats.jobs j ON a.job_id = j.id
                WHERE a.id = $1
                """,
                email_request.application_id
            )

            if not app_data:
                raise HTTPException(status_code=404, detail="Application not found")

            # Get email template
            template = EMAIL_TEMPLATES.get(email_request.status)
            if not template:
                raise HTTPException(status_code=400, detail=f"No template for status: {email_request.status}")

            # Format email
            candidate_name = f"{app_data['first_name']} {app_data['last_name']}"
            subject = template['subject'].format(
                job_title=app_data['job_title'],
                candidate_name=candidate_name
            )
            body = template['body'].format(
                candidate_name=candidate_name,
                job_title=app_data['job_title']
            )

            # Send email
            result = await send_zoho_email(app_data['email'], subject, body)

            # Log email in database
            await conn.execute(
                """
                INSERT INTO ats.email_logs (application_id, to_email, subject, body, status)
                VALUES ($1, $2, $3, $4, $5)
                """,
                email_request.application_id, app_data['email'], subject, body, "sent"
            )

            return {
                "message": "Email sent successfully",
                "to": app_data['email'],
                "subject": subject,
                "sent": True
            }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")

@app.post("/send-direct-email")
async def send_direct_email(email_request: DirectEmailRequest):
    """Send a direct email (not tied to application)"""
    try:
        result = await send_zoho_email(
            email_request.to_email,
            email_request.subject,
            email_request.body
        )

        async with db_pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO ats.email_logs (to_email, subject, body, status)
                VALUES ($1, $2, $3, $4)
                """,
                email_request.to_email, email_request.subject, email_request.body, "sent"
            )

        return {
            "message": "Email sent successfully",
            "to": email_request.to_email,
            "sent": True
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")

@app.get("/email-logs")
async def get_email_logs(application_id: Optional[int] = None, limit: int = 100):
    """Get email logs with optional application filter"""
    try:
        async with db_pool.acquire() as conn:
            if application_id:
                rows = await conn.fetch(
                    "SELECT * FROM ats.email_logs WHERE application_id = $1 ORDER BY sent_at DESC LIMIT $2",
                    application_id, limit
                )
            else:
                rows = await conn.fetch(
                    "SELECT * FROM ats.email_logs ORDER BY sent_at DESC LIMIT $1",
                    limit
                )

            return [dict(row) for row in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get email logs: {str(e)}")
