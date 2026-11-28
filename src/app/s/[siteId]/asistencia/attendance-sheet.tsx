"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteAttendance, saveAttendance, saveEvent } from "@/server/actions/attendance";
import { EVENT_KINDS, type EventKind } from "@/lib/events";
import { CheckIcon, ChevronLeft, SearchIcon, XIcon } from "@/components/icons";
import { Avatar, cn, EmptyState, buttonStyles, inputStyles } from "@/components/ui";

type Status = "present" | "absent" | null;
type Row = { id: string; name: string; photo: string | null; status: Status; hint: string };

export function AttendanceSheet({
  siteId,
  heldOn,
  today,
  dateLabel,
  eventName,
  alreadySaved,
  offSchedule,
  dates,
  youths,
}: {
  siteId: string;
  heldOn: string;
  today: string;
  dateLabel: string;
  /** Set when this date is a special event instead of a regular meeting. */
  eventName: string | null;
  /** This date already has attendance stored. */
  alreadySaved: boolean;
  /** The site has meeting days and this date is not one of them. */
  offSchedule: boolean;
  /** Latest meeting days to choose from, most recent first. */
  dates: { iso: string; label: string; taken: boolean; upcoming: boolean }[];
  youths: Row[];
}) {
  const [marks, setMarks] = useState<Record<string, Status>>(() => Object.fromEntries(youths.map((y) => [y.id, y.status])));
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(false);
  const [stored, setStored] = useState(alreadySaved);
  const [addingEvent, setAddingEvent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? youths.filter((y) => y.name.toLowerCase().includes(q)) : youths;
  }, [query, youths]);

  const marked = Object.values(marks).filter(Boolean).length;
  const present = Object.values(marks).filter((s) => s === "present").length;

  function set(id: string, status: Exclude<Status, null>) {
    setSaved(false);
    setMarks((m) => ({ ...m, [id]: m[id] === status ? null : status }));
  }

  /** Desktop tiles: present → absent → unmarked. */
  function cycle(id: string) {
    setSaved(false);
    setMarks((m) => ({ ...m, [id]: m[id] === null ? "present" : m[id] === "present" ? "absent" : null }));
  }

  function save() {
    setError(null);
    const payload = Object.entries(marks)
      .filter((e): e is [string, "present" | "absent"] => e[1] !== null)
      .map(([youthId, status]) => ({ youthId, status }));
    start(async () => {
      try {
        await saveAttendance(siteId, { heldOn, marks: payload });
        setSaved(true);
        setStored(true);
      } catch {
        setError("No se pudo guardar. Revisá la conexión y probá de nuevo.");
      }
    });
  }

  function removeDay() {
    const what = eventName ? `el evento “${eventName}”` : `la asistencia del ${dateLabel}`;
    if (!window.confirm(`¿Borrar ${what}? Se borran todas las marcas de ese día.`)) return;
    setError(null);
    start(async () => {
      try {
        await deleteAttendance(siteId, heldOn);
        if (eventName) return router.replace(`/s/${siteId}/asistencia`);
        setMarks(Object.fromEntries(youths.map((y) => [y.id, null])));
        setSaved(false);
        setStored(false);
      } catch {
        setError("No se pudo borrar. Revisá la conexión y probá de nuevo.");
      }
    });
  }

  const dateHref = (iso: string) => `/s/${siteId}/asistencia?fecha=${iso}`;

  if (youths.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-5 pt-14">
        <EmptyState
          title="Todavía no hay jóvenes"
          body="Agregá a los chicos de la sede para empezar a tomar asistencia."
          action={<Link href={`/s/${siteId}/jovenes/nuevo`} className={buttonStyles.primary}>Agregar joven</Link>}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col lg:px-10 lg:pt-8">
      <header className="sticky top-0 z-20 flex flex-col gap-3.5 border-b border-line bg-bg/95 px-5 pt-12 pb-3 backdrop-blur lg:static lg:border-0 lg:px-0 lg:pt-0">
        <div className="flex items-center justify-between lg:hidden">
          <Link href={`/s/${siteId}`} aria-label="Volver" className="-ml-2.5 flex h-11 w-11 items-center justify-center">
            <ChevronLeft size={22} />
          </Link>
          <AllPresentButton onClick={() => { setSaved(false); setMarks(Object.fromEntries(youths.map((y) => [y.id, "present"]))); }} />
        </div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm text-muted">
              <span className="first-letter:uppercase">{dateLabel}</span>
              <input
                type="date"
                aria-label="Cambiar fecha"
                value={heldOn}
                max={today}
                onChange={(e) => e.target.value && router.push(dateHref(e.target.value))}
                className="w-6 cursor-pointer bg-transparent text-transparent outline-none [&::-webkit-calendar-picker-indicator]:opacity-60"
              />
            </label>
            <h1 className="mt-1 text-[28px] font-semibold tracking-tight lg:text-[34px]">{eventName ?? "Asistencia"}</h1>
          </div>
          <div className="flex items-center gap-2.5">
            <p className="mb-1 text-sm whitespace-nowrap text-muted">
              <span className="font-semibold text-ink">{marked}</span> de {youths.length}
            </p>
            <span className="hidden lg:block">
              <AllPresentButton onClick={() => { setSaved(false); setMarks(Object.fromEntries(youths.map((y) => [y.id, "present"]))); }} />
            </span>
          </div>
        </div>
        {dates.length > 0 && (
          <nav aria-label="Día del encuentro" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0">
            {dates.map((d) => (
              <Link
                key={d.iso}
                href={dateHref(d.iso)}
                aria-current={d.iso === heldOn ? "date" : undefined}
                className={cn(
                  "flex h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium",
                  d.iso === heldOn ? "border-ink bg-ink text-inverse" : "border-line",
                )}
              >
                {d.upcoming && <span className="font-normal opacity-70">Próximo:</span>}
                {d.label}
                {d.taken && <CheckIcon size={14} strokeWidth={2.4} />}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => setAddingEvent((v) => !v)}
              aria-expanded={addingEvent}
              className="flex h-[38px] shrink-0 items-center rounded-full border border-dashed border-icon px-3.5 text-sm font-medium text-muted"
            >
              + Evento
            </button>
          </nav>
        )}
        {dates.length === 0 && (
          <button type="button" onClick={() => setAddingEvent((v) => !v)} aria-expanded={addingEvent} className="self-start text-sm font-medium underline underline-offset-2">
            + Crear un evento (evangelismo, juntada…)
          </button>
        )}
        {addingEvent && <EventForm siteId={siteId} today={today} onClose={() => setAddingEvent(false)} />}
        {offSchedule && (
          <p className="rounded-xl bg-warn-bg px-3.5 py-2.5 text-sm text-warn-ink">
            Este día no es día de encuentro de la sede.{stored ? " Si lo guardaste por error, podés borrarlo." : ""}
          </p>
        )}
        <div className="flex items-center justify-between gap-4 text-sm">
          <Link href={`/s/${siteId}/asistencia/historial`} className="font-medium underline underline-offset-2">
            Historial
          </Link>
          {stored && (
            <button type="button" onClick={removeDay} disabled={pending} className="text-muted underline underline-offset-2">
              {eventName ? "Borrar este evento" : "Borrar la asistencia de este día"}
            </button>
          )}
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-surface">
          <div className="h-1 bg-ink transition-all duration-300" style={{ width: `${Math.round((marked / youths.length) * 100)}%` }} />
        </div>
        <label className="flex h-11 items-center gap-2.5 rounded-xl bg-surface px-3.5">
          <SearchIcon size={18} className="text-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar"
            aria-label="Buscar un joven"
            className="flex-1 bg-transparent text-base outline-none placeholder:text-muted"
          />
        </label>
      </header>

      {/* Mobile: list with two big buttons per row */}
      <ul className="flex flex-col px-3 pt-1.5 pb-44 lg:hidden">
        {visible.map((y) => {
          const s = marks[y.id];
          return (
            <li key={y.id} className={cn("flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors", s === "present" && "bg-ok-bg/60")}>
              <Avatar name={y.name} src={y.photo} size={48} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold">{y.name}</p>
                <p className={cn("text-[13px]", s === "present" ? "text-ok-ink" : "text-muted")}>
                  {s === "present" ? "Asistió" : s === "absent" ? "No asistió" : y.hint}
                </p>
              </div>
              <button
                onClick={() => set(y.id, "absent")}
                aria-label={`${y.name}: no asistió`}
                aria-pressed={s === "absent"}
                className={cn(
                  "flex h-[46px] w-[46px] items-center justify-center rounded-full border-[1.5px] transition active:scale-90",
                  s === "absent" ? "border-icon bg-icon text-white" : "border-line text-icon",
                )}
              >
                <XIcon size={20} />
              </button>
              <button
                onClick={() => set(y.id, "present")}
                aria-label={`${y.name}: asistió`}
                aria-pressed={s === "present"}
                className={cn(
                  "flex h-[46px] w-[46px] items-center justify-center rounded-full border-[1.5px] transition active:scale-90",
                  s === "present" ? "border-ok bg-ok text-white" : "border-line text-icon",
                )}
              >
                <CheckIcon size={22} />
              </button>
            </li>
          );
        })}
      </ul>

      {/* Desktop: photo grid, one click cycles the state */}
      <section className="hidden grid-cols-[repeat(auto-fill,minmax(176px,1fr))] gap-3.5 pt-4 pb-10 lg:grid">
        {visible.map((y) => {
          const s = marks[y.id];
          return (
            <button
              key={y.id}
              onClick={() => cycle(y.id)}
              aria-label={`${y.name}: ${s === "present" ? "asistió" : s === "absent" ? "no asistió" : "sin marcar"}`}
              className={cn(
                "relative flex flex-col items-center gap-3 rounded-[18px] border-[1.5px] px-3.5 pt-[22px] pb-[18px] transition active:scale-[.97]",
                s === "present" ? "border-ok bg-ok-bg/60" : s === "absent" ? "border-line bg-surface" : "border-line",
              )}
            >
              <span
                className={cn(
                  "absolute top-3 right-3 flex h-[26px] w-[26px] items-center justify-center rounded-full border-[1.5px] text-white",
                  s === "present" ? "border-ok bg-ok" : s === "absent" ? "border-icon bg-icon" : "border-[#D0D0D0]",
                )}
              >
                {s === "present" && <CheckIcon size={14} strokeWidth={2.6} />}
                {s === "absent" && <XIcon size={14} strokeWidth={2.6} />}
              </span>
              <span className={cn(s === "absent" && "opacity-55")}>
                <Avatar name={y.name} src={y.photo} size={76} />
              </span>
              <span className="flex flex-col items-center gap-0.5">
                <span className="text-[15px] font-semibold">{y.name}</span>
                <span className={cn("text-[13px]", s === "present" ? "text-ok-ink" : "text-muted")}>
                  {s === "present" ? "Asistió" : s === "absent" ? "No asistió" : "Sin marcar"}
                </span>
              </span>
            </button>
          );
        })}
      </section>

      <div className="fixed inset-x-0 bottom-[84px] z-20 bg-gradient-to-t from-bg from-30% px-5 pt-3 pb-3 lg:sticky lg:bottom-0 lg:bg-bg lg:px-0 lg:py-4">
        {error && <p className="mb-2 rounded-xl bg-warn-bg px-4 py-2.5 text-sm text-warn-ink">{error}</p>}
        <button
          onClick={save}
          disabled={pending || marked === 0}
          className={cn(buttonStyles.primary, "w-full lg:w-auto lg:min-w-72", saved && "bg-ok text-white")}
        >
          {pending ? "Guardando…" : saved ? "Asistencia guardada" : `Guardar asistencia · ${present} asistieron`}
        </button>
      </div>
    </main>
  );
}

/** Creates a special event; its attendance is then taken like any other day. */
function EventForm({ siteId, today, onClose }: { siteId: string; today: string; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<EventKind>("evangelism");
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function create() {
    setError(null);
    start(async () => {
      try {
        const result = await saveEvent(siteId, { heldOn: date, kind, name });
        if (result.error) return setError(result.error);
        onClose();
        router.push(`/s/${siteId}/asistencia?fecha=${date}`);
      } catch {
        setError("No se pudo crear el evento. Probá de nuevo.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-line p-3.5">
      <p className="text-[15px] font-semibold">Nuevo evento</p>
      <div className="flex gap-2">
        {EVENT_KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={kind === k.id}
            onClick={() => setKind(k.id)}
            className={cn("h-9 rounded-full border px-3.5 text-sm font-medium", kind === k.id ? "border-ink bg-ink text-inverse" : "border-line")}
          >
            {k.label}
          </button>
        ))}
      </div>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Nombre (opcional). Ej.: En la plaza" aria-label="Nombre del evento" className={cn(inputStyles, "h-12")} />
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Fecha del evento" className={cn(inputStyles, "h-12")} />
      <p className="text-[13px] text-muted">Faltar a un evento no cuenta como ausencia a los encuentros.</p>
      {error && <p className="rounded-xl bg-warn-bg px-3.5 py-2.5 text-sm text-warn-ink">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onClose} className={cn(buttonStyles.soft, "flex-1")}>
          Cancelar
        </button>
        <button type="button" onClick={create} disabled={pending || !date} className={cn(buttonStyles.small, "h-12 flex-1 text-[15px]")}>
          {pending ? "Creando…" : "Crear evento"}
        </button>
      </div>
    </div>
  );
}

function AllPresentButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="h-9 rounded-full border border-line px-3.5 text-sm font-medium transition active:scale-95">
      Todos asistieron
    </button>
  );
}
