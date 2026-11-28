import Link from "next/link";
import { requireMembership } from "@/server/auth";
import { listMeetingsBetween } from "@/server/queries";
import { addDaysISO, formatLongDate, todayISO } from "@/lib/dates";
import { eventLabel } from "@/lib/events";
import { ChevronRight } from "@/components/icons";
import { BackLink, Chip } from "@/components/ui";

export const metadata = { title: "Historial de asistencia · INVICTOS" };

export default async function AttendanceHistoryPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { site } = await requireMembership(siteId);
  const today = todayISO();
  const all = await listMeetingsBetween(site.id, addDaysISO(today, -365), today);
  const days = all.filter((m) => m.present + m.absent > 0);
  const most = Math.max(1, ...days.map((m) => m.present));
  const base = `/s/${site.id}/asistencia`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-5 pt-12 lg:px-10 lg:pt-8">
      <BackLink href={base} label="Volver a Asistencia" />
      <header>
        <h1 className="text-[30px] font-semibold tracking-tight lg:text-[34px]">Historial</h1>
        <p className="mt-1 text-sm text-muted">Cuántos vinieron cada día, en el último año.</p>
      </header>

      {days.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-4 text-[15px] text-muted">Todavía no hay asistencias cargadas.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {days.map((m) => (
            <li key={m.heldOn}>
              <Link href={`${base}?fecha=${m.heldOn}`} className="flex items-center gap-3 rounded-2xl border border-line p-3.5">
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[15px] font-semibold first-letter:uppercase">{formatLongDate(m.heldOn)}</p>
                    {m.kind !== "meeting" && <Chip tone="off" dot={false}>{eventLabel(m.kind, m.name)}</Chip>}
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-ok" style={{ width: `${Math.round((m.present / most) * 100)}%` }} />
                  </div>
                </div>
                <p className="shrink-0 text-right text-sm text-muted">
                  <span className="text-lg font-semibold text-ink">{m.present}</span> vinieron
                  {m.absent > 0 && <span className="block text-[13px]">{m.absent} ausentes</span>}
                </p>
                <ChevronRight size={16} className="shrink-0 text-icon" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
