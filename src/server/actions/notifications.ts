"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "../auth";
import { db, schema } from "../db";
import { sendPushToUsers } from "../push";

const subSchema = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string().min(10), auth: z.string().min(5) }),
});

export async function savePushSubscription(sub: unknown, userAgent: string) {
  const user = await requireUser();
  const { endpoint, keys } = subSchema.parse(sub);
  await db
    .insert(schema.pushSubscriptions)
    .values({ userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent: userAgent.slice(0, 300) })
    .onConflictDoUpdate({
      target: schema.pushSubscriptions.endpoint,
      set: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth },
    });
  await db.insert(schema.notificationPreferences).values({ userId: user.id }).onConflictDoNothing();
  return { ok: true };
}

export async function sendTestNotification() {
  const user = await requireUser();
  return sendPushToUsers([user.id], {
    title: "¡Los avisos funcionan!",
    body: "Así te van a llegar los cumpleaños, ausencias y seguimientos.",
    url: "/sedes",
  });
}

const prefsSchema = z.object({
  birthdays: z.boolean(),
  birthdayLeadDays: z.union([z.literal(0), z.literal(1), z.literal(3), z.literal(7)]),
  absences: z.boolean(),
  assignedAlerts: z.boolean(),
  invitations: z.boolean(),
  meetingReminder: z.boolean(),
  mutedSiteIds: z.array(z.uuid()),
});

export async function updateNotificationPreferences(input: z.input<typeof prefsSchema>) {
  const user = await requireUser();
  const prefs = prefsSchema.parse(input);
  await db
    .insert(schema.notificationPreferences)
    .values({ userId: user.id, ...prefs })
    .onConflictDoUpdate({ target: schema.notificationPreferences.userId, set: prefs });
  revalidatePath("/ajustes/notificaciones");
}
