"use client";

import { useState, useTransition } from "react";
import { deleteNote, updateNote } from "@/server/actions/notes";
import { cn } from "@/components/ui";

/** A note's text, with edit (author) and delete (author, or admin on team notes). */
export function NoteBody({
  siteId,
  noteId,
  body,
  isPrivate,
  canEdit,
  canDelete,
}: {
  siteId: string;
  noteId: string;
  body: string;
  isPrivate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(body);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  function run(action: () => Promise<void>) {
    setError(false);
    start(async () => {
      try {
        await action();
        setEditing(false);
      } catch {
        setError(true);
      }
    });
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          maxLength={4000}
          autoFocus
          aria-label="Editar nota"
          className="resize-none rounded-[14px] border border-ink bg-bg px-3.5 py-3 text-[15px] leading-relaxed outline-none"
        />
        <div className="flex gap-4 text-sm">
          <button type="button" disabled={pending || !text.trim()} onClick={() => run(() => updateNote(siteId, noteId, text))} className="font-semibold">
            {pending ? "Guardando…" : "Guardar"}
          </button>
          <button
            type="button"
            onClick={() => {
              setText(body);
              setEditing(false);
            }}
            className="text-muted"
          >
            Cancelar
          </button>
        </div>
        {error && <p className="text-[13px] text-warn-ink">No se pudo guardar.</p>}
      </div>
    );
  }

  return (
    <>
      <p className={cn("rounded-[14px] px-3.5 py-3 text-[15px] leading-relaxed whitespace-pre-line", isPrivate ? "border border-line" : "bg-surface")}>{body}</p>
      {(canEdit || canDelete) && (
        <div className="flex gap-4 text-[13px] text-muted">
          {canEdit && (
            <button type="button" onClick={() => setEditing(true)}>
              Editar
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              disabled={pending}
              onClick={() => window.confirm("¿Borrar esta nota?") && run(() => deleteNote(siteId, noteId))}
            >
              {pending ? "Borrando…" : "Borrar"}
            </button>
          )}
          {error && <span className="text-warn-ink">No se pudo.</span>}
        </div>
      )}
    </>
  );
}
