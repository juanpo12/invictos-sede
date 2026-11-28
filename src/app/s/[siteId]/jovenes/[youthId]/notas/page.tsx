import Link from "next/link";
import { notFound } from "next/navigation";
import { hasRole, requireMembership, UUID } from "@/server/auth";
import { signPhotos } from "@/server/photos";
import { countNotes, getYouth, listNotes } from "@/server/queries";
import { formatDateTime } from "@/lib/dates";
import { ChevronLeft, LockIcon } from "@/components/icons";
import { Avatar, cn } from "@/components/ui";
import { NoteComposer } from "./note-composer";
import { NoteBody } from "./note-item";

export const metadata = { title: "Notas · INVICTOS" };

export default async function NotesPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string; youthId: string }>;
  searchParams: Promise<{ tipo?: string }>;
}) {
  const [{ siteId, youthId }, { tipo }] = await Promise.all([params, searchParams]);
  const { user, site, role } = await requireMembership(siteId);
  if (!UUID.test(youthId)) notFound();
  const mine = tipo === "mias";

  const [row, notes, counts] = await Promise.all([
    getYouth(site.id, youthId),
    listNotes(site.id, youthId, user.id, mine ? "mine" : "team"),
    countNotes(site.id, youthId, user.id),
  ]);
  if (!row) notFound();
  const photos = await signPhotos([row.youth.photoPath]);
  const name = `${row.youth.firstName} ${row.youth.lastName}`;
  const base = `/s/${site.id}/jovenes/${youthId}`;

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-7rem)] max-w-2xl flex-col lg:min-h-0 lg:pt-8">
      <header className="sticky top-0 z-10 flex flex-col gap-3.5 border-b border-line bg-bg/95 px-5 pt-12 pb-3.5 backdrop-blur lg:static lg:pt-0">
        <div className="flex items-center gap-3">
          <Link href={base} aria-label="Volver" className="-ml-2.5 flex h-11 w-11 items-center justify-center">
            <ChevronLeft size={22} />
          </Link>
          <Avatar name={name} src={row.youth.photoPath ? photos[row.youth.photoPath] : null} size={40} />
          <div>
            <h1 className="text-xl font-semibold">Notas</h1>
            <p className="text-[13px] text-muted">{name}</p>
          </div>
        </div>
        <nav className="grid grid-cols-2 rounded-[14px] bg-surface p-1" aria-label="Tipo de notas">
          <Link
            href={`${base}/notas`}
            aria-current={!mine ? "page" : undefined}
            className={cn("flex h-[38px] items-center justify-center rounded-[10px] text-[15px] font-medium", !mine && "bg-bg shadow-[0_1px_2px_rgba(0,0,0,.06)]")}
          >
            Del equipo · {counts.team}
          </Link>
          <Link
            href={`${base}/notas?tipo=mias`}
            aria-current={mine ? "page" : undefined}
            className={cn("flex h-[38px] items-center justify-center gap-1.5 rounded-[10px] text-[15px] font-medium", mine && "bg-bg shadow-[0_1px_2px_rgba(0,0,0,.06)]")}
          >
            <LockIcon size={14} />
            Mis notas · {counts.mine}
          </Link>
        </nav>
        {mine && <p className="-mt-1 text-[13px] text-muted">Solo vos las ves. Para acordarte de cosas tuyas con {row.youth.firstName}.</p>}
      </header>

      <section className="flex-1 px-5 py-6">
        {notes.length === 0 ? (
          <p className="py-10 text-center text-[15px] text-muted">
            {mine ? "Todavía no escribiste notas privadas." : "Todavía no hay notas del equipo."}
          </p>
        ) : (
          <ol className="relative flex flex-col gap-[22px]">
            <span className="absolute top-2 bottom-2 left-[17px] w-px bg-line" aria-hidden="true" />
            {notes.map((n) => (
              <li key={n.id} className="relative flex gap-3.5">
                <span className="rounded-full border-[3px] border-bg">
                  <Avatar name={n.authorName} size={30} />
                </span>
                <div className="flex flex-1 flex-col gap-1.5 pt-0.5">
                  <p className="text-[13px] text-muted">
                    <span className="font-semibold text-ink">{n.authorId === user.id ? (mine ? "Solo vos" : "Vos") : n.authorName}</span> ·{" "}
                    {formatDateTime(n.createdAt)}
                  </p>
                  <NoteBody
                    key={n.body}
                    siteId={site.id}
                    noteId={n.id}
                    body={n.body}
                    isPrivate={n.isPrivate}
                    canEdit={n.authorId === user.id}
                    canDelete={n.authorId === user.id || (!n.isPrivate && hasRole(role, "admin"))}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <NoteComposer siteId={site.id} youthId={youthId} isPrivate={mine} />
    </main>
  );
}
