"use client";

import { useState, useTransition } from "react";
import { addNote } from "@/server/actions/notes";
import { cn } from "@/components/ui";

export function NoteComposer({ siteId, youthId, isPrivate }: { siteId: string; youthId: string; isPrivate: boolean }) {
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const ready = body.trim().length > 0 && !pending;

  function submit() {
    if (!ready) return;
    const text = body.trim();
    start(async () => {
      await addNote(siteId, youthId, { body: text, isPrivate });
      setBody("");
    });
  }

  return (
    <div className="sticky bottom-[84px] flex items-end gap-2.5 border-t border-line bg-bg px-4 pt-3 pb-4 lg:bottom-0">
      <label className="flex-1">
        <span className="sr-only">{isPrivate ? "Nueva nota privada" : "Nueva nota para el equipo"}</span>
        <textarea
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={isPrivate ? "Algo para recordar (solo vos lo ves)…" : "Escribí una nota para el equipo…"}
          className="min-h-[52px] w-full resize-none rounded-[14px] border border-line bg-bg p-3.5 text-base leading-snug outline-none focus:border-ink"
        />
      </label>
      <button
        onClick={submit}
        disabled={!ready}
        aria-label="Agregar nota"
        className={cn("flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] text-white transition", ready ? "bg-ink text-inverse" : "bg-[#C8C8C8]")}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
        </svg>
      </button>
    </div>
  );
}
