import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { addDaysISO, daysUntilBirthday, formatShortDate, nextAge, todayISO, weekdayOf } from "@/lib/dates";
import { db, schema } from "./db";
import { shrinkOriginalPhotos } from "./photos";
import { sendPushToUsers } from "./push";

const ABSENCE_STREAK = 3;
const BIRTHDAY_WINDOW_DAYS = 7;

type Prefs = typeof schema.notificationPreferences.$inferSelect;
const DEFAULT_PREFS: Omit<Prefs, "userId"> = {
  birthdays: true,
  birthdayLeadDays: 3,
  absences: true,
  assignedAlerts: true,
  invitations: true,
  meetingReminder: true,
  mutedSiteIds: [],
};

/**
 * Runs once a day (see vercel.json / README):
 * - creates birthday alerts 7 days ahead and pushes them on each member's chosen lead day,
 * - creates an absence alert when someone misses 3 meetings in a row.
 */
export async function runDailyJob(now = new Date()) {
  const today = todayISO(now);
  const sites = await db
    .select({ id: schema.sites.id, name: schema.sites.name, meetingDays: schema.sites.meetingDays, meetingTime: schema.sites.meetingTime })
    .from(schema.sites);
  const summary = { birthdayAlerts: 0, absenceAlerts: 0, meetingReminders: 0, pushes: 0, photosShrunk: 0 };

  for (const site of sites) {
    const members = await db
      .select({ userId: schema.memberships.userId, role: schema.memberships.role })
      .from(schema.memberships)
      .where(eq(schema.memberships.siteId, site.id));
    if (members.length === 0) continue;

    const prefRows = await db
      .select()
      .from(schema.notificationPreferences)
      .where(inArray(schema.notificationPreferences.userId, members.map((m) => m.userId)));
    const prefsOf = (userId: string) => ({ ...DEFAULT_PREFS, ...prefRows.find((p) => p.userId === userId) });
    const notMuted = (userId: string) => !prefsOf(userId).mutedSiteIds.includes(site.id);

    /* Meeting day reminder */
    if (site.meetingDays.includes(weekdayOf(today))) {
      const recipients = members.map((m) => m.userId).filter((id) => notMuted(id) && prefsOf(id).meetingReminder);
      if (recipients.length) {
        const r = await sendPushToUsers(recipients, {
          title: site.meetingTime ? `Hoy hay encuentro a las ${site.meetingTime}` : "Hoy hay encuentro",
          body: `${site.name} · Acordate de tomar asistencia.`,
          url: `/s/${site.id}/asistencia`,
          tag: `meeting-${site.id}-${today}`,
        });
        summary.meetingReminders++;
        summary.pushes += r.sent;
      }
    }

    const youths = await db
      .select()
      .from(schema.youths)
      .where(and(eq(schema.youths.siteId, site.id), eq(schema.youths.active, true)));

    /* Birthdays */
    for (const y of youths) {
      if (!y.birthDate) continue;
      const inDays = daysUntilBirthday(y.birthDate, today);
      if (inDays > BIRTHDAY_WINDOW_DAYS) continue;
      const age = nextAge(y.birthDate, today);
      const birthdayIso = addDaysISO(today, inDays);

      const inserted = await db
        .insert(schema.alerts)
        .values({
          siteId: site.id,
          youthId: y.id,
          type: "birthday",
          title: inDays === 0 ? `Hoy cumple ${age}` : `Cumple ${age} el ${formatShortDate(birthdayIso)}`,
          assigneeId: y.mentorId,
          dueOn: birthdayIso,
          dedupeKey: `birthday:${y.id}:${birthdayIso}`,
        })
        .onConflictDoNothing()
        .returning({ id: schema.alerts.id });
      summary.birthdayAlerts += inserted.length;

      const recipients = members
        .map((m) => m.userId)
        .filter((id) => notMuted(id) && prefsOf(id).birthdays && (inDays === 0 || inDays === prefsOf(id).birthdayLeadDays));
      if (recipients.length) {
        const r = await sendPushToUsers(recipients, {
          title: inDays === 0 ? `Hoy cumple ${y.firstName}` : `${y.firstName} cumple ${age} en ${inDays} ${inDays === 1 ? "día" : "días"}`,
          body: inDays === 0 ? `Cumple ${age}. Mandale un saludo.` : `El ${formatShortDate(birthdayIso)}. ¿Le preparan algo con el grupo?`,
          url: `/s/${site.id}/jovenes/${y.id}`,
          tag: `birthday-${y.id}`,
        });
        summary.pushes += r.sent;
      }
    }

    /* Absences: last N meetings of the site, all marked absent or not present. */
    const lastMeetings = await db
      .select({ id: schema.meetings.id })
      .from(schema.meetings)
      // Special events (evangelism, gatherings) do not count as absences.
      .where(and(eq(schema.meetings.siteId, site.id), eq(schema.meetings.kind, "meeting")))
      .orderBy(desc(schema.meetings.heldOn))
      .limit(ABSENCE_STREAK);
    if (lastMeetings.length < ABSENCE_STREAK) continue;

    const presentRows = await db
      .selectDistinct({ youthId: schema.attendance.youthId })
      .from(schema.attendance)
      .where(
        and(
          inArray(schema.attendance.meetingId, lastMeetings.map((m) => m.id)),
          eq(schema.attendance.status, "present"),
        ),
      );
    const presentIds = new Set(presentRows.map((r) => r.youthId));
    const streakKey = lastMeetings.map((m) => m.id.slice(0, 8)).join("-");
    const everyone = members.map((m) => m.userId);

    for (const y of youths) {
      if (presentIds.has(y.id)) continue;
      // Ignore youths added after the streak started.
      if (y.createdAt > new Date(now.getTime() - 1000 * 60 * 60 * 24 * 21)) continue;

      // Without a mentor it stays unassigned, where the whole team sees it.
      const assignee = y.mentorId ?? null;
      const inserted = await db
        .insert(schema.alerts)
        .values({
          siteId: site.id,
          youthId: y.id,
          type: "absence",
          title: `Faltó ${ABSENCE_STREAK} encuentros seguidos`,
          assigneeId: assignee,
          dueOn: today,
          dedupeKey: `absence:${y.id}:${streakKey}`,
        })
        .onConflictDoNothing()
        .returning({ id: schema.alerts.id });
      if (!inserted.length) continue;
      summary.absenceAlerts++;

      const recipients = (assignee ? [assignee] : everyone).filter((id) => notMuted(id) && prefsOf(id).absences);
      const r = await sendPushToUsers(recipients, {
        title: assignee ? "Te asignaron un seguimiento" : "Seguimiento sin asignar",
        body: `${y.firstName} ${y.lastName} faltó ${ABSENCE_STREAK} encuentros seguidos. ¿Ya hablaste con él o ella?`,
        url: `/s/${site.id}/alertas`,
        tag: `absence-${y.id}`,
      });
      summary.pushes += r.sent;
    }
  }
  // Photos uploaded before the app started shrinking them.
  try {
    summary.photosShrunk = await shrinkOriginalPhotos();
  } catch {}
  return summary;
}
