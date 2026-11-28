"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { reassignAlert, setAlertDone } from "@/server/actions/alerts";
import { Avatar, cn } from "./ui";

export type AlertRow = {
  id: string;
  type: "follow_up" | "absence" | "birthday" | "welcome";
  title: string;
  youthId: string | null;
  youthFirstName: string | null;
  youthLastName: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  /** "vie 4 dic", already formatted. */
  dueLabel?: string | null;
};

export type Assignee = { id: string; name: string };

const KIND: Record<AlertRow["type"], { label: string; bg: string; ink: string }> = {
  follow_up: { label: "Seguimiento", bg: "bg-warn-bg", ink: "text-warn-ink" },
  absence: { label: "Ausencia", bg: "bg-warn-bg", ink: "text-warn-ink" },
  birthday: { label: "Cumpleaños", bg: "bg-surface", ink: "text-ok-ink" },
  welcome: { label: "Bienvenida", bg: "bg-surface", ink: "text-muted" },
};

export function AlertCard({
  siteId,
  alert,
  photo,
  compact,
  currentUserId,
  assignees,
  canUnassign,
}: {
  siteId: string;
  alert: AlertRow;
  photo?: string | null;
  compact?: boolean;
  currentUserId?: string;
  /** People this alert can be given to. Servers only get themselves. */
  assignees?: Assignee[];
  canUnassign?: boolean;
}) {
  const [assigneeId, setAssigneeId] = useState(alert.assigneeId);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const kind = KIND[alert.type];
  const youthName = alert.youthFirstName ? `${alert.youthFirstName} ${alert.youthLastName}` : null;
  const assigneeName = assignees?.find((a) => a.id === assigneeId)?.name ?? alert.assigneeName;
  const assignee = assigneeId ? (assigneeId === currentUserId ? "asignada a vos" : `asignada a ${assigneeName}`) : "sin asignar";

  function reassign(next: string | null) {
    const prev = assigneeId;
    setAssigneeId(next);
    start(async () => {
      try {
        await reassignAlert(siteId, alert.id, next);
      } catch {
        setAssigneeId(prev);
      }
    });
  }

  // Servers can only take an alert for themselves; leaders pick anyone.
  const options = assignees ?? [];
  const showPicker = !compact && !done && (options.length > 1 || (options.length === 1 && assigneeId !== options[0]!.id));

  function toggle() {
    const next = !done;
    setDone(next);
    start(() => setAlertDone(siteId, alert.id, next));
  }

  const body = (
    <>
      {youthName && <Avatar name={youthName} src={photo} size={44} />}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {!compact && <p className={cn("text-xs font-semibold tracking-[.04em] uppercase", done ? "text-muted" : kind.ink)}>{kind.label}</p>}
        <p className={cn("text-base leading-snug font-semibold", done && "line-through")}>
          {compact && youthName ? `${alert.youthFirstName}: ` : ""}
          {alert.title}
        </p>
        <p className="text-[13px] text-muted">
          {compact ? kind.label : [youthName, assignee, alert.dueLabel && `para el ${alert.dueLabel}`].filter(Boolean).join(" · ")}
        </p>
      </div>
    </>
  );

  return (
    <div className={cn("flex flex-col gap-2.5 rounded-[18px] p-3.5 transition", done ? "bg-surface opacity-70" : kind.bg)}>
      <div className="flex items-center gap-3">
        {alert.youthId ? (
          <Link href={`/s/${siteId}/jovenes/${alert.youthId}`} className="flex min-w-0 flex-1 items-center gap-3">
            {body}
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>
        )}
        <button
          onClick={toggle}
          disabled={pending}
          className={cn(
            "h-10 shrink-0 rounded-xl px-3.5 text-sm font-medium transition active:scale-95",
            done ? "border border-line text-muted" : "bg-ink text-inverse",
          )}
        >
          {done ? "Deshacer" : "Hecho"}
        </button>
      </div>
      {showPicker &&
        (options.length === 1 ? (
          <button type="button" disabled={pending} onClick={() => reassign(options[0]!.id)} className="self-start text-sm font-medium underline underline-offset-2">
            Me la asigno
          </button>
        ) : (
          <label className="flex items-center gap-2 text-[13px] text-muted">
            Asignada a
            <select
              value={assigneeId ?? ""}
              disabled={pending}
              onChange={(e) => reassign(e.target.value || null)}
              className="h-8 max-w-[200px] rounded-lg border border-line bg-bg px-2 text-[13px] font-medium text-ink"
            >
              {canUnassign && <option value="">Sin asignar</option>}
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id === currentUserId ? `${o.name} (vos)` : o.name}
                </option>
              ))}
            </select>
          </label>
        ))}
    </div>
  );
}
