from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import asyncpg
import os
import httpx
import json
from datetime import datetime, timedelta

app = FastAPI(title="workflow-service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection pool
db_pool = None

class WorkflowTrigger(BaseModel):
    trigger_type: str  # "application_submitted", "status_changed", "scheduled"
    entity_id: int  # application_id, job_id, etc.
    data: Optional[dict] = None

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
    return {"status": "healthy", "service": "workflow-service"}

@app.get("/ready")
async def ready():
    try:
        async with db_pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        return {"status": "ready"}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Database not ready: {str(e)}")

async def trigger_parser_workflow(application_id: int):
    """Trigger resume parsing workflow"""
    try:
        async with db_pool.acquire() as conn:
            app_data = await conn.fetchrow(
                """
                SELECT candidate_id, resume_url
                FROM ats.applications
                WHERE id = $1
                """,
                application_id
            )

            if app_data and app_data['resume_url']:
                async with httpx.AsyncClient() as client:
                    await client.post(
                        "http://parser-service.ats-backend.svc.cluster.local/parse-resume",
                        json={
                            "candidate_id": app_data['candidate_id'],
                            "resume_url": app_data['resume_url'],
                            "application_id": application_id
                        },
                        timeout=15.0
                    )
                return True
    except Exception as e:
        print(f"Parser workflow error: {e}")
    return False

async def trigger_matching_workflow(application_id: int, candidate_id: int):
    """Trigger candidate-job matching workflow"""
    try:
        async with httpx.AsyncClient() as client:
            await client.post(
                "http://matching-service.ats-backend.svc.cluster.local/match-candidate",
                json={
                    "application_id": application_id,
                    "candidate_id": candidate_id
                },
                timeout=15.0
            )
        return True
    except Exception as e:
        print(f"Matching workflow error: {e}")
    return False

async def trigger_email_workflow(application_id: int, status: str):
    """Trigger email notification workflow"""
    try:
        async with httpx.AsyncClient() as client:
            await client.post(
                "http://email-service.ats-backend.svc.cluster.local/send-email",
                json={
                    "application_id": application_id,
                    "status": status
                },
                timeout=10.0
            )
        return True
    except Exception as e:
        print(f"Email workflow error: {e}")
    return False

@app.post("/trigger-workflow")
async def trigger_workflow(trigger: WorkflowTrigger):
    """Trigger a workflow based on event"""
    try:
        workflow_steps = []

        if trigger.trigger_type == "application_submitted":
            # Application submission workflow
            application_id = trigger.entity_id

            # Step 1: Parse resume
            parser_success = await trigger_parser_workflow(application_id)
            workflow_steps.append({"step": "parse_resume", "success": parser_success})

            # Step 2: Send confirmation email
            email_success = await trigger_email_workflow(application_id, "submitted")
            workflow_steps.append({"step": "send_email", "success": email_success})

            # Step 3: Calculate match score (triggered by parser)
            # This is handled by parser service calling matching service

        elif trigger.trigger_type == "status_changed":
            # Status change workflow
            application_id = trigger.entity_id
            new_status = trigger.data.get("status", "unknown") if trigger.data else "unknown"

            # Send status update email
            email_success = await trigger_email_workflow(application_id, new_status)
            workflow_steps.append({"step": "send_status_email", "success": email_success})

        elif trigger.trigger_type == "scheduled":
            # Scheduled workflows (e.g., remind recruiters, archive old applications)
            workflow_steps.append({"step": "scheduled_task", "success": True})

        # Log workflow execution
        async with db_pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO ats.workflow_logs (trigger_type, entity_id, steps, status)
                VALUES ($1, $2, $3, $4)
                """,
                trigger.trigger_type, trigger.entity_id,
                json.dumps(workflow_steps), "completed"
            )

        return {
            "message": "Workflow triggered successfully",
            "trigger_type": trigger.trigger_type,
            "entity_id": trigger.entity_id,
            "steps": workflow_steps
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to trigger workflow: {str(e)}")

@app.get("/workflow-logs")
async def get_workflow_logs(entity_id: Optional[int] = None, limit: int = 100):
    """Get workflow execution logs"""
    try:
        async with db_pool.acquire() as conn:
            if entity_id:
                rows = await conn.fetch(
                    "SELECT * FROM ats.workflow_logs WHERE entity_id = $1 ORDER BY triggered_at DESC LIMIT $2",
                    entity_id, limit
                )
            else:
                rows = await conn.fetch(
                    "SELECT * FROM ats.workflow_logs ORDER BY triggered_at DESC LIMIT $1",
                    limit
                )

            return [dict(row) for row in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get workflow logs: {str(e)}")

@app.post("/auto-review-applications")
async def auto_review_applications(job_id: Optional[int] = None):
    """Automatically review applications based on match scores"""
    try:
        async with db_pool.acquire() as conn:
            query = """
                SELECT id, match_score, candidate_id
                FROM ats.applications
                WHERE status = 'submitted'
            """
            params = []

            if job_id:
                params.append(job_id)
                query += f" AND job_id = ${len(params)}"

            applications = await conn.fetch(query, *params)

            reviewed = 0
            for app in applications:
                if app['match_score'] is not None:
                    new_status = None

                    # Auto-approve high matches
                    if app['match_score'] >= 80:
                        new_status = "under_review"
                    # Auto-reject very low matches
                    elif app['match_score'] < 30:
                        new_status = "rejected"

                    if new_status:
                        await conn.execute(
                            "UPDATE ats.applications SET status = $1, reviewed_at = CURRENT_TIMESTAMP WHERE id = $2",
                            new_status, app['id']
                        )

                        # Trigger email notification
                        await trigger_email_workflow(app['id'], new_status)
                        reviewed += 1

            return {
                "message": f"Auto-reviewed {reviewed} applications",
                "reviewed_count": reviewed,
                "total_applications": len(applications)
            }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to auto-review applications: {str(e)}")
