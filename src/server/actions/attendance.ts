"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMembership } from "../auth";
import { db, schema } from "../db";

const input = z.object({
  heldOn: z.iso.date(),
  marks: z.array(z.object({ youthId: z.uuid(), status: z.enum(["present", "absent"]) })).max(1000),
});

export async function saveAttendance(siteId: string, payload: z.input<typeof input>) {
  const { user, site } = await requireMembership(siteId);
  const { heldOn, marks } = input.parse(payload);

  // Only youths of this site can be marked.
  const ids = marks.map((m) => m.youthId);
  const valid = ids.length
    ? await db
        .select({ id: schema.youths.id })
        .from(schema.youths)
        .where(and(eq(schema.youths.siteId, site.id), inArray(schema.youths.id, ids)))
    : [];
  const validIds = new Set(valid.map((v) => v.id));

  await db.transaction(async (tx) => {
    const [meeting] = await tx
      .insert(schema.meetings)
      .values({ siteId: site.id, heldOn })
      .onConflictDoUpdate({ target: [schema.meetings.siteId, schema.meetings.heldOn], set: { heldOn } })
      .returning({ id: schema.meetings.id });

    const rows = marks
      .filter((m) => validIds.has(m.youthId))
      .map((m) => ({ meetingId: meeting!.id, youthId: m.youthId, status: m.status, markedBy: user.id, markedAt: new Date() }));
    if (rows.length) {
      await tx
        .insert(schema.attendance)
        .values(rows)
        .onConflictDoUpdate({
          target: [schema.attendance.meetingId, schema.attendance.youthId],
          set: { status: sqlExcluded("status"), markedBy: user.id, markedAt: new Date() },
        });
    }
  });

  revalidatePath(`/s/${site.id}`, "layout");
  return { ok: true as const, present: marks.filter((m) => m.status === "present").length };
}

const eventInput = z.object({
  heldOn: z.iso.date(),
  kind: z.enum(["evangelism", "gathering", "other"]),
  name: z.string().trim().max(60),
});

/** Creates (or renames) a special event on a date. Its attendance is taken like any other day. */
export async function saveEvent(siteId: string, payload: z.input<typeof eventInput>): Promise<{ error?: string }> {
  const { site } = await requireMembership(siteId);
  const parsed = eventInput.safeParse(payload);
  if (!parsed.success) return { error: "Revisá la fecha y el nombre del evento." };
  const { heldOn, kind, name } = parsed.data;

  const [existing] = await db
    .select({ id: schema.meetings.id, kind: schema.meetings.kind })
    .from(schema.meetings)
    .where(and(eq(schema.meetings.siteId, site.id), eq(schema.meetings.heldOn, heldOn)));
  if (existing?.kind === "meeting") {
    return { error: "Ese día ya tiene cargada la asistencia de un encuentro. Elegí otra fecha o borrá esa asistencia primero." };
  }
  if (existing) await db.update(schema.meetings).set({ kind, name: name || null }).where(eq(schema.meetings.id, existing.id));
  else await db.insert(schema.meetings).values({ siteId: site.id, heldOn, kind, name: name || null });

  revalidatePath(`/s/${site.id}`, "layout");
  return {};
}

/** Removes a whole day's attendance, e.g. one saved on the wrong date. */
export async function deleteAttendance(siteId: string, heldOn: string) {
  const { site } = await requireMembership(siteId);
  const day = z.iso.date().parse(heldOn);
  // Marks go with the meeting (cascade).
  await db.delete(schema.meetings).where(and(eq(schema.meetings.siteId, site.id), eq(schema.meetings.heldOn, day)));
  revalidatePath(`/s/${site.id}`, "layout");
}

function sqlExcluded(column: string) {
  return sql.raw(`excluded.${column}`);
}
