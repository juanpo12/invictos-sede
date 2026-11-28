import Link from "next/link";
import { redirect } from "next/navigation";
import { enterSite } from "@/server/actions/site";
import { signOut } from "@/server/actions/auth";
import { requireUser } from "@/server/auth";
import { listMySites, pendingInvitationsFor } from "@/server/queries";
import { ChevronRight, MailIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { Chip, cn } from "@/components/ui";

export const metadata = { title: "Mis sedes · INVICTOS" };

const ROLE_LABEL = { admin: "Administrador", leader: "Líder", server: "Servidor" } as const;

export default async function SitesPage({ searchParams }: { searchParams: Promise<{ elegir?: string }> }) {
  const [{ elegir }, user] = await Promise.all([searchParams, requireUser()]);
  const [sites, invites] = await Promise.all([listMySites(user.id), pendingInvitationsFor(user.email)]);

  // A single site and nothing pending: go straight in (unless switching on purpose).
  if (!elegir && sites.length === 1 && invites.length === 0) redirect(`/s/${sites[0]!.id}`);

  const firstName = user.fullName.split(" ")[0];
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-7 px-5 pt-16 pb-10 lg:pt-24">
      <div className="flex flex-col gap-2.5">
        <p className="text-[11px] font-bold tracking-[.3em]">INVICTOS</p>
        <h1 className="mt-2 text-[30px] leading-tight font-semibold tracking-tight">
          Hola, {firstName}.
          <br />
          {sites.length ? "¿En qué sede servís hoy?" : "Todavía no tenés sedes"}
        </h1>
        <p className="text-[15px] text-muted">
          {sites.length ? "Solo ves las sedes donde te invitaron a servir." : "Cuando un administrador te invite, la sede aparece acá."}
        </p>
      </div>

      {sites.length > 0 && (
        <div className="flex flex-col gap-3">
          {sites.map((s, i) => (
            <form key={s.id} action={enterSite.bind(null, s.id)}>
              <SubmitButton
                className={cn(
                  "flex w-full items-center gap-3.5 rounded-[20px] border p-[18px] text-left transition active:scale-[.99]",
                  i === 0 ? "border-[1.5px] border-ink" : "border-line",
                )}
              >
                <span
                  className={cn(
                    "flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl text-lg font-semibold",
                    i === 0 ? "bg-ink text-inverse" : "bg-surface",
                  )}
                >
                  {s.name.slice(0, 1)}
                </span>
                <span className="flex flex-1 flex-col gap-0.5">
                  <span className="text-lg font-semibold">{s.name}</span>
                  <span className="text-sm text-muted">
                    {ROLE_LABEL[s.role]} · {s.youthCount} {s.youthCount === 1 ? "joven" : "jóvenes"}
                  </span>
                </span>
                {s.openAlerts > 0 ? <Chip tone="warn" dot={false}>{s.openAlerts} {s.openAlerts === 1 ? "alerta" : "alertas"}</Chip> : <Chip tone="off" dot={false}>Al día</Chip>}
              </SubmitButton>
            </form>
          ))}
        </div>
      )}

      {invites.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">Invitaciones</p>
          {invites.map((inv) => (
            <Link key={inv.id} href={`/invitacion/${inv.token}`} className="flex items-center gap-3.5 rounded-[20px] bg-surface p-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bg">
                <MailIcon size={20} />
              </span>
              <span className="flex flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold">Te invitaron a {inv.siteName}</span>
                <span className="text-[13px] text-muted">
                  Como {ROLE_LABEL[inv.role]}
                  {inv.invitedByName ? ` · de ${inv.invitedByName}` : ""}
                </span>
              </span>
              <ChevronRight size={18} className="text-icon" />
            </Link>
          ))}
        </div>
      )}

      <form action={signOut} className="mt-auto">
        <SubmitButton className="w-full py-3 text-[15px] text-muted">Cerrar sesión</SubmitButton>
      </form>
    </main>
  );
}
