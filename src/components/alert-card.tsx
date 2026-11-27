"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { setAlertDone } from "@/server/actions/alerts";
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
};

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
}: {
  siteId: string;
  alert: AlertRow;
  photo?: string | null;
  compact?: boolean;
  currentUserId?: string;
}) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const kind = KIND[alert.type];
  const youthName = alert.youthFirstName ? `${alert.youthFirstName} ${alert.youthLastName}` : null;
  const assignee = alert.assigneeId
    ? alert.assigneeId === currentUserId
      ? "asignada a vos"
      : `asignada a ${alert.assigneeName}`
    : "sin asignar";

  function toggle() {
    const next = !done;
    setDone(next);
    start(() => setAlertDone(siteId, alert.id, next));
  }

  const body = (
    <>
      <Avatar name={youthName ?? "?"} src={photo} size={44} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {!compact && <p className={cn("text-xs font-semibold tracking-[.04em] uppercase", done ? "text-muted" : kind.ink)}>{kind.label}</p>}
        <p className={cn("text-base leading-snug font-semibold", done && "line-through")}>
          {compact && youthName ? `${alert.youthFirstName}: ` : ""}
          {alert.title}
        </p>
        <p className="text-[13px] text-muted">{compact ? kind.label : [youthName, assignee].filter(Boolean).join(" · ")}</p>
      </div>
    </>
  );

  return (
    <div className={cn("flex items-center gap-3 rounded-[18px] p-3.5 transition", done ? "bg-surface opacity-70" : kind.bg)}>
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
  );
}
