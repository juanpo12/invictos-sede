"use client";

import { useState, useTransition } from "react";
import { createAlert } from "@/server/actions/alerts";
import type { Assignee } from "./alert-card";
import { buttonStyles, cn, inputStyles } from "./ui";

/**
 * "Nueva alerta": a reminder for yourself, or (leaders) for someone else.
 * With `youthId` the alert is about that youth.
 */
export function AlertComposer({
  siteId,
  currentUserId,
  assignees,
  canUnassign,
  youthId = null,
  youthName,
}: {
  siteId: string;
  currentUserId: string;
  assignees: Assignee[];
  canUnassign: boolean;
  youthId?: string | null;
  youthName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [assigneeId, setAssigneeId] = useState(currentUserId);
  const [dueOn, setDueOn] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={cn(buttonStyles.soft, "self-start")}>
        + Nueva alerta
      </button>
    );
  }

  function save() {
    setError(null);
    start(async () => {
      try {
        const result = await createAlert(siteId, { title, youthId, assigneeId: assigneeId || null, dueOn });
        if (result.error) return setError(result.error);
        setTitle("");
        setDueOn("");
        setOpen(false);
      } catch {
        setError("No se pudo crear la alerta. Probá de nuevo.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-line p-3.5">
      <p className="text-[15px] font-semibold">{youthName ? `Nueva alerta sobre ${youthName}` : "Nueva alerta"}</p>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={140}
        autoFocus
        placeholder="Ej.: Llamarlo el jueves"
        aria-label="De qué se trata"
        className={cn(inputStyles, "h-12")}
      />
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-[13px] text-muted">
          Para
          {assignees.length > 1 ? (
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="h-12 rounded-2xl border border-line bg-bg px-3 text-[15px] font-medium text-ink">
              {assignees.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id === currentUserId ? "Mí" : a.name}
                </option>
              ))}
              {canUnassign && <option value="">Sin asignar (todo el equipo)</option>}
            </select>
          ) : (
            <span className="flex h-12 items-center rounded-2xl bg-surface px-3 text-[15px] font-medium text-ink">Mí</span>
          )}
        </label>
        <label className="flex flex-col gap-1 text-[13px] text-muted">
          Fecha (opcional)
          <input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} className="h-12 rounded-2xl border border-line bg-bg px-3 text-[15px] text-ink" />
        </label>
      </div>
      {error && <p className="rounded-xl bg-warn-bg px-3.5 py-2.5 text-sm text-warn-ink">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className={cn(buttonStyles.soft, "flex-1")}>
          Cancelar
        </button>
        <button type="button" onClick={save} disabled={pending || !title.trim()} className={cn(buttonStyles.small, "h-12 flex-1 text-[15px]")}>
          {pending ? "Guardando…" : "Crear alerta"}
        </button>
      </div>
    </div>
  );
}
