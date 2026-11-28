import { notFound } from "next/navigation";
import { updateYouth } from "@/server/actions/youths";
import { requireMembership } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { getYouth } from "@/server/queries";
import { YouthForm } from "@/components/youth-form";
import { DeactivateButton } from "../active-controls";

export const metadata = { title: "Editar joven · INVICTOS" };

export default async function EditYouthPage({ params }: { params: Promise<{ siteId: string; youthId: string }> }) {
  const { siteId, youthId } = await params;
  const { site } = await requireMembership(siteId);
  const row = await getYouth(site.id, youthId);
  if (!row) notFound();
  const { youth } = row;
  const photos = await signPhotos([youth.photoPath]);
  return (
    <>
      <YouthForm
        mode="edit"
        draftKey={`youth-draft:${site.id}:${youth.id}`}
        action={updateYouth.bind(null, site.id, youth.id)}
        cancelHref={`/s/${site.id}/jovenes/${youth.id}`}
        defaults={{ ...youth, photoUrl: youth.photoPath ? photos[youth.photoPath] : null }}
      />
      {youth.active && (
        <div className="mx-auto flex max-w-lg justify-center px-5 pb-6">
          <DeactivateButton siteId={site.id} youthId={youth.id} name={youth.firstName} />
        </div>
      )}
    </>
  );
}
