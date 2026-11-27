import Link from "next/link";
import { requireMembership } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { listAlerts } from "@/server/queries";
import { AlertCard } from "@/components/alert-card";
import { CheckIcon } from "@/components/icons";
import { cn } from "@/components/ui";

export const metadata = { title: "Alertas · INVICTOS" };

export default async function AlertsPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ ver?: string }>;
}) {
  const [{ siteId }, { ver }] = await Promise.all([params, searchParams]);
  const { user, site } = await requireMembership(siteId);
  const scope = ver === "todas" ? "all" : "mine";
  const alerts = await listAlerts(site.id, user.id, scope);
  const photos = await signPhotos(alerts.map((a) => a.youthPhoto));
  const base = `/s/${site.id}/alertas`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-5 pt-14 lg:px-10 lg:pt-8">
      <header>
        <h1 className="text-[30px] font-semibold tracking-tight lg:text-[34px]">Alertas</h1>
        <p className="mt-1 text-sm text-muted">
          {alerts.length === 0 ? "Nada pendiente" : `${alerts.length} ${alerts.length === 1 ? "pendiente" : "pendientes"}`}
        </p>
      </header>
      <nav className="grid grid-cols-2 rounded-[14px] bg-surface p-1" aria-label="Qué alertas ver">
        <Link href={base} className={cn("flex h-10 items-center justify-center rounded-[10px] text-[15px] font-medium", scope === "mine" && "bg-bg shadow-[0_1px_2px_rgba(0,0,0,.06)]")}>
          Asignadas a mí
        </Link>
        <Link href={`${base}?ver=todas`} className={cn("flex h-10 items-center justify-center rounded-[10px] text-[15px] font-medium", scope === "all" && "bg-bg shadow-[0_1px_2px_rgba(0,0,0,.06)]")}>
          Toda la sede
        </Link>
      </nav>

      {alerts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-ok text-ok">
            <CheckIcon size={30} />
          </span>
          <p className="text-[17px] font-semibold">Todo al día</p>
          <p className="max-w-xs text-sm text-muted">No quedan alertas pendientes. Gracias por cuidar a los chicos.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {alerts.map((a) => (
            <AlertCard key={a.id} siteId={site.id} alert={a} photo={a.youthPhoto ? photos[a.youthPhoto] : null} currentUserId={user.id} />
          ))}
        </div>
      )}
    </main>
  );
}
