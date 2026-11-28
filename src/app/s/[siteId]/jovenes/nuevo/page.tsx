import { createYouth } from "@/server/actions/youths";
import { requireMembership } from "@/server/auth";
import { YouthForm } from "@/components/youth-form";

export const metadata = { title: "Agregar joven · INVICTOS" };

export default async function NewYouthPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const { site } = await requireMembership(siteId);
  return <YouthForm mode="create" draftKey={`youth-draft:${site.id}:new`} action={createYouth.bind(null, site.id)} cancelHref={`/s/${site.id}/jovenes`} />;
}
