import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMembership, hasRole, UUID } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { countNotes, getAttendanceHistory, getEventsAttended, getYouth, listAlerts, listMemberNames, listNotes } from "@/server/queries";
import { eventLabel } from "@/lib/events";
import { ageOn, formatDateTime, formatMonthYear, formatShortDate, todayISO } from "@/lib/dates";
import { telHref, whatsappNumber } from "@/lib/phone";
import { AlertCard } from "@/components/alert-card";
import { AlertComposer } from "@/components/alert-composer";
import { ChatIcon, ChevronLeft, ChevronRight, LockIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { Avatar, Chip, SectionTitle, SubtleLink, cn } from "@/components/ui";
import { ReactivateButton } from "./active-controls";
import { MentorSelect } from "./mentor-select";

export default async function YouthPage({ params }: { params: Promise<{ siteId: string; youthId: string }> }) {
  const { siteId, youthId } = await params;
  const { user, site, role } = await requireMembership(siteId);
  if (!UUID.test(youthId)) notFound();

  const canAssign = hasRole(role, "leader");
  // Every query is scoped to the site, so they can all run at once.
  const [row, history, events, alerts, notes, counts, members] = await Promise.all([
    getYouth(site.id, youthId),
    getAttendanceHistory(site.id, youthId),
    getEventsAttended(site.id, youthId),
    listAlerts(site.id, user.id, "all").then((a) => a.filter((x) => x.youthId === youthId)),
    listNotes(site.id, youthId, user.id, "team"),
    countNotes(site.id, youthId, user.id),
    canAssign ? listMemberNames(site.id) : Promise.resolve([{ id: user.id, name: user.fullName }]),
  ]);
  if (!row) notFound();
  const { youth, mentorName } = row;
  const photos = await signPhotos([youth.photoPath]);

  const today = todayISO();
  const name = `${youth.firstName} ${youth.lastName}`;
  const attended = history.filter((h) => h.status === "present").length;
  const base = `/s/${site.id}`;
  const latest = notes[0];

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-5 px-5 pt-12 lg:px-10 lg:pt-7">
      <div className="flex items-center justify-between">
        <Link href={`${base}/jovenes`} className="-ml-2.5 flex h-11 items-center gap-1 pr-3 text-[15px] text-muted">
          <ChevronLeft size={22} className="text-ink lg:text-muted" />
          <span className="hidden lg:inline">Jóvenes</span>
        </Link>
        <Link href={`${base}/jovenes/${youth.id}/editar`} className="flex h-11 items-center px-3 text-[15px] font-medium">
          Editar
        </Link>
      </div>

      {!youth.active && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-warn-bg px-4 py-3">
          <p className="text-sm text-warn-ink">Dado de baja: no aparece en las listas ni en la asistencia.</p>
          <ReactivateButton siteId={site.id} youthId={youth.id} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
        <section className="flex flex-col gap-5 lg:rounded-[22px] lg:border lg:border-line lg:p-7">
          <div className="flex flex-col items-center gap-2.5 text-center">
            <Avatar name={name} src={youth.photoPath ? photos[youth.photoPath] : null} size={132} rounded="xl" />
            <h1 className="mt-2 text-[26px] font-semibold tracking-tight">{name}</h1>
            <p className="text-[15px] text-muted">
              {youth.birthDate ? `${ageOn(youth.birthDate, today)} años · ` : ""}viene desde {formatMonthYear(youth.createdAt)}
            </p>
            {alerts[0] ? <Chip tone="warn">{alerts[0].title}</Chip> : <Chip tone={attended > 0 ? "ok" : "off"}>{attended > 0 ? "Activo" : "Sin asistencias todavía"}</Chip>}
          </div>

          {youth.phone && (
            <div className="grid grid-cols-3 gap-2.5">
              <ContactButton href={telHref(youth.phone)} label="Llamar" Icon={PhoneIcon} />
              {youth.hasWhatsapp ? (
                <ContactButton href={`https://wa.me/${whatsappNumber(youth.phone)}`} label="WhatsApp" Icon={ChatIcon} primary />
              ) : (
                <ContactButton href={`sms:${youth.phone}`} label="Mensaje" Icon={ChatIcon} primary />
              )}
              {youth.address ? (
                <ContactButton href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(youth.address)}`} label="Mapa" Icon={PinIcon} />
              ) : (
                <span className="flex h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-surface text-[13px] text-muted opacity-50">
                  <PinIcon size={22} />
                  Sin dirección
                </span>
              )}
            </div>
          )}

          <dl className="flex flex-col rounded-2xl border border-line text-sm lg:border-0">
            <InfoRow label="Teléfono" value={youth.phone} />
            <InfoRow label="Dirección" value={youth.address} />
            {youth.guardianContact && <InfoRow label="Adulto" value={youth.guardianContact} />}
            <InfoRow label="Nacimiento" value={youth.birthDate ? new Date(`${youth.birthDate}T12:00:00Z`).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null} />
            {youth.invitedByName && <InfoRow label="Lo invitó" value={youth.invitedByName} />}
            {canAssign ? (
              <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-2.5 last:border-0 lg:px-0">
                <dt className="text-muted">Acompaña</dt>
                <dd>
                  <MentorSelect
                    siteId={site.id}
                    youthId={youth.id}
                    current={youth.mentorId}
                    members={members.map((m) => ({ id: m.id, name: m.id === user.id ? `${m.name} (vos)` : m.name }))}
                  />
                </dd>
              </div>
            ) : (
              <InfoRow label="Acompaña" value={mentorName ?? "Sin asignar"} />
            )}
          </dl>
          <p className="-mt-2 flex items-center gap-1.5 text-xs text-muted">
            <LockIcon size={14} className="text-icon" />
            Contacto visible solo para el equipo de la sede
          </p>
        </section>

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3 lg:rounded-[22px] lg:border lg:border-line lg:p-6">
            <SectionTitle action={<span className="text-[13px] text-muted">{attended} de {history.length} encuentros</span>}>Asistencia</SectionTitle>
            {history.length === 0 ? (
              <p className="text-sm text-muted">Todavía no hay encuentros registrados.</p>
            ) : (
              <>
                <div className="grid grid-cols-12 gap-1.5">
                  {history.map((h) => (
                    <span
                      key={h.id}
                      title={`${formatShortDate(h.heldOn)}: ${h.status === "present" ? "asistió" : "no asistió"}`}
                      className={cn("aspect-square rounded-full", h.status === "present" ? "bg-ok" : "bg-line")}
                    />
                  ))}
                </div>
                <div className="flex justify-between text-xs text-muted">
                  <span>{formatShortDate(history[0]!.heldOn)}</span>
                  <span>{formatShortDate(history[history.length - 1]!.heldOn)}</span>
                </div>
              </>
            )}
          </section>

          {events.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <SectionTitle action={<span className="text-[13px] text-muted">{events.length === 1 ? "1 evento" : `${events.length} eventos`}</span>}>Eventos</SectionTitle>
              <div className="flex flex-wrap gap-2">
                {events.map((e) => (
                  <Chip key={e.id} tone="off" dot={false}>
                    {eventLabel(e.kind, e.name)} · {formatShortDate(e.heldOn)}
                  </Chip>
                ))}
              </div>
            </section>
          )}

          <section className="flex flex-col gap-2.5">
            <SectionTitle>Alertas</SectionTitle>
            {alerts.map((a) => (
              <AlertCard
                key={a.id}
                siteId={site.id}
                alert={{ ...a, youthId: null, dueLabel: a.dueOn ? formatShortDate(a.dueOn) : null }}
                currentUserId={user.id}
                assignees={members}
                canUnassign={canAssign}
              />
            ))}
            {youth.active && (
              <AlertComposer siteId={site.id} currentUserId={user.id} assignees={members} canUnassign={canAssign} youthId={youth.id} youthName={youth.firstName} />
            )}
          </section>

          <section className="flex flex-col gap-2.5">
            <SectionTitle action={<SubtleLink href={`${base}/jovenes/${youth.id}/notas`}>{counts.team ? `Ver las ${counts.team}` : "Escribir"}</SubtleLink>}>Notas</SectionTitle>
            {latest ? (
              <Link href={`${base}/jovenes/${youth.id}/notas`} className="flex flex-col gap-1.5 rounded-2xl bg-surface px-4 py-3.5">
                <p className="line-clamp-3 text-[15px] leading-relaxed">{latest.body}</p>
                <p className="text-xs text-muted">
                  {latest.authorName} · {formatDateTime(latest.createdAt)}
                </p>
              </Link>
            ) : (
              <p className="rounded-2xl bg-surface px-4 py-3.5 text-[15px] text-muted">Todavía no hay notas del equipo.</p>
            )}
            <Link href={`${base}/jovenes/${youth.id}/notas?tipo=mias`} className="flex items-center gap-2.5 rounded-2xl border border-line px-4 py-3.5">
              <LockIcon size={18} />
              <span className="flex-1 text-[15px] font-medium">Mis notas privadas</span>
              <span className="text-[13px] text-muted">{counts.mine} · solo vos</span>
              <ChevronRight size={16} className="text-icon" />
            </Link>
          </section>
        </div>
      </div>
    </main>
  );
}

function ContactButton({ href, label, Icon, primary }: { href: string; label: string; Icon: typeof PhoneIcon; primary?: boolean }) {
  return (
    <a
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel="noreferrer"
      className={cn(
        "flex h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl text-[13px] font-medium transition active:scale-95",
        primary ? "bg-ink text-inverse" : "bg-surface",
      )}
    >
      <Icon size={22} />
      {label}
    </a>
  );
}

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line px-4 py-3.5 last:border-0 lg:px-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{value || "—"}</dd>
    </div>
  );
}
