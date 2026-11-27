import { requireMembership } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { getAttendanceSheet } from "@/server/queries";
import { formatLongDate, formatShortDate, todayISO } from "@/lib/dates";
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
  const heldOn = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= today ? fecha : today;

  const sheet = await getAttendanceSheet(site.id, heldOn);
  const photos = await signPhotos(sheet.youths.map((y) => y.photoPath));

  return (
    <AttendanceSheet
      key={heldOn}
      siteId={site.id}
      heldOn={heldOn}
      today={today}
      dateLabel={formatLongDate(heldOn)}
      youths={sheet.youths.map((y) => ({
        id: y.id,
        name: `${y.firstName} ${y.lastName}`,
        photo: y.photoPath ? (photos[y.photoPath] ?? null) : null,
        status: y.status,
        hint: y.lastPresent ? `Última vez · ${formatShortDate(y.lastPresent)}` : "Todavía no vino",
      }))}
    />
  );
}
