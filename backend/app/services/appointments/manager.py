from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.db_models import ReminderJob, VisitPlan


VALID_APPOINTMENT_STATES = {
    "Planned",
    "Requested",
    "Confirmed",
    "Attended",
    "Missed",
    "Cancelled",
    "Rescheduled",
}


async def cancel_pending_reminders(db: AsyncSession, visit_plan_id: str) -> int:
    """Cancel obsolete scheduled reminders when an appointment is missed, cancelled, or rescheduled."""
    result = await db.execute(
        select(ReminderJob).where(
            ReminderJob.visit_plan_id == visit_plan_id,
            ReminderJob.status == "Scheduled",
        )
    )
    jobs = result.scalars().all()
    for job in jobs:
        job.status = "Cancelled"
    return len(jobs)


def generate_ics_event(plan: VisitPlan, clinic_address: str) -> str:
    """Generate a downloadable iCalendar (.ics) event for a planned visit."""
    dt_str = plan.scheduled_date.replace("-", "")
    uid = f"carepilot-{plan.id}@carepilot.local"
    now_utc = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    return (
        "BEGIN:VCALENDAR\r\n"
        "VERSION:2.0\r\n"
        "PRODID:-//CarePilot//Healthcare Navigator//EN\r\n"
        "BEGIN:VEVENT\r\n"
        f"UID:{uid}\r\n"
        f"DTSTAMP:{now_utc}\r\n"
        f"DTSTART;VALUE=DATE:{dt_str}\r\n"
        f"SUMMARY:CarePilot Visit - {plan.clinic_name} ({plan.scheduled_time})\r\n"
        f"LOCATION:{clinic_address}\r\n"
        f"DESCRIPTION:Planned CarePilot healthcare visit (Status: {plan.status}). Est. known cost: INR {plan.estimated_total_paise // 100}.\r\n"
        "END:VEVENT\r\n"
        "END:VCALENDAR\r\n"
    )
