"use client";

import { useState, useTransition } from "react";
import { setMentor } from "@/server/actions/youths";
import { cn } from "@/components/ui";

export function MentorSelect({
  siteId,
  youthId,
  current,
  members,
}: {
  siteId: string;
  youthId: string;
  current: string | null;
  members: { id: string; name: string }[];
}) {
  const [value, setValue] = useState(current ?? "");
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();

  return (
    <span className="flex flex-col items-end gap-0.5">
      <select
        aria-label="Quién lo acompaña"
        value={value}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          const prev = value;
          setValue(next);
          start(async () => {
            try {
              await setMentor(siteId, youthId, next || null);
              setState("saved");
            } catch {
              setValue(prev);
              setState("error");
            }
          });
        }}
        className={cn(
          "max-w-[190px] rounded-lg border bg-bg py-1.5 pr-2 pl-2.5 text-right text-sm font-medium",
          state === "error" ? "border-warn" : "border-line",
        )}
      >
        <option value="">Sin asignar</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
      {state === "saved" && <span className="text-xs text-ok-ink">Guardado</span>}
      {state === "error" && <span className="text-xs text-warn-ink">No se pudo guardar</span>}
    </span>
  );
}
