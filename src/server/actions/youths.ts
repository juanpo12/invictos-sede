"use server";

import { and, eq, isNull, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMembership } from "../auth";
import { db, schema } from "../db";
import { removeYouthPhoto, uploadYouthPhoto } from "../photos";
import { sendPushToUsers } from "../push";
import type { FormState } from "./auth";

const optional = z
  .string()
  .trim()
  .transform((v) => v || null)
  .nullable()
  .optional();

const youthSchema = z.object({
  firstName: z.string().trim().min(1, "Falta el nombre."),
  lastName: z.string().trim().default(""),
  phone: optional,
  hasWhatsapp: z.string().optional().transform((v) => v === "on"),
  address: optional,
  guardianContact: optional,
  birthDate: z.union([z.iso.date(), z.literal("")]).optional().transform((v) => v || null),
  invitedByName: optional,
  firstNote: optional,
});

export async function createYouth(siteId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { user, site } = await requireMembership(siteId);
  const parsed = youthSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { firstNote, ...data } = parsed.data;

  const [youth] = await db
    .insert(schema.youths)
    .values({ ...data, siteId: site.id, createdBy: user.id })
    .returning({ id: schema.youths.id });

  const photo = pickPhoto(formData);
  if (photo) {
    try {
      const path = await uploadYouthPhoto(site.id, youth!.id, photo);
      await db.update(schema.youths).set({ photoPath: path }).where(eq(schema.youths.id, youth!.id));
    } catch (e) {
      return { error: (e as Error).message };
    }
  }
  if (firstNote) {
    await db.insert(schema.notes).values({ siteId: site.id, youthId: youth!.id, authorId: user.id, body: firstNote });
  }
  // Welcome follow-up for the person who added them.
  await db.insert(schema.alerts).values({
    siteId: site.id,
    youthId: youth!.id,
    type: "welcome",
    title: `Llamar a ${data.firstName} después de su segundo encuentro`,
    assigneeId: user.id,
  });

  revalidatePath(`/s/${site.id}`, "layout");
  redirect(`/s/${site.id}/jovenes/${youth!.id}`);
}

export async function updateYouth(siteId: string, youthId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { site } = await requireMembership(siteId);
  const parsed = youthSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { firstNote, ...data } = parsed.data;
  void firstNote;

  const updated = await db
    .update(schema.youths)
    .set(data)
    .where(and(eq(schema.youths.id, youthId), eq(schema.youths.siteId, site.id)))
    .returning({ id: schema.youths.id });
  if (!updated.length) return { error: "No encontramos a este joven." };

  const photo = pickPhoto(formData);
  if (photo) {
    try {
      const [{ old }] = await db.select({ old: schema.youths.photoPath }).from(schema.youths).where(eq(schema.youths.id, youthId));
      const path = await uploadYouthPhoto(site.id, youthId, photo);
      await db.update(schema.youths).set({ photoPath: path }).where(eq(schema.youths.id, youthId));
      if (old) await removeYouthPhoto(old);
    } catch (e) {
      return { error: (e as Error).message };
    }
  }
  revalidatePath(`/s/${site.id}`, "layout");
  redirect(`/s/${site.id}/jovenes/${youthId}`);
}

/**
 * "Dar de baja": the youth leaves the lists and stops generating alerts, but
 * their history stays and they can be brought back.
 */
export async function setYouthActive(siteId: string, youthId: string, active: boolean) {
  const { user, site } = await requireMembership(siteId);
  const updated = await db
    .update(schema.youths)
    .set({ active })
    .where(and(eq(schema.youths.id, youthId), eq(schema.youths.siteId, site.id)))
    .returning({ id: schema.youths.id });
  if (!updated.length) throw new Error("Joven no encontrado");
  if (!active) {
    await db
      .update(schema.alerts)
      .set({ status: "done", resolvedAt: new Date(), resolvedBy: user.id })
      .where(and(eq(schema.alerts.youthId, youthId), eq(schema.alerts.siteId, site.id), eq(schema.alerts.status, "open")));
  }
  revalidatePath(`/s/${site.id}`, "layout");
}

/** The form has two file inputs (camera and gallery); use whichever has a file. */
function pickPhoto(formData: FormData) {
  return formData.getAll("photo").find((f): f is File => f instanceof File && f.size > 0) ?? null;
}

/**
 * Leaders and admins choose which server accompanies a youth.
 * Open alerts that were unassigned or assigned to the previous mentor move to the new one.
 */
export async function setMentor(siteId: string, youthId: string, mentorId: string | null) {
  const { user, site } = await requireMembership(siteId, "leader");
  const [youth] = await db
    .select()
    .from(schema.youths)
    .where(and(eq(schema.youths.id, youthId), eq(schema.youths.siteId, site.id)));
  if (!youth) throw new Error("Joven no encontrado");

  if (mentorId) {
    const [member] = await db
      .select({ id: schema.memberships.id })
      .from(schema.memberships)
      .where(and(eq(schema.memberships.siteId, site.id), eq(schema.memberships.userId, mentorId)));
    if (!member) throw new Error("Esa persona no sirve en esta sede");
  }
  if (youth.mentorId === mentorId) return;

  await db.transaction(async (tx) => {
    await tx.update(schema.youths).set({ mentorId }).where(eq(schema.youths.id, youth.id));
    if (mentorId) {
      await tx
        .update(schema.alerts)
        .set({ assigneeId: mentorId })
        .where(
          and(
            eq(schema.alerts.youthId, youth.id),
            eq(schema.alerts.status, "open"),
            youth.mentorId
              ? or(isNull(schema.alerts.assigneeId), eq(schema.alerts.assigneeId, youth.mentorId))
              : isNull(schema.alerts.assigneeId),
          ),
        );
    }
  });

  if (mentorId && mentorId !== user.id) {
    const [prefs] = await db
      .select()
      .from(schema.notificationPreferences)
      .where(eq(schema.notificationPreferences.userId, mentorId));
    if ((prefs?.assignedAlerts ?? true) && !(prefs?.mutedSiteIds ?? []).includes(site.id)) {
      await sendPushToUsers([mentorId], {
        title: `Te toca acompañar a ${youth.firstName}`,
        body: `${user.fullName} te asignó a ${youth.firstName} ${youth.lastName} en ${site.name}.`,
        url: `/s/${site.id}/jovenes/${youth.id}`,
        tag: `mentor-${youth.id}`,
      });
    }
  }
  revalidatePath(`/s/${site.id}`, "layout");
}
