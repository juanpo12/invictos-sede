import Link from "next/link";
import { requireMembership } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { listYouths, type YouthFilter } from "@/server/queries";
import { formatShortDate } from "@/lib/dates";
import { ChevronRight, PlusIcon, SearchIcon } from "@/components/icons";
import { Avatar, Chip, cn, EmptyState, buttonStyles } from "@/components/ui";

export const metadata = { title: "Jóvenes · INVICTOS" };

const FILTERS: { id: YouthFilter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "ausentes", label: "Ausentes recientes" },
  { id: "alertas", label: "Con alertas" },
  { id: "mios", label: "Los que acompaño" },
];

export default async function YouthsPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ filtro?: string; q?: string }>;
}) {
  const [{ siteId }, sp] = await Promise.all([params, searchParams]);
  const { site, user } = await requireMembership(siteId);
  const filter = (FILTERS.find((f) => f.id === sp.filtro)?.id ?? "todos") as YouthFilter;
  const q = (sp.q ?? "").slice(0, 80);

  const [rows, all] = await Promise.all([listYouths(site.id, filter, q, user.id), filter === "todos" && !q ? null : listYouths(site.id)]);
  const total = (all ?? rows).length;
  const photos = await signPhotos(rows.map((r) => r.photoPath));
  const base = `/s/${site.id}`;
  const href = (f: YouthFilter) => `${base}/jovenes?${new URLSearchParams({ ...(f !== "todos" && { filtro: f }), ...(q && { q }) })}`;

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-3.5 px-5 pt-14 lg:px-10 lg:pt-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-[30px] font-semibold tracking-tight lg:text-[34px]">Jóvenes</h1>
          <p className="mt-1 text-sm text-muted">
            {total} en {site.name}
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

      <form className="flex h-12 items-center gap-2.5 rounded-[14px] bg-surface px-4">
        <SearchIcon size={18} className="text-icon" />
        {filter !== "todos" && <input type="hidden" name="filtro" value={filter} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Buscar por nombre"
          aria-label="Buscar por nombre"
          className="flex-1 bg-transparent text-base outline-none placeholder:text-muted"
        />
      </form>

      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0">
        {FILTERS.map((f) => (
          <Link
            key={f.id}
            href={href(f.id)}
            className={cn(
              "flex h-[38px] shrink-0 items-center rounded-full border px-4 text-sm font-medium",
              f.id === filter ? "border-ink bg-ink text-inverse" : "border-line",
            )}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        total === 0 ? (
          <EmptyState
            title="Todavía no hay jóvenes"
            body="Agregá al primero y empezá a llevar la asistencia."
            action={<Link href={`${base}/jovenes/nuevo`} className={buttonStyles.primary}>Agregar joven</Link>}
          />
        ) : (
          <EmptyState
            title="Nadie por acá"
            body={
              q
                ? `No encontramos a “${q}”.`
                : filter === "mios"
                  ? "Todavía no te asignaron a nadie para acompañar."
                  : "No hay jóvenes con este filtro. ¡Buena señal!"
            }
          />
        )
      ) : (
        <ul className="grid gap-2 pt-1 lg:grid-cols-2">
          {rows.map((y) => (
            <li key={y.id}>
              <Link href={`${base}/jovenes/${y.id}`} className="flex items-center gap-3.5 rounded-2xl border border-line p-3 transition hover:bg-surface/50">
                <Avatar name={`${y.firstName} ${y.lastName}`} src={y.photoPath ? photos[y.photoPath] : null} size={52} dot={y.recentlyAbsent ? "off" : "ok"} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">
                    {y.firstName} {y.lastName}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">{y.lastPresent ? `Última vez · ${formatShortDate(y.lastPresent)}` : "Todavía no vino"}</p>
                </div>
                {y.hasAlert && <Chip tone="warn" dot={false}>Alerta</Chip>}
                <ChevronRight size={16} className="text-[#B5B5B5]" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
