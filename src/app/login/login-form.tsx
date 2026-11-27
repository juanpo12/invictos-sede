"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "@/server/actions/auth";
import { buttonStyles, Field, inputStyles } from "@/components/ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required placeholder="tu@email.com" className={inputStyles} />
      </Field>
      <Field label="Contraseña">
        <input name="password" type="password" autoComplete="current-password" required className={inputStyles} />
      </Field>
      {state?.error && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${buttonStyles.primary} mt-3`}>
        {pending ? "Ingresando…" : "Ingresar"}
      </button>
      <Link href="/recuperar" className="self-center px-2 py-2.5 text-[15px] text-muted">
        ¿Olvidaste tu contraseña?
      </Link>
    </form>
  );
}
