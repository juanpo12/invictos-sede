import Link from "next/link";
import { signOut } from "@/server/actions/auth";
import { requireMembership, hasRole } from "@/server/auth";
import { getSiteSchedule, listMySites } from "@/server/queries";
import { describeSchedule } from "@/lib/dates";
import { ChevronRight } from "@/components/icons";
import { Avatar } from "@/components/ui";
import { ThemeToggle } from "./theme-toggle";

export const metadata = { title: "Ajustes · INVICTOS" };

const ROLE_LABEL = { admin: "Administrador", leader: "Líder", server: "Servidor" } as const;

export default async function SettingsPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { user, site, role } = await requireMembership(siteId);
  const [sites, schedule] = await Promise.all([listMySites(user.id), getSiteSchedule(site.id)]);
  const base = `/s/${site.id}`;

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-5 px-5 pt-14 lg:px-10 lg:pt-8">
      <h1 className="text-[30px] font-semibold tracking-tight lg:text-[34px]">Ajustes</h1>

      <section className="flex items-center gap-3.5 rounded-[18px] bg-surface p-4">
        <Avatar name={user.fullName} size={60} />
        <div>
          <p className="text-[17px] font-semibold">{user.fullName}</p>
          <p className="mt-0.5 text-sm text-muted">
            {user.email} · {ROLE_LABEL[role]}
          </p>
        </div>
      </section>

      <Group>
        <Row href="/sedes?elegir=1" label="Sede actual" value={`${site.name}${sites.length > 1 ? ` · ${sites.length} sedes` : ""}`} />
        <div className="flex min-h-14 items-center justify-between px-4">
          <span className="text-base">Modo oscuro</span>
          <ThemeToggle />
        </div>
      </Group>

      <Group title={hasRole(role, "admin") ? "Administración" : "Sede"}>
        <Row
          href={`${base}/ajustes/encuentros`}
          label="Días y horario de encuentros"
          value={describeSchedule(schedule.meetingDays, schedule.meetingTime) ?? (hasRole(role, "admin") ? "Cargar" : "Sin cargar")}
        />
        {hasRole(role, "admin") && <Row href={`${base}/servidores`} label="Servidores y cuentas" />}
      </Group>

      <Group>
        <Row href={`${base}/ajustes/notificaciones`} label="Notificaciones" />
        <Row href="/instalar" label="Instalar en el celular" />
      </Group>

      <form action={signOut}>
        <button className="h-[54px] w-full rounded-2xl border border-line text-base font-medium">Cerrar sesión</button>
      </form>
      <p className="text-center text-[11px] font-bold tracking-[.3em] text-muted">INVICTOS</p>
    </main>
  );
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col divide-y divide-line rounded-[18px] border border-line">
      {title && <p className="px-4 pt-3.5 pb-1 text-xs font-semibold tracking-[.08em] text-muted uppercase">{title}</p>}
      {children}
    </section>
  );
}

function Row({ href, label, value }: { href: string; label: string; value?: string }) {
  return (
    <Link href={href} className="flex min-h-14 items-center justify-between gap-3 px-4">
      <span className="text-base">{label}</span>
      <span className="flex items-center gap-1.5 text-[15px] text-muted">
        {value}
        <ChevronRight size={16} className="text-icon" />
      </span>
    </Link>
  );
}
