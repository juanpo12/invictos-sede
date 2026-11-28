import { requireMembership } from "@/server/auth";
import { listMembers, listOpenInvitations } from "@/server/queries";
import { formatShortDate, todayISO } from "@/lib/dates";
import { Avatar } from "@/components/ui";
import { InviteForm, RemoveMemberButton, RoleSelect, RevokeButton } from "./member-controls";

export const metadata = { title: "Servidores · INVICTOS" };

function activity(date: Date | null, days: number | null) {
  if (!date || days === null) return "Nunca entró";
  if (days === 0) return "Activo hoy";
  if (days === 1) return "Activo ayer";
  if (days < 7) return `Hace ${days} días`;
  return `Último ingreso ${formatShortDate(date.toISOString().slice(0, 10))}`;
}

export default async function ServersPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { user, site } = await requireMembership(siteId, "admin");
  const [members, invites] = await Promise.all([listMembers(site.id), listOpenInvitations(site.id)]);
  const activeWeek = members.filter((m) => m.daysSinceSeen !== null && m.daysSinceSeen < 7).length;
  const today = todayISO();

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-5 pt-14 lg:px-10 lg:pt-8">
      <header>
        <h1 className="text-[30px] font-semibold tracking-tight lg:text-[34px]">Servidores</h1>
        <p className="mt-1 text-sm text-muted">
          {site.name} · {members.length} cuentas · {activeWeek} activas esta semana
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col rounded-[20px] border border-line">
            {members.map((m) => (
              <div key={m.membershipId} className="flex items-center gap-3 border-b border-line p-3.5 last:border-0">
                <Avatar name={m.fullName} size={46} dot={m.daysSinceSeen !== null && m.daysSinceSeen < 7 ? "ok" : null} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">
                    {m.fullName} {m.userId === user.id && <span className="font-normal text-muted">(vos)</span>}
                  </p>
                  <p className="truncate text-[13px] text-muted">
                    {activity(m.lastSeenAt, m.daysSinceSeen)}
                    {m.otherSites.length > 0 && ` · también en ${m.otherSites.join(", ")}`}
                  </p>
                </div>
                <RoleSelect siteId={site.id} membershipId={m.membershipId} role={m.role} name={m.fullName} />
                {m.userId !== user.id && <RemoveMemberButton siteId={site.id} membershipId={m.membershipId} name={m.fullName} />}
              </div>
            ))}
          </section>

          {invites.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <h2 className="text-[17px] font-semibold">Invitaciones pendientes</h2>
              {invites.map((inv) => {
                const expired = inv.expiresAt.toISOString().slice(0, 10) < today;
                return (
                  <div key={inv.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold">{inv.fullName || inv.email}</p>
                      <p className="truncate text-[13px] text-muted">
                        {inv.email} · {expired ? "vencida" : `vence ${formatShortDate(inv.expiresAt.toISOString().slice(0, 10))}`}
                      </p>
                    </div>
                    <RevokeButton siteId={site.id} invitationId={inv.id} />
                  </div>
                );
              })}
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <InviteForm siteId={site.id} siteName={site.name} />
          <section className="flex flex-col gap-2.5 rounded-[20px] border border-line p-5 text-sm leading-relaxed">
            <h2 className="text-[15px] font-semibold">Qué puede hacer cada rol</h2>
            <p><b className="font-semibold">Administrador</b> · cuentas, roles y todos los datos de la sede.</p>
            <p><b className="font-semibold">Líder</b> · lo mismo que un servidor y además asigna alertas a otros.</p>
            <p><b className="font-semibold">Servidor</b> · toma asistencia, agrega notas, se pone alertas y resuelve las suyas.</p>
            <p className="mt-1 text-[13px] text-muted">Una persona puede servir en varias sedes, con un rol distinto en cada una.</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
