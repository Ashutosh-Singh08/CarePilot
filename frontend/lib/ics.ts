import type { VisitPlan } from "@/types";

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function parseSlotTo24Hour(timeLabel: string): { hour: number; minute: number } {
  const match = timeLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return { hour: 19, minute: 30 };
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === "PM" && hour !== 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;
  return { hour, minute };
}

function formatIcsLocalDateTime(dateStr: string, hour: number, minute: number): string {
  const cleanDate = dateStr.replace(/-/g, "");
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${cleanDate}T${hh}${mm}00`;
}

export function generateVisitIcs(plan: VisitPlan): string {
  const { hour, minute } = parseSlotTo24Hour(plan.scheduled_time);
  const startLocal = formatIcsLocalDateTime(plan.scheduled_date, hour, minute);
  const endHour = minute + 30 >= 60 ? (hour + 1) % 24 : hour;
  const endMinute = (minute + 30) % 60;
  const endLocal = formatIcsLocalDateTime(plan.scheduled_date, endHour, endMinute);

  const nowStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const summary = `CarePilot Visit Plan (Simulated): ${plan.clinic_name}`;
  const description = [
    "CarePilot Non-Clinical Healthcare Navigation Reminder (Demo / Sample Data).",
    `Status: ${plan.status}`,
    `Mode: ${plan.consultation_mode === "online" ? "Online Teleconsultation" : "In-person visit"}`,
    "Bring your Doctor Handoff PDF summary.",
    plan.notes ? `Notes: ${plan.notes}` : "",
  ]
    .filter(Boolean)
    .join("\\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CarePilot//Healthcare Navigator Demo//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${plan.id}@carepilot.demo`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;TZID=Asia/Kolkata:${startLocal}`,
    `DTEND;TZID=Asia/Kolkata:${endLocal}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(plan.clinic_address)}`,
    `DESCRIPTION:${description}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadVisitIcs(plan: VisitPlan): void {
  const content = generateVisitIcs(plan);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `carepilot-visit-${plan.scheduled_date}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
