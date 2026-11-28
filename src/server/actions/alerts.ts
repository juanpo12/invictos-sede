"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasRole, requireMembership, type SiteContext } from "../auth";
import { db, schema } from "../db";
import { sendPushToUsers } from "../push";

export async function setAlertDone(siteId: string, alertId: string, done: boolean) {
  const { user, site } = await requireMembership(siteId);
  await db
    .update(schema.alerts)
    .set(done ? { status: "done", resolvedAt: new Date(), resolvedBy: user.id } : { status: "open", resolvedAt: null, resolvedBy: null })
    .where(and(eq(schema.alerts.id, alertId), eq(schema.alerts.siteId, site.id)));
  revalidatePath(`/s/${site.id}`, "layout");
}

/**
 * Anyone can set an alert for themselves. Giving one to somebody else, or
 * leaving it unassigned for the team, is for leaders and admins.
 */
async function checkAssignee(ctx: SiteContext, assigneeId: string | null) {
  if (assigneeId === ctx.user.id) return;
  if (!hasRole(ctx.role, "leader")) throw new Error("Solo podés ponerte alertas a vos.");
  if (!assigneeId) return;
  const [member] = await db
    .select({ id: schema.memberships.id })
    .from(schema.memberships)
    .where(and(eq(schema.memberships.siteId, ctx.site.id), eq(schema.memberships.userId, assigneeId)));
  if (!member) throw new Error("Esa persona no sirve en esta sede.");
}

async function notifyAssignee(ctx: SiteContext, assigneeId: string | null, title: string) {
  if (!assigneeId || assigneeId === ctx.user.id) return;
  const [prefs] = await db.select().from(schema.notificationPreferences).where(eq(schema.notificationPreferences.userId, assigneeId));
  if (!(prefs?.assignedAlerts ?? true) || (prefs?.mutedSiteIds ?? []).includes(ctx.site.id)) return;
  await sendPushToUsers([assigneeId], {
    title: "Te asignaron una alerta",
    body: `${ctx.user.fullName}: ${title}`,
    url: `/s/${ctx.site.id}/alertas`,
  });
}

const newAlert = z.object({
  title: z.string().trim().min(1).max(140),
  youthId: z.uuid().nullable(),
  assigneeId: z.uuid().nullable(),
  dueOn: z.union([z.iso.date(), z.literal("")]).transform((v) => v || null),
});

export async function createAlert(siteId: string, payload: z.input<typeof newAlert>): Promise<{ error?: string }> {
  const ctx = await requireMembership(siteId);
  const parsed = newAlert.safeParse(payload);
  if (!parsed.success) return { error: "Escribí de qué se trata la alerta." };
  const { title, youthId, assigneeId, dueOn } = parsed.data;
  try {
    await checkAssignee(ctx, assigneeId);
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (youthId) {
    const [youth] = await db
      .select({ id: schema.youths.id })
      .from(schema.youths)
      .where(and(eq(schema.youths.id, youthId), eq(schema.youths.siteId, ctx.site.id)));
    if (!youth) return { error: "No encontramos a ese joven." };
  }

  await db.insert(schema.alerts).values({ siteId: ctx.site.id, youthId, type: "follow_up", title, assigneeId, dueOn });
  await notifyAssignee(ctx, assigneeId, title);
  revalidatePath(`/s/${ctx.site.id}`, "layout");
  return {};
}

export async function reassignAlert(siteId: string, alertId: string, assigneeId: string | null) {
  const ctx = await requireMembership(siteId);
  await checkAssignee(ctx, assigneeId);
  const [alert] = await db
    .update(schema.alerts)
    .set({ assigneeId })
    .where(and(eq(schema.alerts.id, alertId), eq(schema.alerts.siteId, ctx.site.id)))
    .returning({ title: schema.alerts.title });
  if (alert) await notifyAssignee(ctx, assigneeId, alert.title);
  revalidatePath(`/s/${ctx.site.id}`, "layout");
}
