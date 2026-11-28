import { requireMembership } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { getAttendanceSheet, getSiteSchedule, listMeetingsBetween } from "@/server/queries";
import { addDaysISO, formatLongDate, formatShortDate, recentMeetingDates, todayISO, weekdayOf } from "@/lib/dates";
import { eventLabel } from "@/lib/events";
import { AttendanceSheet } from "./attendance-sheet";

export const metadata = { title: "Asistencia · INVICTOS" };

export default async function AttendancePage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ fecha?: string }>;
}) {
  const [{ siteId }, { fecha }] = await Promise.all([params, searchParams]);
  const { site } = await requireMembership(siteId);
  const today = todayISO();
  const [{ meetingDays }, stored] = await Promise.all([
    getSiteSchedule(site.id),
    listMeetingsBetween(site.id, addDaysISO(today, -45), addDaysISO(today, 180)),
  ]);
  const byDate = new Map(stored.map((m) => [m.heldOn, m]));
  const events = stored.filter((m) => m.kind !== "meeting");

  // Attendance belongs to a meeting day or an event: propose those instead of
  // assuming today, and open on the most recent one.
  const regular = recentMeetingDates(today, meetingDays, 4);
  const pastEvents = events.filter((e) => e.heldOn <= today).slice(0, 3).map((e) => e.heldOn);
  const upcoming = events.filter((e) => e.heldOn > today).reverse().slice(0, 2).map((e) => e.heldOn);
  const proposed = [...new Set([...upcoming, ...regular, ...pastEvents])].sort().reverse();

  // A future date only makes sense for an event that was already created.
  const valid = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && (fecha <= today || upcoming.includes(fecha) || byDate.get(fecha)?.kind !== undefined);
  const heldOn = valid ? fecha : (proposed.find((d) => d <= today) ?? today);

  const sheet = await getAttendanceSheet(site.id, heldOn);
  const photos = await signPhotos(sheet.youths.map((y) => y.photoPath));
  const isEvent = sheet.kind !== "meeting";

  return (
    <AttendanceSheet
      key={`${heldOn}:${sheet.kind}:${sheet.name ?? ""}`}
      siteId={site.id}
      heldOn={heldOn}
      today={today}
      dateLabel={formatLongDate(heldOn)}
      eventName={isEvent ? eventLabel(sheet.kind, sheet.name) : null}
      alreadySaved={sheet.meetingId !== null}
      offSchedule={!isEvent && meetingDays.length > 0 && !meetingDays.includes(weekdayOf(heldOn))}
      dates={proposed.map((iso) => {
        const m = byDate.get(iso);
        const date = iso === today ? "hoy" : formatShortDate(iso);
        return {
          iso,
          label: m && m.kind !== "meeting" ? `${eventLabel(m.kind, m.name)} · ${date}` : capitalize(date),
          taken: !!m && m.present + m.absent > 0,
          upcoming: iso > today,
        };
      })}
      youths={sheet.youths.map((y) => ({
        id: y.id,
        name: `${y.firstName} ${y.lastName}`.trim(),
        photo: y.photoPath ? (photos[y.photoPath] ?? null) : null,
        status: y.status,
        hint: y.lastPresent ? `Última vez · ${formatShortDate(y.lastPresent)}` : "Todavía no vino",
      }))}
    />
  );
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
