"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/server/actions/password";
import { MailIcon } from "@/components/icons";
import { buttonStyles, Field, inputStyles } from "@/components/ui";

export function ResetRequestForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-[20px] bg-surface px-6 py-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-bg">
          <MailIcon size={26} />
        </span>
        <p className="text-[17px] font-semibold">Revisá tu email</p>
        <p className="text-sm leading-relaxed text-muted">{state.message} Si no aparece, mirá en spam.</p>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Email">
        <input name="email" type="email" required autoComplete="email" placeholder="tu@email.com" className={inputStyles} />
      </Field>
      {state?.error && <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">{state.error}</p>}
      <button disabled={pending} className={`${buttonStyles.primary} mt-2`}>
        {pending ? "Enviando…" : "Mandarme el link"}
      </button>
    </form>
  );
}
