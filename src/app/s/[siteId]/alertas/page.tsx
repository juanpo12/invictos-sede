import { requireMembership } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { listAlerts } from "@/server/queries";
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
  const { user, site } = await requireMembership(siteId);
  const alerts = await listAlerts(site.id, user.id, "all");
  const photos = await signPhotos(alerts.map((a) => a.youthPhoto));

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-5 pt-14 lg:px-10 lg:pt-8">
      <AlertsView
        siteId={site.id}
        userId={user.id}
        initialScope={ver === "todas" ? "all" : "mine"}
        alerts={alerts.map((a) => ({
          id: a.id,
          type: a.type,
          title: a.title,
          youthId: a.youthId,
          youthFirstName: a.youthFirstName,
          youthLastName: a.youthLastName,
          assigneeId: a.assigneeId,
          assigneeName: a.assigneeName,
          photo: a.youthPhoto ? (photos[a.youthPhoto] ?? null) : null,
        }))}
      />
    </main>
  );
}
