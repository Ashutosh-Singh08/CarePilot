/**
 * Currency & Asia/Kolkata date/time formatting helpers.
 * All money values are stored as integer paise and converted to INR (₹) only on display.
 */

export function formatPaiseToInr(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) {
    return "Unknown / call to confirm";
  }
  const rupees = Math.round(paise / 100);
  if (rupees === 0) {
    return "₹0";
  }
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function formatHour12(hour: number): string {
  const suffix = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  return `${h12}:00 ${suffix}`;
}

export function formatKolkataDateTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return String(isoOrDate);
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatKolkataDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return String(isoOrDate);
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function addHoursIso(isoDate: string, hours: number): string {
  const d = new Date(isoDate);
  d.setHours(d.getHours() + hours);
  return d.toISOString();
}
