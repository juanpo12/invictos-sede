"use client";

import { useActionState, useState, useTransition } from "react";
import { changeRole, inviteMember, removeMember, revokeInvitation } from "@/server/actions/members";
import { buttonStyles, Field, inputStyles } from "@/components/ui";

type Role = "admin" | "leader" | "server";
const ROLES: { id: Role; label: string }[] = [
  { id: "server", label: "Servidor" },
  { id: "leader", label: "Líder" },
  { id: "admin", label: "Administrador" },
];

export function RoleSelect({ siteId, membershipId, role, name }: { siteId: string; membershipId: string; role: Role; name: string }) {
  const [value, setValue] = useState(role);
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  return (
    <select
      aria-label={`Rol de ${name}`}
      value={value}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value as Role;
        const prev = value;
        setValue(next);
        setError(false);
        start(async () => {
          try {
            await changeRole(siteId, membershipId, next);
          } catch {
            setValue(prev);
            setError(true);
          }
        });
      }}
      className={`h-9 shrink-0 rounded-lg border bg-bg px-2 text-[13px] font-medium ${error ? "border-warn" : "border-line"}`}
    >
      {ROLES.map((r) => (
        <option key={r.id} value={r.id}>
          {r.label}
        </option>
      ))}
    </select>
  );
}

export function RemoveMemberButton({ siteId, membershipId, name }: { siteId: string; membershipId: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      aria-label={`Quitar a ${name} de la sede`}
      onClick={() => {
        if (!window.confirm(`¿Quitar a ${name} de la sede? Deja de ver los datos. Sus alertas y los jóvenes que acompaña quedan sin asignar.`)) return;
        start(() => removeMember(siteId, membershipId));
      }}
      className="h-9 shrink-0 rounded-lg border border-line bg-bg px-2.5 text-[13px] font-medium text-muted"
    >
      {pending ? "…" : "Quitar"}
    </button>
  );
}

export function RevokeButton({ siteId, invitationId }: { siteId: string; invitationId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(() => revokeInvitation(siteId, invitationId))}
      className="h-9 shrink-0 rounded-lg border border-line bg-bg px-3 text-[13px] font-medium"
    >
      Cancelar
    </button>
  );
}

export function InviteForm({ siteId, siteName }: { siteId: string; siteName: string }) {
  const [state, action, pending] = useActionState(inviteMember.bind(null, siteId), undefined);
  const [copied, setCopied] = useState(false);

  if (state?.link) {
    const text = `Te invito a servir en ${siteName} con INVICTOS. Entrá acá para crear tu cuenta: ${state.link}`;
    return (
      <section className="flex flex-col gap-3.5 rounded-[20px] bg-surface p-5">
        <h2 className="text-[17px] font-semibold">Invitación lista</h2>
        <p className="text-sm text-muted">Mandale este link a {state.email}. Vence en 14 días.</p>
        <p className="rounded-xl bg-bg px-3 py-2.5 text-[13px] break-all">{state.link}</p>
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className={buttonStyles.primary}>
          Mandar por WhatsApp
        </a>
        <button
          onClick={() => navigator.clipboard.writeText(state.link!).then(() => setCopied(true))}
          className={buttonStyles.secondary}
        >
          {copied ? "Link copiado" : "Copiar link"}
        </button>
        <button onClick={() => window.location.reload()} className="py-1 text-sm text-muted">
          Invitar a otra persona
        </button>
      </section>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3.5 rounded-[20px] bg-surface p-5">
      <h2 className="text-[17px] font-semibold">Invitar servidor</h2>
      <Field label="Nombre">
        <input name="fullName" placeholder="Nombre y apellido" className={`${inputStyles} h-12`} />
      </Field>
      <Field label="Email">
        <input name="email" type="email" required placeholder="nombre@email.com" className={`${inputStyles} h-12`} />
      </Field>
      <Field label="Rol">
        <select name="role" defaultValue="server" className={`${inputStyles} h-12`}>
          {ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </Field>
      {state?.error && <p role="alert" className="rounded-xl bg-warn-bg px-3.5 py-2.5 text-sm text-warn-ink">{state.error}</p>}
      <button disabled={pending} className={`${buttonStyles.primary} h-12 text-[15px]`}>
        {pending ? "Creando…" : "Crear invitación"}
      </button>
    </form>
  );
}
