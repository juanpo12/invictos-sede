"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AttendanceIcon, BellIcon, ChevronDown, HomeIcon, ServerIcon, SettingsIcon, UsersIcon } from "./icons";
import { Avatar, cn } from "./ui";

type NavProps = {
  siteId: string;
  siteName: string;
  userName: string;
  roleLabel: string;
  isAdmin: boolean;
  openAlerts: number;
};

type NavItem = { href: string; label: string; Icon: typeof HomeIcon; exact?: boolean; badge?: boolean };

function useItems(siteId: string, isAdmin: boolean) {
  const base = `/s/${siteId}`;
  const items: NavItem[] = [
    { href: base, label: "Inicio", Icon: HomeIcon, exact: true },
    { href: `${base}/asistencia`, label: "Asistencia", Icon: AttendanceIcon },
    { href: `${base}/jovenes`, label: "Jóvenes", Icon: UsersIcon },
    { href: `${base}/alertas`, label: "Alertas", Icon: BellIcon, badge: true },
  ];
  const extra: NavItem[] = [
    ...(isAdmin ? [{ href: `${base}/servidores`, label: "Servidores", Icon: ServerIcon }] : []),
    { href: `${base}/ajustes`, label: "Ajustes", Icon: SettingsIcon },
  ];
  return { items, extra };
}

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

/** Mobile: 4 tabs at the bottom. */
export function BottomNav({ siteId, isAdmin, openAlerts }: NavProps) {
  const pathname = usePathname();
  const { items } = useItems(siteId, isAdmin);
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-bg/95 px-3 pt-2 pb-[max(env(safe-area-inset-bottom),12px)] backdrop-blur lg:hidden"
    >
      {items.map(({ href, label, Icon, exact, badge }) => {
        const active = isActive(pathname, href, exact);
        return (
          <Link
            key={href}
            href={href}
            prefetch
            className={cn("relative flex flex-col items-center gap-1 py-1 text-[11px] transition-transform active:scale-90", active ? "font-semibold text-ink" : "font-medium text-muted")}
          >
            <Icon size={24} strokeWidth={active ? 1.8 : 1.6} className={active ? "" : "text-icon"} />
            {label}
            {badge && openAlerts > 0 && <span className="absolute top-1 left-[calc(50%+6px)] h-2 w-2 rounded-full bg-warn" />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Desktop: sidebar with site switcher. */
export function Sidebar({ siteId, siteName, userName, roleLabel, isAdmin, openAlerts }: NavProps) {
  const pathname = usePathname();
  const { items, extra } = useItems(siteId, isAdmin);
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-7 border-r border-line px-[18px] py-7 lg:flex">
      <div className="flex flex-col gap-3.5 px-2.5">
        <span className="text-[15px] font-bold tracking-[.34em]">INVICTOS</span>
        <Link href="/sedes?elegir=1" className="flex h-12 items-center justify-between rounded-xl border border-line px-3">
          <span className="flex flex-col leading-tight">
            <span className="text-[11px] font-medium text-muted">Sede</span>
            <span className="text-sm font-medium">{siteName}</span>
          </span>
          <ChevronDown size={14} className="text-icon" />
        </Link>
      </div>
      <nav aria-label="Navegación principal" className="flex flex-col gap-0.5">
        {[...items, ...extra].map(({ href, label, Icon, exact, badge }) => {
          const active = isActive(pathname, href, exact);
          return (
            <Link
              key={href}
              href={href}
              prefetch
              className={cn(
                "flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-transform active:scale-[.98]",
                active ? "bg-surface font-semibold text-ink" : "font-medium text-muted hover:bg-surface/60",
              )}
            >
              <Icon size={20} className={active ? "" : "text-icon"} />
              {label}
              {badge && openAlerts > 0 && (
                <span className="ml-auto flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-warn-bg px-1.5 text-xs font-semibold text-warn-ink">
                  {openAlerts}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex items-center gap-2.5 rounded-[14px] bg-surface p-2.5">
        <Avatar name={userName} size={36} />
        <div>
          <p className="text-sm font-semibold">{userName}</p>
          <p className="text-xs text-muted">{roleLabel}</p>
        </div>
      </div>
    </aside>
  );
}
