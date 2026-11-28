import { and, count, eq } from "drizzle-orm";
import { Suspense } from "react";
import { BottomNav, Sidebar } from "@/components/app-nav";
import { requireMembership, hasRole } from "@/server/auth";
import { db, schema } from "@/server/db";

const ROLE_LABEL = { admin: "Administrador", leader: "Líder", server: "Servidor" } as const;

type NavInfo = Omit<React.ComponentProps<typeof Sidebar>, "openAlerts">;

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { user, site, role } = await requireMembership(siteId);

  const nav: NavInfo = {
    siteId: site.id,
    siteName: site.name,
    userName: user.fullName,
    roleLabel: ROLE_LABEL[role],
    isAdmin: hasRole(role, "admin"),
  };
  return (
    <div className="flex min-h-dvh">
      {/* The alert badge streams in on its own so it never holds up the screen. */}
      <Suspense fallback={<Nav nav={nav} openAlerts={0} />}>
        <NavWithAlerts nav={nav} />
      </Suspense>
      <div className="min-w-0 flex-1 pb-28 lg:pb-12">{children}</div>
    </div>
  );
}

async function NavWithAlerts({ nav }: { nav: NavInfo }) {
  const [{ n }] = await db
    .select({ n: count() })
    .from(schema.alerts)
    .where(and(eq(schema.alerts.siteId, nav.siteId), eq(schema.alerts.status, "open")));
  return <Nav nav={nav} openAlerts={n} />;
}

function Nav({ nav, openAlerts }: { nav: NavInfo; openAlerts: number }) {
  return (
    <>
      <Sidebar {...nav} openAlerts={openAlerts} />
      <BottomNav {...nav} openAlerts={openAlerts} />
    </>
  );
}
