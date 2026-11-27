import { and, count, eq } from "drizzle-orm";
import { BottomNav, Sidebar } from "@/components/app-nav";
import { requireMembership, hasRole } from "@/server/auth";
import { db, schema } from "@/server/db";

const ROLE_LABEL = { admin: "Administrador", leader: "Líder", server: "Servidor" } as const;

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { user, site, role } = await requireMembership(siteId);
  const [{ n: openAlerts }] = await db
    .select({ n: count() })
    .from(schema.alerts)
    .where(and(eq(schema.alerts.siteId, site.id), eq(schema.alerts.status, "open")));

  const nav = {
    siteId: site.id,
    siteName: site.name,
    userName: user.fullName,
    roleLabel: ROLE_LABEL[role],
    isAdmin: hasRole(role, "admin"),
    openAlerts,
  };
  return (
    <div className="flex min-h-dvh">
      <Sidebar {...nav} />
      <div className="min-w-0 flex-1 pb-28 lg:pb-12">{children}</div>
      <BottomNav {...nav} />
    </div>
  );
}
