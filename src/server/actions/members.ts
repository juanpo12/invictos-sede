"use server";

import { randomBytes } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMembership } from "../auth";
import { db, schema } from "../db";
import { sendPushToUsers } from "../push";

export type InviteState = { error?: string; link?: string; email?: string } | undefined;

const inviteSchema = z.object({
  fullName: z.string().trim().optional(),
  email: z.email("Escribí un email válido.").transform((v) => v.toLowerCase().trim()),
  role: z.enum(["admin", "leader", "server"]),
});

/** Admins invite by email; the invitation link can also be shared by WhatsApp. */
export async function inviteMember(siteId: string, _: InviteState, formData: FormData): Promise<InviteState> {
  const { user, site } = await requireMembership(siteId, "admin");
  const parsed = inviteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { email, role, fullName } = parsed.data;

  const [existingProfile] = await db.select().from(schema.profiles).where(eq(schema.profiles.email, email));
  if (existingProfile) {
    const [already] = await db
      .select()
      .from(schema.memberships)
      .where(and(eq(schema.memberships.siteId, site.id), eq(schema.memberships.userId, existingProfile.id)));
    if (already) return { error: "Esa persona ya sirve en esta sede." };
  }

  // Replace any previous pending invitation for the same email and site.
  await db
    .update(schema.invitations)
    .set({ declinedAt: new Date() })
    .where(
      and(
        eq(schema.invitations.siteId, site.id),
        eq(schema.invitations.email, email),
        isNull(schema.invitations.acceptedAt),
        isNull(schema.invitations.declinedAt),
      ),
    );

  const token = randomBytes(24).toString("base64url");
  await db.insert(schema.invitations).values({
    siteId: site.id,
    email,
    fullName: fullName || null,
    role,
    token,
    invitedBy: user.id,
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
  });

  // Someone who already uses INVICTOS in another site gets a notification.
  if (existingProfile) {
    const [prefs] = await db
      .select()
      .from(schema.notificationPreferences)
      .where(eq(schema.notificationPreferences.userId, existingProfile.id));
    if (prefs?.invitations ?? true) {
      await sendPushToUsers([existingProfile.id], {
        title: "Nueva invitación",
        body: `${user.fullName} te invitó a servir en ${site.name}.`,
        url: `/invitacion/${token}`,
      });
    }
  }

  revalidatePath(`/s/${site.id}/servidores`);
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return { link: `${base}/invitacion/${token}`, email };
}

export async function changeRole(siteId: string, membershipId: string, role: "admin" | "leader" | "server") {
  const { user, site } = await requireMembership(siteId, "admin");
  const [target] = await db
    .select()
    .from(schema.memberships)
    .where(and(eq(schema.memberships.id, membershipId), eq(schema.memberships.siteId, site.id)));
  if (!target) return;
  if (target.userId === user.id && role !== "admin") {
    const admins = await db
      .select()
      .from(schema.memberships)
      .where(and(eq(schema.memberships.siteId, site.id), eq(schema.memberships.role, "admin")));
    if (admins.length <= 1) throw new Error("La sede necesita al menos un administrador.");
  }
  await db.update(schema.memberships).set({ role }).where(eq(schema.memberships.id, membershipId));
  revalidatePath(`/s/${site.id}/servidores`);
}

export async function revokeInvitation(siteId: string, invitationId: string) {
  const { site } = await requireMembership(siteId, "admin");
  await db
    .update(schema.invitations)
    .set({ declinedAt: new Date() })
    .where(and(eq(schema.invitations.id, invitationId), eq(schema.invitations.siteId, site.id)));
  revalidatePath(`/s/${site.id}/servidores`);
}

/** Takes someone out of the site. Their alerts and youths go back to "unassigned". */
export async function removeMember(siteId: string, membershipId: string) {
  const { user, site } = await requireMembership(siteId, "admin");
  const [target] = await db
    .select()
    .from(schema.memberships)
    .where(and(eq(schema.memberships.id, membershipId), eq(schema.memberships.siteId, site.id)));
  if (!target) return;
  if (target.userId === user.id) throw new Error("No podés quitarte a vos de la sede.");

  await db.transaction(async (tx) => {
    await tx
      .update(schema.alerts)
      .set({ assigneeId: null })
      .where(and(eq(schema.alerts.siteId, site.id), eq(schema.alerts.assigneeId, target.userId), eq(schema.alerts.status, "open")));
    await tx
      .update(schema.youths)
      .set({ mentorId: null })
      .where(and(eq(schema.youths.siteId, site.id), eq(schema.youths.mentorId, target.userId)));
    await tx.delete(schema.memberships).where(eq(schema.memberships.id, target.id));
  });
  revalidatePath(`/s/${site.id}`, "layout");
}
