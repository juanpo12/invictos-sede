"use client";

import { useState, useTransition } from "react";
import { updateMeetingSchedule } from "@/server/actions/site-settings";
import { describeSchedule, WEEKDAYS } from "@/lib/dates";
import { buttonStyles, cn, Field, inputStyles } from "@/components/ui";

// Monday first, as people in Argentina read a week.
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function ScheduleEditor({ siteId, initialDays, initialTime }: { siteId: string; initialDays: number[]; initialTime: string | null }) {
  const [days, setDays] = useState<number[]>(initialDays);
  const [time, setTime] = useState(initialTime ?? "");
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();

  function toggle(d: number) {
    setStatus("idle");
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  }

  function save() {
    start(async () => {
      try {
        await updateMeetingSchedule(siteId, { days, time: time || null });
        setStatus("saved");
      } catch {
        setStatus("error");
      }
    });
  }

  const summary = describeSchedule(days, time || null);

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-medium">Días</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {ORDER.map((d) => {
            const on = days.includes(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                aria-label={WEEKDAYS[d]}
                onClick={() => toggle(d)}
                className={cn(
                  "flex h-12 items-center justify-center rounded-xl border text-[15px] font-semibold transition active:scale-95",
                  on ? "border-ink bg-ink text-inverse" : "border-line",
                )}
              >
                {WEEKDAYS[d]!.slice(0, 2)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <Field label="Hora del encuentro">
        <input
          type="time"
          value={time}
          onChange={(e) => {
            setStatus("idle");
            setTime(e.target.value);
          }}
          className={inputStyles}
        />
      </Field>

      <p className="rounded-[18px] bg-surface px-4 py-3.5 text-[15px]">
        {summary ?? <span className="text-muted">Sin encuentros cargados</span>}
      </p>

      {status === "error" && <p className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">No se pudo guardar. Probá de nuevo.</p>}
      <button onClick={save} disabled={pending} className={cn(buttonStyles.primary, status === "saved" && "bg-ok text-white")}>
        {pending ? "Guardando…" : status === "saved" ? "Guardado" : "Guardar"}
      </button>
    </div>
  );
}
