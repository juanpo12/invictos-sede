"use client";

import { useState } from "react";
import { AlertCard, type AlertRow, type Assignee } from "@/components/alert-card";
import { AlertComposer } from "@/components/alert-composer";
import { CheckIcon } from "@/components/icons";
import { cn } from "@/components/ui";

type Scope = "mine" | "all";
type Item = AlertRow & { photo: string | null };

/** Both tabs are already loaded, so switching between them is instant. */
export function AlertsView({
  siteId,
  userId,
  alerts,
  initialScope,
  assignees,
  canUnassign,
}: {
  siteId: string;
  userId: string;
  alerts: Item[];
  initialScope: Scope;
  assignees: Assignee[];
  canUnassign: boolean;
}) {
  const [scope, setScope] = useState<Scope>(initialScope);
  const visible = scope === "all" ? alerts : alerts.filter((a) => a.assigneeId === userId || a.assigneeId === null);

  function show(next: Scope) {
    setScope(next);
    // Keeps the tab in the URL without asking the server for anything.
    window.history.replaceState(null, "", next === "all" ? "?ver=todas" : window.location.pathname);
  }

  const tab = (id: Scope, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={scope === id}
      onClick={() => show(id)}
      className={cn("flex h-10 items-center justify-center rounded-[10px] text-[15px] font-medium", scope === id && "bg-bg shadow-[0_1px_2px_rgba(0,0,0,.06)]")}
    >
      {label}
    </button>
  );

  return (
    <>
      <header>
        <h1 className="text-[30px] font-semibold tracking-tight lg:text-[34px]">Alertas</h1>
        <p className="mt-1 text-sm text-muted">
          {visible.length === 0 ? "Nada pendiente" : `${visible.length} ${visible.length === 1 ? "pendiente" : "pendientes"}`}
        </p>
      </header>
      <AlertComposer siteId={siteId} currentUserId={userId} assignees={assignees} canUnassign={canUnassign} />
      <div role="tablist" aria-label="Qué alertas ver" className="grid grid-cols-2 rounded-[14px] bg-surface p-1">
        {tab("mine", "Asignadas a mí")}
        {tab("all", "Toda la sede")}
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-ok text-ok">
            <CheckIcon size={30} />
          </span>
          <p className="text-[17px] font-semibold">Todo al día</p>
          <p className="max-w-xs text-sm text-muted">{scope === "mine" ? "No tenés alertas pendientes." : "No quedan alertas pendientes."}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {visible.map((a) => (
            <AlertCard key={a.id} siteId={siteId} alert={a} photo={a.photo} currentUserId={userId} assignees={assignees} canUnassign={canUnassign} />
          ))}
        </div>
      )}
    </>
  );
}
