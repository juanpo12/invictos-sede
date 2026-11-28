"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setYouthActive } from "@/server/actions/youths";

/** "Dar de baja": takes the youth off the lists, keeping their history. */
export function DeactivateButton({ siteId, youthId, name }: { siteId: string; youthId: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`¿Dar de baja a ${name}? Sale de las listas y de la asistencia. Su historial queda guardado y lo podés reactivar.`)) return;
        start(async () => {
          await setYouthActive(siteId, youthId, false);
          router.replace(`/s/${siteId}/jovenes`);
        });
      }}
      className="py-2 text-sm text-muted underline underline-offset-2"
    >
      {pending ? "Dando de baja…" : "Dar de baja"}
    </button>
  );
}

export function ReactivateButton({ siteId, youthId }: { siteId: string; youthId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => setYouthActive(siteId, youthId, true))}
      className="h-9 shrink-0 rounded-lg bg-ink px-3 text-[13px] font-medium text-inverse"
    >
      {pending ? "Reactivando…" : "Reactivar"}
    </button>
  );
}
