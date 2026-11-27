"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMembership } from "../auth";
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
