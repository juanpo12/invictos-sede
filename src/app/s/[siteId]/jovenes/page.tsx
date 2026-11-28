import Link from "next/link";
import { requireMembership } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { listInactiveYouths, listYouths } from "@/server/queries";
import { formatShortDate } from "@/lib/dates";
import { PlusIcon } from "@/components/icons";
import { cn, buttonStyles } from "@/components/ui";
import { YouthList, type YouthFilter } from "./youth-list";

export const metadata = { title: "Jóvenes · INVICTOS" };

const FILTER_IDS: YouthFilter[] = ["todos", "activos", "ausentes", "alertas", "mios"];

export default async function YouthsPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ filtro?: string; q?: string }>;
}) {
  const [{ siteId }, sp] = await Promise.all([params, searchParams]);
  const { site, user } = await requireMembership(siteId);
  const [rows, inactive] = await Promise.all([listYouths(site.id), listInactiveYouths(site.id)]);
  const photos = await signPhotos(rows.map((r) => r.photoPath));
  const base = `/s/${site.id}`;

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-3.5 px-5 pt-14 lg:px-10 lg:pt-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-[30px] font-semibold tracking-tight lg:text-[34px]">Jóvenes</h1>
          <p className="mt-1 text-sm text-muted">
            {rows.length} en {site.name}
          </p>
        </div>
        <Link href={`${base}/jovenes/nuevo`} aria-label="Agregar joven" className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-inverse lg:hidden">
          <PlusIcon size={22} />
        </Link>
        <Link href={`${base}/jovenes/nuevo`} className={cn(buttonStyles.primary, "h-12 text-[15px] max-lg:hidden")}>
          <PlusIcon size={18} />
          Agregar joven
        </Link>
      </header>

      <YouthList
        base={base}
        initialFilter={FILTER_IDS.find((f) => f === sp.filtro) ?? "todos"}
        initialQuery={(sp.q ?? "").slice(0, 80)}
        youths={rows.map((y) => ({
          id: y.id,
          name: `${y.firstName} ${y.lastName}`.trim(),
          photo: y.photoPath ? (photos[y.photoPath] ?? null) : null,
          hint: y.lastPresent ? `Última vez · ${formatShortDate(y.lastPresent)}` : "Todavía no vino",
          recentlyAbsent: y.recentlyAbsent,
          hasAlert: y.hasAlert,
          mine: y.mentorId === user.id,
        }))}
      />

      {inactive.length > 0 && (
        <details className="mt-3 rounded-2xl border border-line px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-muted">Dados de baja · {inactive.length}</summary>
          <ul className="mt-2 flex flex-col">
            {inactive.map((y) => (
              <li key={y.id}>
                <Link href={`${base}/jovenes/${y.id}`} prefetch={false} className="flex items-center justify-between border-t border-line py-3 text-[15px]">
                  {`${y.firstName} ${y.lastName}`.trim()}
                  <span className="text-[13px] text-muted">Ver y reactivar</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}
