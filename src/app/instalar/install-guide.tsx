"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { savePushSubscription } from "@/server/actions/notifications";
import { AddBoxIcon, BellIcon, CompassIcon, DotsIcon, ShareIcon } from "@/components/icons";
import { buttonStyles, cn } from "@/components/ui";
import { isIos, isPushSupported, isStandalone, subscribeToPush } from "@/lib/push-client";

type Os = "ios" | "android";

const STEPS: Record<Os, { title: string; hint: string; Icon: typeof ShareIcon }[]> = {
  ios: [
    { title: "Abrí esta página en Safari", hint: "Tiene que ser Safari, el navegador de Apple.", Icon: CompassIcon },
    { title: "Tocá Compartir", hint: "El cuadrado con la flecha hacia arriba, abajo en la pantalla.", Icon: ShareIcon },
    { title: "Elegí “Agregar a inicio”", hint: "Bajá en la lista hasta encontrarlo y tocá Agregar.", Icon: AddBoxIcon },
  ],
  android: [
    { title: "Abrí esta página en Chrome", hint: "El navegador que viene en casi todos los Android.", Icon: CompassIcon },
    { title: "Tocá los tres puntos", hint: "Arriba a la derecha.", Icon: DotsIcon },
    { title: "Elegí “Instalar app”", hint: "Confirmá y aparece en tu pantalla.", Icon: AddBoxIcon },
  ],
};

const noopSubscribe = () => () => {};

export function InstallGuide() {
  const standalone = useSyncExternalStore(noopSubscribe, isStandalone, () => false);
  const detectedIos = useSyncExternalStore(noopSubscribe, isIos, () => true);
  const [os, setOs] = useState<Os | null>(null);
  const [step, setStep] = useState<"install" | "notify">("install");
  const current: Os = os ?? (detectedIos ? "ios" : "android");

  // Opened from the home screen: it's already installed.
  if (standalone || step === "notify") return <EnableNotifications />;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 pt-16 pb-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-[72px] w-[72px] items-center justify-center rounded-[20px] bg-ink text-3xl font-bold text-inverse shadow-[0_10px_24px_rgba(0,0,0,.12)]">I</div>
        <h1 className="mt-1.5 text-[26px] font-semibold tracking-tight">Instalá INVICTOS</h1>
        <p className="max-w-[300px] text-[15px] leading-relaxed text-muted">Queda en tu pantalla como una app más y te llegan los avisos.</p>
      </div>

      <div role="tablist" className="grid grid-cols-2 rounded-[14px] bg-surface p-1">
        {(["ios", "android"] as const).map((o) => (
          <button
            key={o}
            role="tab"
            aria-selected={current === o}
            onClick={() => setOs(o)}
            className={cn("h-10 rounded-[10px] text-[15px] font-medium transition", current === o && "bg-bg shadow-[0_1px_2px_rgba(0,0,0,.06)]")}
          >
            {o === "ios" ? "iPhone" : "Android"}
          </button>
        ))}
      </div>

      <ol className="flex flex-col gap-3">
        {STEPS[current].map(({ title, hint, Icon }, i) => (
          <li key={title} className="flex items-center gap-3.5 rounded-[18px] border border-line p-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-inverse">{i + 1}</span>
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="text-base font-semibold">{title}</span>
              <span className="text-[13px] leading-snug text-muted">{hint}</span>
            </span>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-surface">
              <Icon size={24} />
            </span>
          </li>
        ))}
      </ol>
      <p className="text-center text-[13px] text-muted">
        {current === "ios" ? "Necesitás iOS 16.4 o más nuevo para recibir avisos." : "Si ves el cartel “Instalar INVICTOS”, tocalo y listo."}
      </p>

      <div className="mt-auto flex flex-col gap-1.5">
        <button onClick={() => setStep("notify")} className={buttonStyles.primary}>
          Ya la instalé
        </button>
        <Link href="/sedes" className={buttonStyles.ghost}>
          Seguir en el navegador
        </Link>
      </div>
    </main>
  );
}

function EnableNotifications() {
  const [state, setState] = useState<"idle" | "working" | "done" | "denied" | "unsupported">("idle");

  async function enable() {
    if (!isPushSupported()) return setState("unsupported");
    setState("working");
    try {
      const sub = await subscribeToPush();
      if (!sub) return setState("denied");
      await savePushSubscription(sub, navigator.userAgent);
      setState("done");
    } catch {
      setState("denied");
    }
  }

  const done = state === "done";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-7 px-6 pt-20 pb-8">
      <div className="flex flex-col items-center gap-3.5 text-center">
        <div className={cn("relative flex h-28 w-28 items-center justify-center rounded-full transition-colors", done ? "bg-ok-bg text-ok-ink" : "bg-surface")}>
          <BellIcon size={48} strokeWidth={1.4} />
          {!done && <span className="absolute top-[18px] right-5 h-[18px] w-[18px] rounded-full border-[3px] border-bg bg-warn" />}
        </div>
        <h1 className="mt-2.5 text-[28px] font-semibold tracking-tight">{done ? "¡Listo, avisos activados!" : "Que no se te pase nadie"}</h1>
        <p className="max-w-[300px] text-base leading-relaxed text-muted">
          {done ? "Te vamos a avisar en el celular cuando algo necesite tu atención." : "Activá los avisos y te llegan al celular, aunque la app esté cerrada."}
        </p>
      </div>

      <ul className="flex flex-col gap-2.5 text-[15px]">
        <li className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3.5"><span className="h-2 w-2 rounded-full bg-ok" />Cumpleaños, con anticipación</li>
        <li className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3.5"><span className="h-2 w-2 rounded-full bg-warn" />Chicos que faltan varias semanas</li>
        <li className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3.5"><span className="h-2 w-2 rounded-full bg-ink" />Seguimientos e invitaciones a sedes</li>
      </ul>

      {state === "denied" && (
        <p className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">
          No se activaron. Revisá en los ajustes del celular que INVICTOS tenga permiso para notificaciones.
        </p>
      )}
      {state === "unsupported" && (
        <p className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">
          Este navegador no permite avisos. En iPhone, primero instalá la app desde Safari y abrila desde la pantalla de inicio.
        </p>
      )}

      <div className="mt-auto flex flex-col gap-1.5">
        {done ? (
          <Link href="/sedes" className={cn(buttonStyles.primary, "bg-ok text-white")}>Empezar</Link>
        ) : (
          <>
            <button onClick={enable} disabled={state === "working"} className={buttonStyles.primary}>
              {state === "working" ? "Activando…" : "Activar avisos"}
            </button>
            <Link href="/sedes" className={buttonStyles.ghost}>Ahora no</Link>
          </>
        )}
      </div>
    </main>
  );
}
