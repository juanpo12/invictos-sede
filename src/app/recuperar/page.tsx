import Link from "next/link";
import { ResetRequestForm } from "./reset-request-form";

export const metadata = { title: "Recuperar contraseña · INVICTOS" };

export default async function RecoverPage({ searchParams }: { searchParams: Promise<{ vencido?: string }> }) {
  const { vencido } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-6 pt-16 pb-10">
      <Link href="/login" aria-label="Volver" className="-ml-2.5 flex h-11 w-11 items-center justify-center">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="m15 6-6 6 6 6" />
        </svg>
      </Link>
      <div className="flex flex-col gap-2.5">
        <h1 className="text-[28px] font-semibold tracking-tight">¿Olvidaste tu contraseña?</h1>
        <p className="text-[15px] leading-relaxed text-muted">Escribí tu email y te mandamos un link para elegir una nueva.</p>
      </div>
      {vencido && (
        <p className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">
          Ese link ya venció o ya se usó. Pedí uno nuevo.
        </p>
      )}
      <ResetRequestForm />
    </main>
  );
}
