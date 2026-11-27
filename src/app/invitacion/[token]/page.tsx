import { and, eq, gt, isNull } from "drizzle-orm";
import Link from "next/link";
import { acceptInvitation, declineInvitation } from "@/server/actions/auth";
import { getSessionUser } from "@/server/auth";
import { db, schema } from "@/server/db";
import { Avatar, buttonStyles } from "@/components/ui";
import { CheckIcon } from "@/components/icons";
import { SignUpForm } from "./sign-up-form";

const ROLE_LABEL = { admin: "Administrador", leader: "Líder", server: "Servidor" } as const;
const ROLE_CAN = {
  admin: ["Gestionar cuentas y roles de la sede", "Ver y editar todos los datos", "Tomar asistencia y agregar notas"],
  leader: ["Ver teléfonos y direcciones", "Asignar y resolver alertas", "Tomar asistencia y agregar notas"],
  server: ["Tomar asistencia", "Agregar notas sobre los chicos", "Recibir y resolver las alertas que te asignen"],
} as const;

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [row] = await db
    .select({ inv: schema.invitations, siteName: schema.sites.name, inviter: schema.profiles.fullName })
    .from(schema.invitations)
    .innerJoin(schema.sites, eq(schema.sites.id, schema.invitations.siteId))
    .leftJoin(schema.profiles, eq(schema.profiles.id, schema.invitations.invitedBy))
    .where(
      and(
        eq(schema.invitations.token, token),
        isNull(schema.invitations.acceptedAt),
        isNull(schema.invitations.declinedAt),
        gt(schema.invitations.expiresAt, new Date()),
      ),
    );
  const user = await getSessionUser();

  if (!row) {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold">Esta invitación ya no es válida</h1>
        <p className="text-muted">Puede que ya la hayas usado o que haya vencido. Pedile una nueva al administrador de la sede.</p>
        <Link href={user ? "/sedes" : "/login"} className={buttonStyles.secondary}>
          {user ? "Ir a mis sedes" : "Iniciar sesión"}
        </Link>
      </Shell>
    );
  }

  const { inv, siteName, inviter } = row;
  return (
    <Shell>
      <div className="flex items-center">
        {inviter && (
          <span className="rounded-full border-[3px] border-bg">
            <Avatar name={inviter} size={60} />
          </span>
        )}
        <span className="-ml-3.5 flex h-[66px] w-[66px] items-center justify-center rounded-[20px] border-[3px] border-bg bg-ink text-2xl font-semibold text-inverse">
          {siteName[0]}
        </span>
      </div>
      <div className="flex flex-col gap-3">
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight">
          {inviter ? `${inviter} te invitó` : "Te invitaron"} a servir en {siteName}
        </h1>
        <p className="flex items-center gap-2 text-[15px] text-muted">
          Rol: <span className="rounded-full bg-surface px-3 py-1 text-[13px] font-medium text-ink">{ROLE_LABEL[inv.role]}</span>
        </p>
      </div>
      <ul className="flex flex-col gap-3 rounded-[18px] bg-surface p-5 text-[15px]">
        <li className="font-semibold">En {siteName} vas a poder</li>
        {ROLE_CAN[inv.role].map((t) => (
          <li key={t} className="flex gap-2.5">
            <CheckIcon size={20} className="shrink-0 text-ok" />
            {t}
          </li>
        ))}
      </ul>

      {user ? (
        user.email === inv.email ? (
          <div className="mt-auto flex flex-col gap-2">
            <form action={acceptInvitation.bind(null, token)}>
              <button className={`${buttonStyles.primary} w-full`}>Aceptar invitación</button>
            </form>
            <form action={declineInvitation.bind(null, token)}>
              <button className={`${buttonStyles.ghost} w-full`}>Ahora no</button>
            </form>
          </div>
        ) : (
          <p className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn-ink">
            Esta invitación es para {inv.email}, pero entraste como {user.email}. Cerrá sesión y entrá con ese email.
          </p>
        )
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-[15px] text-muted">
            Creá tu cuenta para <b className="font-semibold text-ink">{inv.email}</b>.
          </p>
          <SignUpForm token={token} defaultName={inv.fullName ?? ""} />
          <Link href={`/login?next=/invitacion/${token}`} className="py-2 text-center text-[15px] text-muted">
            ¿Ya usás INVICTOS en otra sede? Iniciá sesión
          </Link>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-6 pt-16 pb-10">
      <p className="text-[11px] font-bold tracking-[.3em]">INVICTOS</p>
      {children}
    </main>
  );
}
