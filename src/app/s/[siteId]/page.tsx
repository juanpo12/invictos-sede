import Link from "next/link";
import { requireMembership, hasRole } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { getDashboard, getSiteSchedule } from "@/server/queries";
import { addDaysISO, formatLongDate, formatShortDate, nextAge, weekdayOf, WEEKDAYS } from "@/lib/dates";
import { eventLabel } from "@/lib/events";
import { AlertCard } from "@/components/alert-card";
import { AttendanceIcon, BellIcon, CheckIcon, ChevronDown, SearchIcon, ServerIcon, UserPlusIcon } from "@/components/icons";
import { Avatar, buttonStyles, SectionTitle, SubtleLink } from "@/components/ui";

export default async function HomePage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { user, site, role } = await requireMembership(siteId);
  const [data, schedule] = await Promise.all([getDashboard(site.id, user.id), getSiteSchedule(site.id)]);
  const photos = await signPhotos([...data.todo.map((a) => a.youthPhoto), ...data.birthdays.map((b) => b.photoPath)]);
  const base = `/s/${site.id}`;
  const marked = data.present + data.absent;
  const meetingLabel = describeToday(data.today, schedule.meetingDays, schedule.meetingTime);

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-5 px-5 pt-14 lg:px-10 lg:pt-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] font-bold tracking-[.3em] lg:hidden">INVICTOS</p>
          <p className="text-[13px] text-muted first-letter:uppercase">{formatLongDate(data.today)}</p>
          <h1 className="text-[32px] font-semibold tracking-tight lg:text-[34px]">Hola, {user.fullName.split(" ")[0]}</h1>
          <Link href="/sedes?elegir=1" className="mt-0.5 flex h-8 items-center gap-1.5 self-start rounded-full bg-surface pr-3 pl-2.5 text-sm font-medium lg:hidden">
            <span className="h-2 w-2 rounded-full bg-ink" />
            {site.name}
            <ChevronDown size={14} className="text-muted" />
          </Link>
        </div>
        <Link href={`${base}/ajustes`} aria-label="Ajustes y perfil" className="lg:hidden">
          <Avatar name={user.fullName} size={44} />
        </Link>
        <Link href={`${base}/asistencia`} className={`${buttonStyles.primary} h-12 text-[15px] max-lg:hidden`}>
          <CheckIcon size={18} />
          Tomar asistencia
        </Link>
      </header>

      <Link href={`${base}/jovenes`} className="flex h-12 items-center gap-2.5 rounded-[14px] bg-surface px-4 text-base text-muted">
        <SearchIcon size={18} className="text-icon" />
        Buscar un joven
      </Link>

      <div className="grid gap-5 lg:grid-cols-[3fr_2fr] lg:gap-6">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3.5 rounded-[20px] border border-line p-[18px]">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-semibold">Hoy</p>
              <p className="text-[13px] text-muted">
                {data.attendanceTaken ? `${marked} marcados` : (meetingLabel ?? "Sin asistencia todavía")}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <Stat value={data.present} label="Asistieron" dot="bg-ok" tone="text-ok-ink" />
              <Stat value={data.absent} label="Ausentes" dot="bg-icon" tone="text-muted" />
              <Stat value={data.openAlerts} label="Alertas" dot="bg-warn" tone="text-warn-ink" />
            </div>
            <div className="flex h-1.5 overflow-hidden rounded-full bg-surface">
              <span className="bg-ok transition-all" style={{ width: `${marked ? Math.round((data.present / marked) * 100) : 0}%` }} />
            </div>
          </section>

          <Link href={`${base}/asistencia`} className={`${buttonStyles.primary} lg:hidden`}>
            <CheckIcon size={20} />
            Tomar asistencia
          </Link>

          <div className="grid grid-cols-3 gap-2.5">
            <QuickAction href={`${base}/jovenes/nuevo`} label="Agregar joven" Icon={UserPlusIcon} />
            <QuickAction href={`${base}/alertas`} label="Alertas" Icon={BellIcon} />
            {hasRole(role, "admin") ? (
              <QuickAction href={`${base}/servidores`} label="Servidores" Icon={ServerIcon} />
            ) : (
              <QuickAction href={`${base}/jovenes`} label="Jóvenes" Icon={AttendanceIcon} />
            )}
          </div>

          <section className="flex flex-col gap-2.5">
            <SectionTitle action={<SubtleLink href={`${base}/alertas`}>Ver todas</SubtleLink>}>Para hoy</SectionTitle>
            {data.todo.length === 0 && <p className="rounded-2xl bg-surface px-4 py-4 text-[15px] text-muted">Nada pendiente.</p>}
            {data.todo.map((a) => (
              <AlertCard key={a.id} siteId={site.id} alert={a} photo={a.youthPhoto ? photos[a.youthPhoto] : null} compact />
            ))}
          </section>
        </div>

        <div className="flex flex-col gap-5">
        {data.upcomingEvents.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <SectionTitle>Próximos eventos</SectionTitle>
            {data.upcomingEvents.map((e) => (
              <Link key={e.heldOn} href={`${base}/asistencia?fecha=${e.heldOn}`} className="flex items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3.5">
                <span className="truncate text-[15px] font-semibold">{eventLabel(e.kind, e.name)}</span>
                <span className="shrink-0 text-[13px] text-muted">{e.heldOn === data.today ? "Hoy" : formatShortDate(e.heldOn)}</span>
              </Link>
            ))}
          </section>
        )}
        <section className="flex flex-col gap-2.5">
          <SectionTitle action={<span className="text-[13px] text-muted">7 días</span>}>Próximos cumpleaños</SectionTitle>
          {data.birthdays.length === 0 ? (
            <p className="rounded-2xl bg-surface px-4 py-4 text-[15px] text-muted">No hay cumpleaños esta semana.</p>
          ) : (
            <div className="no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0">
              {data.birthdays.map((b) => (
                <Link
                  key={b.id}
                  href={`${base}/jovenes/${b.id}`}
                  className="flex w-28 shrink-0 flex-col items-center gap-2 rounded-2xl border border-line px-2.5 py-3.5 text-center lg:w-auto lg:flex-row lg:px-4 lg:text-left"
                >
                  <Avatar name={`${b.firstName} ${b.lastName}`} src={b.photoPath ? photos[b.photoPath] : null} size={52} />
                  <span className="flex flex-col gap-0.5 lg:flex-1">
                    <span className="text-sm font-semibold">{b.firstName}</span>
                    <span className={b.inDays === 0 ? "text-xs font-medium text-ok-ink" : "text-xs text-muted"}>
                      {b.inDays === 0 ? "Hoy" : b.inDays === 1 ? "Mañana" : `En ${b.inDays} días`} · {nextAge(b.birthDate!, data.today)}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
        </div>
      </div>
    </main>
  );
}

function Stat({ value, label, dot, tone }: { value: number; label: string; dot: string; tone: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[30px] font-semibold tracking-tight">{value}</span>
      <span className={`flex items-center gap-1.5 text-[13px] ${tone}`}>
        <span className={`h-[7px] w-[7px] rounded-full ${dot}`} />
        {label}
      </span>
    </div>
  );
}

function QuickAction({ href, label, Icon }: { href: string; label: string; Icon: typeof BellIcon }) {
  return (
    <Link href={href} className="flex h-[84px] flex-col items-center justify-center gap-2 rounded-2xl bg-surface text-[13px] font-medium">
      <Icon size={22} />
      {label}
    </Link>
  );
}

/** "Encuentro 19:30" today, or "Próximo: sábado 19:30". */
function describeToday(today: string, days: number[], time: string | null) {
  if (days.length === 0) return null;
  const at = time ? ` ${time}` : "";
  if (days.includes(weekdayOf(today))) return `Encuentro hoy${at}`;
  for (let i = 1; i <= 7; i++) {
    const d = weekdayOf(addDaysISO(today, i));
    if (days.includes(d)) return `Próximo: ${i === 1 ? "mañana" : WEEKDAYS[d]!.toLowerCase()}${at}`;
  }
  return null;
}
