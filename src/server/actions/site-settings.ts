"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMembership } from "../auth";
import { db, schema } from "../db";

const scheduleSchema = z.object({
  days: z.array(z.number().int().min(0).max(6)).max(7),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Elegí una hora válida.")
    .nullable(),
});

export async function updateMeetingSchedule(siteId: string, input: z.input<typeof scheduleSchema>) {
  const { site } = await requireMembership(siteId, "admin");
  const { days, time } = scheduleSchema.parse(input);
  await db
    .update(schema.sites)
    .set({ meetingDays: [...new Set(days)].sort(), meetingTime: time })
    .where(eq(schema.sites.id, site.id));
  revalidatePath(`/s/${site.id}`, "layout");
}
