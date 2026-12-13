from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.db_models import AuditEvent, ReminderJob, VisitPlan

MAX_REMINDER_RETRIES = 3


async def process_due_reminders(db: AsyncSession, simulate_failure: bool = False) -> dict:
    """Process scheduled reminder jobs with retry limits and explicit delivery status.
    An unanswered reminder never marks an appointment as Missed.
    """
    jobs = (
        await db.execute(
            select(ReminderJob).where(ReminderJob.status.in_(["Scheduled", "RetryPending"]))
        )
    ).scalars().all()

    delivered = 0
    retrying = 0
    failed = 0

    for job in jobs:
        plan = await db.get(VisitPlan, job.visit_plan_id)
        if not plan or plan.status in ("Cancelled", "Missed", "Attended"):
            job.status = "Cancelled"
            continue

        job.attempts += 1
        if simulate_failure:
            if job.attempts >= MAX_REMINDER_RETRIES:
                job.status = "Failed"
                failed += 1
            else:
                job.status = "RetryPending"
                retrying += 1
        else:
            job.status = "Delivered"
            delivered += 1

        db.add(
            AuditEvent(
                event_type="reminder_dispatch",
                session_id=plan.session_id,
                metadata_redacted={"job_id": job.id, "channel": job.channel, "status": job.status, "attempts": job.attempts},
            )
        )

    await db.commit()
    return {"processed": len(jobs), "delivered": delivered, "retrying": retrying, "failed": failed}
