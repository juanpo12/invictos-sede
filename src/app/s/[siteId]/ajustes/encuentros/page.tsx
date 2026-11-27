import { requireMembership, hasRole } from "@/server/auth";
import { getSiteSchedule } from "@/server/queries";
import { describeSchedule } from "@/lib/dates";
import { BackLink } from "@/components/ui";
import { ScheduleEditor } from "./schedule-editor";

export const metadata = { title: "Encuentros · INVICTOS" };

export default async function MeetingsPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { site, role } = await requireMembership(siteId);
  const schedule = await getSiteSchedule(site.id);
  const canEdit = hasRole(role, "admin");

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-5 px-5 pt-12 lg:px-10 lg:pt-8">
      <BackLink href={`/s/${site.id}/ajustes`} label="Volver a Ajustes" />
      <div>
        <h1 className="text-[30px] font-semibold tracking-tight">Encuentros</h1>
        <p className="mt-1 text-sm text-muted">
          Días y horario de {site.name}. Ese día, a la mañana, le avisamos a cada servidor para que no se olvide de tomar asistencia.
        </p>
      </div>
      {canEdit ? (
        <ScheduleEditor siteId={site.id} initialDays={schedule.meetingDays} initialTime={schedule.meetingTime} />
      ) : (
        <p className="rounded-[18px] bg-surface px-4 py-4 text-base">
          {describeSchedule(schedule.meetingDays, schedule.meetingTime) ?? "Todavía no hay días cargados. Lo carga un administrador."}
        </p>
      )}
    </main>
  );
}
