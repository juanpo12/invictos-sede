"use client";

import { useActionState } from "react";
import { setNewPassword } from "@/server/actions/password";
import { buttonStyles, Field, inputStyles } from "@/components/ui";

export function NewPasswordForm() {
  const [state, action, pending] = useActionState(setNewPassword, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Contraseña nueva" hint="Al menos 8 caracteres.">
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={inputStyles} />
      </Field>
      <Field label="Repetila">
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={inputStyles} />
      </Field>
      {state?.error && <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">{state.error}</p>}
      <button disabled={pending} className={`${buttonStyles.primary} mt-2`}>
        {pending ? "Guardando…" : "Guardar y entrar"}
      </button>
    </form>
  );
}
