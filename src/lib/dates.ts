export const TIME_ZONE = "America/Argentina/Buenos_Aires";

/** Today's date in Argentina as YYYY-MM-DD. */
export function todayISO(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

export function addDaysISO(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Days from `todayIso` until the next birthday (0 = today). */
export function daysUntilBirthday(birthIso: string, todayIso: string) {
  const [, m, d] = birthIso.split("-").map(Number);
  const [y] = todayIso.split("-").map(Number);
  const today = Date.UTC(y, Number(todayIso.slice(5, 7)) - 1, Number(todayIso.slice(8, 10)));
  let next = Date.UTC(y, m - 1, d);
  if (next < today) next = Date.UTC(y + 1, m - 1, d);
  return Math.round((next - today) / 86_400_000);
}

/** Age the person turns on their next birthday (today included). */
export function nextAge(birthIso: string, todayIso: string) {
  const thisYear = Number(todayIso.slice(0, 4));
  const nextYear = birthIso.slice(5) >= todayIso.slice(5) ? thisYear : thisYear + 1;
  return nextYear - Number(birthIso.slice(0, 4));
}

export function ageOn(birthIso: string, todayIso: string) {
  const age = Number(todayIso.slice(0, 4)) - Number(birthIso.slice(0, 4));
  return todayIso.slice(5) < birthIso.slice(5) ? age - 1 : age;
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...opts });

/** "jueves 26 de noviembre" */
export function formatLongDate(iso: string) {
  return fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(`${iso}T12:00:00Z`));
}

/** "sáb 21 nov" */
export function formatShortDate(iso: string) {
  return fmt({ weekday: "short", day: "numeric", month: "short" })
    .format(new Date(`${iso}T12:00:00Z`))
    .replace(/\./g, "")
    .replace(",", "");
}

/** "18 nov, 21:40" in Argentina time */
export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(date)
    .replace(".", "");
}

/** "marzo 2025" */
export function formatMonthYear(date: Date) {
  return new Intl.DateTimeFormat("es-AR", { timeZone: TIME_ZONE, month: "long", year: "numeric" }).format(date);
}

export const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] as const;

/** Weekday (0 = Sunday) of a YYYY-MM-DD date. */
export function weekdayOf(iso: string) {
  return new Date(`${iso}T12:00:00Z`).getUTCDay();
}

/** The last `count` meeting days up to and including today, most recent first. */
export function recentMeetingDates(todayIso: string, days: number[], count: number) {
  const out: string[] = [];
  if (days.length === 0) return out;
  for (let back = 0; out.length < count && back < 7 * count; back++) {
    const iso = addDaysISO(todayIso, -back);
    if (days.includes(weekdayOf(iso))) out.push(iso);
  }
  return out;
}

/** "Sábados a las 19:30", "Miércoles y sábados a las 20:00" */
export function describeSchedule(days: number[], time: string | null) {
  if (days.length === 0) return null;
  const names = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => WEEKDAYS[d]!.toLowerCase());
  const plural = names.map((n) => (n.endsWith("s") ? n : `${n}s`));
  const list = plural.length > 1 ? `${plural.slice(0, -1).join(", ")} y ${plural.at(-1)}` : plural[0]!;
  const label = list[0]!.toUpperCase() + list.slice(1);
  return time ? `${label} a las ${time}` : label;
}
