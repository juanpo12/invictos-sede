"use client";

import { useActionState } from "react";
import { signUpWithInvitation } from "@/server/actions/auth";
import { buttonStyles, Field, inputStyles } from "@/components/ui";

export function SignUpForm({ token, defaultName }: { token: string; defaultName: string }) {
  const [state, action, pending] = useActionState(signUpWithInvitation, undefined);
  if (state?.ok) {
    return <p className="rounded-xl bg-ok-bg px-4 py-3 text-sm text-ok-ink">{state.message}</p>;
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <Field label="Tu nombre">
        <input name="fullName" defaultValue={defaultName} required autoComplete="name" className={inputStyles} />
      </Field>
      <Field label="Elegí una contraseña" hint="Al menos 8 caracteres.">
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={inputStyles} />
      </Field>
      {state?.error && <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">{state.error}</p>}
      <button disabled={pending} className={buttonStyles.primary}>
        {pending ? "Creando cuenta…" : "Crear cuenta y aceptar"}
      </button>
    </form>
  );
}
