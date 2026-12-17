// Indonesian Rupiah, no decimals: 1800000 -> "Rp 1.800.000"
const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatIDR(amount: number): string {
  return idr.format(amount);
}

// Numbers like hours: trims trailing zeros (1.50 -> "1.5", 12.00 -> "12")
export function formatHours(hours: number): string {
  return Number(hours).toString();
}

const WIB = "Asia/Jakarta";

// Date + time in WIB, e.g. "10 Nov 2026, 09:00"
const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: WIB,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatDateTimeWIB(iso: string): string {
  return dateTime.format(new Date(iso));
}

const timeOnly = new Intl.DateTimeFormat("en-GB", {
  timeZone: WIB,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatTimeWIB(iso: string): string {
  return timeOnly.format(new Date(iso));
}

// Month label from a date like "2026-11-01" -> "November 2026"
export function formatMonth(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(d);
}

// The WIB (Asia/Jakarta) year-month of an instant, e.g. "2026-11".
// Used to match a lesson to the right monthly logbook.
const wibYearMonth = new Intl.DateTimeFormat("en-CA", {
  timeZone: WIB,
  year: "numeric",
  month: "2-digit",
});

export function wibMonthKey(iso: string): string {
  const parts = wibYearMonth.formatToParts(new Date(iso));
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  return `${year}-${month}`;
}
