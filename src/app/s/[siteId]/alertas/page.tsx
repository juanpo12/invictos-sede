import { hasRole, requireMembership } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { listAlerts, listMemberNames } from "@/server/queries";
import { formatShortDate } from "@/lib/dates";
import { AlertsView } from "./alerts-view";

export const metadata = { title: "Alertas · INVICTOS" };

export default async function AlertsPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ ver?: string }>;
}) {
  const [{ siteId }, { ver }] = await Promise.all([params, searchParams]);
  const { user, site, role } = await requireMembership(siteId);
  const isLeader = hasRole(role, "leader");
  const [alerts, members] = await Promise.all([
    listAlerts(site.id, user.id, "all"),
    // Leaders can give alerts to anyone; servers only to themselves.
    isLeader ? listMemberNames(site.id) : Promise.resolve([{ id: user.id, name: user.fullName }]),
  ]);
  const photos = await signPhotos(alerts.map((a) => a.youthPhoto));

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-5 pt-14 lg:px-10 lg:pt-8">
      <AlertsView
        siteId={site.id}
        userId={user.id}
        initialScope={ver === "todas" ? "all" : "mine"}
        assignees={members}
        canUnassign={isLeader}
        alerts={alerts.map((a) => ({
          id: a.id,
          type: a.type,
          title: a.title,
          youthId: a.youthId,
          youthFirstName: a.youthFirstName,
          youthLastName: a.youthLastName,
          assigneeId: a.assigneeId,
          assigneeName: a.assigneeName,
          dueLabel: a.dueOn ? formatShortDate(a.dueOn) : null,
          photo: a.youthPhoto ? (photos[a.youthPhoto] ?? null) : null,
        }))}
      />
    </main>
  );
}
