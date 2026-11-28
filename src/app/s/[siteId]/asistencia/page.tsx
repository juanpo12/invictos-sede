import { requireMembership } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { datesWithAttendance, getAttendanceSheet, getSiteSchedule } from "@/server/queries";
import { formatLongDate, formatShortDate, recentMeetingDates, todayISO, weekdayOf } from "@/lib/dates";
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
  const { meetingDays } = await getSiteSchedule(site.id);

  // Attendance belongs to a meeting day: propose the latest ones instead of
  // assuming today, and open on the most recent.
  const proposed = recentMeetingDates(today, meetingDays, 4);
  const asked = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= today ? fecha : null;
  const heldOn = asked ?? proposed[0] ?? today;

  const [sheet, taken] = await Promise.all([getAttendanceSheet(site.id, heldOn), datesWithAttendance(site.id, proposed)]);
  const photos = await signPhotos(sheet.youths.map((y) => y.photoPath));

  return (
    <AttendanceSheet
      key={heldOn}
      siteId={site.id}
      heldOn={heldOn}
      today={today}
      dateLabel={formatLongDate(heldOn)}
      alreadySaved={sheet.meetingId !== null}
      offSchedule={meetingDays.length > 0 && !meetingDays.includes(weekdayOf(heldOn))}
      dates={proposed.map((iso) => ({ iso, label: iso === today ? `Hoy · ${formatShortDate(iso)}` : capitalize(formatShortDate(iso)), taken: taken.has(iso) }))}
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
