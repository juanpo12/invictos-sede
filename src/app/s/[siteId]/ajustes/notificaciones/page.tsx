import { requireMembership } from "@/server/auth";
import { getNotificationPreferences, listMySites } from "@/server/queries";
import { BackLink } from "@/components/ui";
import { NotificationSettings } from "./notification-settings";

export const metadata = { title: "Notificaciones · INVICTOS" };

export default async function NotificationsPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { user, site } = await requireMembership(siteId);
  const [prefs, sites] = await Promise.all([getNotificationPreferences(user.id), listMySites(user.id)]);
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-5 px-5 pt-12 lg:px-10 lg:pt-8">
      <BackLink href={`/s/${site.id}/ajustes`} label="Volver a Ajustes" />
      <div>
        <h1 className="text-[30px] font-semibold tracking-tight">Notificaciones</h1>
        <p className="mt-1 text-sm text-muted">Avisos en tu celular, aunque la app esté cerrada.</p>
      </div>
      <NotificationSettings
        initial={{
          birthdays: prefs.birthdays,
          birthdayLeadDays: prefs.birthdayLeadDays as 0 | 1 | 3 | 7,
          absences: prefs.absences,
          assignedAlerts: prefs.assignedAlerts,
          invitations: prefs.invitations,
          meetingReminder: prefs.meetingReminder,
          mutedSiteIds: prefs.mutedSiteIds,
        }}
        sites={sites.map((s) => ({ id: s.id, name: s.name }))}
      />
    </main>
  );
}
