"use client";

import { buttonStyles } from "@/components/ui";

/** Shown when a screen fails to load, instead of leaving it stuck. */
export default function ScreenError({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 pt-32 text-center">
      <h1 className="text-xl font-semibold">No pudimos cargar esta pantalla</h1>
      <p className="text-[15px] text-muted">Revisá la conexión y probá de nuevo.</p>
      <button onClick={() => retry()} className={buttonStyles.primary}>
        Reintentar
      </button>
    </main>
  );
}
