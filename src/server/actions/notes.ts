"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasRole, requireMembership } from "../auth";
import { db, schema } from "../db";

const input = z.object({ body: z.string().trim().min(1).max(4000), isPrivate: z.boolean() });

export async function addNote(siteId: string, youthId: string, payload: z.input<typeof input>) {
  const { user, site } = await requireMembership(siteId);
  const { body, isPrivate } = input.parse(payload);
  const [youth] = await db
    .select({ id: schema.youths.id })
    .from(schema.youths)
    .where(and(eq(schema.youths.id, youthId), eq(schema.youths.siteId, site.id)));
  if (!youth) throw new Error("Joven no encontrado");

  await db.insert(schema.notes).values({ siteId: site.id, youthId, authorId: user.id, body, isPrivate });
  revalidatePath(`/s/${site.id}/jovenes/${youthId}`, "layout");
}

/** Only the author can change what a note says. */
export async function updateNote(siteId: string, noteId: string, body: string) {
  const { user, site } = await requireMembership(siteId);
  const text = z.string().trim().min(1).max(4000).parse(body);
  const [note] = await db
    .update(schema.notes)
    .set({ body: text })
    .where(and(eq(schema.notes.id, noteId), eq(schema.notes.siteId, site.id), eq(schema.notes.authorId, user.id)))
    .returning({ youthId: schema.notes.youthId });
  if (!note) throw new Error("No podés editar esta nota.");
  revalidatePath(`/s/${site.id}/jovenes/${note.youthId}`, "layout");
}

/** The author can delete their note; admins can also delete team notes. */
export async function deleteNote(siteId: string, noteId: string) {
  const { user, site, role } = await requireMembership(siteId);
  const [note] = await db
    .select({ authorId: schema.notes.authorId, isPrivate: schema.notes.isPrivate, youthId: schema.notes.youthId })
    .from(schema.notes)
    .where(and(eq(schema.notes.id, noteId), eq(schema.notes.siteId, site.id)));
  if (!note) return;
  const allowed = note.authorId === user.id || (!note.isPrivate && hasRole(role, "admin"));
  if (!allowed) throw new Error("No podés borrar esta nota.");
  await db.delete(schema.notes).where(eq(schema.notes.id, noteId));
  revalidatePath(`/s/${site.id}/jovenes/${note.youthId}`, "layout");
}
