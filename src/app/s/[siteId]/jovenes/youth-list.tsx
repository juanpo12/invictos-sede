"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, SearchIcon } from "@/components/icons";
import { Avatar, Chip, cn, EmptyState, buttonStyles } from "@/components/ui";

export type YouthFilter = "todos" | "activos" | "ausentes" | "alertas" | "mios";

type Row = {
  id: string;
  name: string;
  photo: string | null;
  hint: string;
  recentlyAbsent: boolean;
  hasAlert: boolean;
  mine: boolean;
};

const FILTERS: { id: YouthFilter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "ausentes", label: "Ausentes recientes" },
  { id: "alertas", label: "Con alertas" },
  { id: "mios", label: "Los que acompaño" },
];

/** Ignores case and accents: "jose" finds "José". */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** The whole list is already here, so searching and filtering are instant. */
export function YouthList({ base, youths, initialFilter, initialQuery }: { base: string; youths: Row[]; initialFilter: YouthFilter; initialQuery: string }) {
  const [filter, setFilter] = useState<YouthFilter>(initialFilter);
  const [query, setQuery] = useState(initialQuery);

  const rows = useMemo(() => {
    const q = fold(query.trim());
    return youths.filter((y) => {
      if (q && !fold(y.name).includes(q)) return false;
      if (filter === "activos") return !y.recentlyAbsent;
      if (filter === "ausentes") return y.recentlyAbsent;
      if (filter === "alertas") return y.hasAlert;
      if (filter === "mios") return y.mine;
      return true;
    });
  }, [youths, filter, query]);

  // Keeps the filter in the URL without asking the server for anything.
  function remember(nextFilter: YouthFilter, nextQuery: string) {
    const params = new URLSearchParams({ ...(nextFilter !== "todos" && { filtro: nextFilter }), ...(nextQuery.trim() && { q: nextQuery.trim() }) });
    window.history.replaceState(null, "", params.size ? `?${params}` : window.location.pathname);
  }

  return (
    <>
      <label className="flex h-12 items-center gap-2.5 rounded-[14px] bg-surface px-4">
        <SearchIcon size={18} className="text-icon" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            remember(filter, e.target.value);
          }}
          placeholder="Buscar por nombre"
          aria-label="Buscar por nombre"
          className="flex-1 bg-transparent text-base outline-none placeholder:text-muted"
        />
      </label>

      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={f.id === filter}
            onClick={() => {
              setFilter(f.id);
              remember(f.id, query);
            }}
            className={cn(
              "flex h-[38px] shrink-0 items-center rounded-full border px-4 text-sm font-medium",
              f.id === filter ? "border-ink bg-ink text-inverse" : "border-line",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        youths.length === 0 ? (
          <EmptyState
            title="Todavía no hay jóvenes"
            body="Agregá al primero y empezá a llevar la asistencia."
            action={<Link href={`${base}/jovenes/nuevo`} className={buttonStyles.primary}>Agregar joven</Link>}
          />
        ) : (
          <EmptyState
            title="Nadie por acá"
            body={
              query.trim()
                ? `No encontramos a “${query.trim()}”.`
                : filter === "mios"
                  ? "Todavía no te asignaron a nadie para acompañar."
                  : "No hay jóvenes con este filtro."
            }
          />
        )
      ) : (
        <ul className="grid gap-2 pt-1 lg:grid-cols-2">
          {rows.map((y) => (
            <li key={y.id}>
              <Link href={`${base}/jovenes/${y.id}`} className="flex items-center gap-3.5 rounded-2xl border border-line p-3 transition hover:bg-surface/50 active:bg-surface">
                <Avatar name={y.name} src={y.photo} size={52} dot={y.recentlyAbsent ? "off" : "ok"} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">{y.name}</p>
                  <p className="mt-0.5 text-[13px] text-muted">{y.hint}</p>
                </div>
                {y.hasAlert && <Chip tone="warn" dot={false}>Alerta</Chip>}
                <ChevronRight size={16} className="text-[#B5B5B5]" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
