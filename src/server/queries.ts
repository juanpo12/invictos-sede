import "server-only";
import { and, asc, count, desc, eq, gt, gte, inArray, isNull, lte, ne, or, sql } from "drizzle-orm";
import { addDaysISO, daysUntilBirthday, todayISO } from "@/lib/dates";
import { db, schema } from "./db";

const { youths, meetings, attendance, alerts, notes, memberships, sites, invitations, profiles } = schema;

/* ---------- Sites ---------- */

export async function listMySites(userId: string) {
  const rows = await db
    .select({ id: sites.id, name: sites.name, role: memberships.role, lastSeenAt: memberships.lastSeenAt })
    .from(memberships)
    .innerJoin(sites, eq(sites.id, memberships.siteId))
    .where(eq(memberships.userId, userId))
    .orderBy(sql`${memberships.lastSeenAt} desc nulls last`, asc(sites.name));
  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.id);
  const [youthCounts, alertCounts] = await Promise.all([
    db
      .select({ siteId: youths.siteId, n: count() })
      .from(youths)
      .where(and(inArray(youths.siteId, ids), eq(youths.active, true)))
      .groupBy(youths.siteId),
    db
      .select({ siteId: alerts.siteId, n: count() })
      .from(alerts)
      .where(and(inArray(alerts.siteId, ids), eq(alerts.status, "open")))
      .groupBy(alerts.siteId),
  ]);
  const yc = Object.fromEntries(youthCounts.map((r) => [r.siteId, r.n]));
  const ac = Object.fromEntries(alertCounts.map((r) => [r.siteId, r.n]));
  return rows.map((r) => ({ ...r, youthCount: yc[r.id] ?? 0, openAlerts: ac[r.id] ?? 0 }));
}

export async function pendingInvitationsFor(email: string) {
  return db
    .select({
      id: invitations.id,
      token: invitations.token,
      role: invitations.role,
      siteName: sites.name,
      invitedByName: profiles.fullName,
    })
    .from(invitations)
    .innerJoin(sites, eq(sites.id, invitations.siteId))
    .leftJoin(profiles, eq(profiles.id, invitations.invitedBy))
    .where(
      and(
        eq(invitations.email, email.toLowerCase()),
        isNull(invitations.acceptedAt),
        isNull(invitations.declinedAt),
        gt(invitations.expiresAt, new Date()),
      ),
    );
}

/* ---------- Youths ---------- */

/** Last meeting each youth attended, per site. */
function lastPresentSubquery(siteId: string) {
  return db
    .select({ youthId: attendance.youthId, lastPresent: sql<string>`max(${meetings.heldOn})`.as("last_present") })
    .from(attendance)
    .innerJoin(meetings, eq(meetings.id, attendance.meetingId))
    .where(and(eq(meetings.siteId, siteId), eq(attendance.status, "present")))
    .groupBy(attendance.youthId)
    .as("lp");
}

/** Every active youth of the site, with last attendance and open-alert flag. */
export async function listYouths(siteId: string) {
  const lp = lastPresentSubquery(siteId);
  const openAlert = db
    .selectDistinct({ youthId: alerts.youthId })
    .from(alerts)
    .where(and(eq(alerts.siteId, siteId), eq(alerts.status, "open")))
    .as("oa");

  const rows = await db
    .select({
      id: youths.id,
      firstName: youths.firstName,
      lastName: youths.lastName,
      photoPath: youths.photoPath,
      birthDate: youths.birthDate,
      mentorId: youths.mentorId,
      createdAt: youths.createdAt,
      lastPresent: lp.lastPresent,
      hasAlert: sql<boolean>`${openAlert.youthId} is not null`,
    })
    .from(youths)
    .leftJoin(lp, eq(lp.youthId, youths.id))
    .leftJoin(openAlert, eq(openAlert.youthId, youths.id))
    .where(and(eq(youths.siteId, siteId), eq(youths.active, true)))
    .orderBy(asc(youths.firstName), asc(youths.lastName));

  const cutoff = addDaysISO(todayISO(), -14);
  return rows.map((r) => ({ ...r, recentlyAbsent: !r.lastPresent || r.lastPresent < cutoff }));
}

export async function getYouth(siteId: string, youthId: string) {
  const [row] = await db
    .select({ youth: youths, mentorName: profiles.fullName })
    .from(youths)
    .leftJoin(profiles, eq(profiles.id, youths.mentorId))
    .where(and(eq(youths.id, youthId), eq(youths.siteId, siteId)));
  return row ?? null;
}

/** Status of the youth in the site's last `limit` regular meetings, oldest first. */
export async function getAttendanceHistory(siteId: string, youthId: string, limit = 12) {
  const recent = await db
    .select({ id: meetings.id, heldOn: meetings.heldOn, status: attendance.status })
    .from(meetings)
    .leftJoin(attendance, and(eq(attendance.meetingId, meetings.id), eq(attendance.youthId, youthId)))
    .where(and(eq(meetings.siteId, siteId), eq(meetings.kind, "meeting")))
    .orderBy(desc(meetings.heldOn))
    .limit(limit);
  return recent.reverse();
}

/** Special events the youth took part in, most recent first. */
export async function getEventsAttended(siteId: string, youthId: string, limit = 8) {
  return db
    .select({ id: meetings.id, heldOn: meetings.heldOn, kind: meetings.kind, name: meetings.name })
    .from(meetings)
    .innerJoin(attendance, and(eq(attendance.meetingId, meetings.id), eq(attendance.youthId, youthId), eq(attendance.status, "present")))
    .where(and(eq(meetings.siteId, siteId), ne(meetings.kind, "meeting")))
    .orderBy(desc(meetings.heldOn))
    .limit(limit);
}

export async function listInactiveYouths(siteId: string) {
  return db
    .select({ id: youths.id, firstName: youths.firstName, lastName: youths.lastName })
    .from(youths)
    .where(and(eq(youths.siteId, siteId), eq(youths.active, false)))
    .orderBy(asc(youths.firstName), asc(youths.lastName));
}

/* ---------- Attendance ---------- */

export async function getAttendanceSheet(siteId: string, heldOn: string) {
  // All three at once instead of one after another.
  const [[meeting], list, marks] = await Promise.all([
    db
      .select({ id: meetings.id, kind: meetings.kind, name: meetings.name })
      .from(meetings)
      .where(and(eq(meetings.siteId, siteId), eq(meetings.heldOn, heldOn))),
    listYouths(siteId),
    db
      .select({ youthId: attendance.youthId, status: attendance.status })
      .from(attendance)
      .innerJoin(meetings, eq(meetings.id, attendance.meetingId))
      .where(and(eq(meetings.siteId, siteId), eq(meetings.heldOn, heldOn))),
  ]);
  const byYouth = Object.fromEntries(marks.map((m) => [m.youthId, m.status]));

  return {
    meetingId: meeting?.id ?? null,
    kind: meeting?.kind ?? "meeting",
    name: meeting?.name ?? null,
    youths: list.map((y) => ({ ...y, status: (byYouth[y.id] ?? null) as "present" | "absent" | null })),
  };
}

/** Meetings and events of the site in a date range, with how many were marked. */
export async function listMeetingsBetween(siteId: string, from: string, to: string) {
  return db
    .select({
      heldOn: meetings.heldOn,
      kind: meetings.kind,
      name: meetings.name,
      present: sql<number>`count(*) filter (where ${attendance.status} = 'present')`.mapWith(Number),
      absent: sql<number>`count(*) filter (where ${attendance.status} = 'absent')`.mapWith(Number),
    })
    .from(meetings)
    .leftJoin(attendance, eq(attendance.meetingId, meetings.id))
    .where(and(eq(meetings.siteId, siteId), gte(meetings.heldOn, from), lte(meetings.heldOn, to)))
    .groupBy(meetings.id)
    .orderBy(desc(meetings.heldOn));
}

/* ---------- Dashboard ---------- */

export async function getDashboard(siteId: string, userId: string) {
  const today = todayISO();
  const [[meeting], counts, [{ n: openAlerts }], [{ n: youthCount }], todo, upcomingEvents, birthdayRows] = await Promise.all([
    db
      .select({ id: meetings.id })
      .from(meetings)
      .where(and(eq(meetings.siteId, siteId), eq(meetings.heldOn, today))),
    db
      .select({ status: attendance.status, n: count() })
      .from(attendance)
      .innerJoin(meetings, eq(meetings.id, attendance.meetingId))
      .where(and(eq(meetings.siteId, siteId), eq(meetings.heldOn, today)))
      .groupBy(attendance.status),
    db.select({ n: count() }).from(alerts).where(and(eq(alerts.siteId, siteId), eq(alerts.status, "open"))),
    db.select({ n: count() }).from(youths).where(and(eq(youths.siteId, siteId), eq(youths.active, true))),
    listAlerts(siteId, userId, "mine", 3),
    db
      .select({ heldOn: meetings.heldOn, kind: meetings.kind, name: meetings.name })
      .from(meetings)
      .where(and(eq(meetings.siteId, siteId), ne(meetings.kind, "meeting"), gte(meetings.heldOn, today)))
      .orderBy(asc(meetings.heldOn))
      .limit(3),
    db
      .select({ id: youths.id, firstName: youths.firstName, lastName: youths.lastName, birthDate: youths.birthDate, photoPath: youths.photoPath })
      .from(youths)
      .where(and(eq(youths.siteId, siteId), eq(youths.active, true), sql`${youths.birthDate} is not null`)),
  ]);

  const present = counts.find((c) => c.status === "present")?.n ?? 0;
  const absent = counts.find((c) => c.status === "absent")?.n ?? 0;
  const birthdays = birthdayRows
    .map((y) => ({ ...y, inDays: daysUntilBirthday(y.birthDate!, today) }))
    .filter((y) => y.inDays <= 7)
    .sort((a, b) => a.inDays - b.inDays);

  return { today, present, absent, openAlerts, youthCount, todo, birthdays, upcomingEvents, attendanceTaken: !!meeting };
}

/* ---------- Alerts ---------- */

export async function listAlerts(siteId: string, userId: string, scope: "mine" | "all", limit?: number) {
  const query = db
    .select({
      id: alerts.id,
      type: alerts.type,
      title: alerts.title,
      status: alerts.status,
      dueOn: alerts.dueOn,
      createdAt: alerts.createdAt,
      youthId: alerts.youthId,
      youthFirstName: youths.firstName,
      youthLastName: youths.lastName,
      youthPhoto: youths.photoPath,
      assigneeId: alerts.assigneeId,
      assigneeName: profiles.fullName,
    })
    .from(alerts)
    .leftJoin(youths, eq(youths.id, alerts.youthId))
    .leftJoin(profiles, eq(profiles.id, alerts.assigneeId))
    .where(
      and(
        eq(alerts.siteId, siteId),
        eq(alerts.status, "open"),
        scope === "mine" ? or(eq(alerts.assigneeId, userId), isNull(alerts.assigneeId)) : undefined,
      ),
    )
    .orderBy(asc(alerts.dueOn), desc(alerts.createdAt));
  return limit ? query.limit(limit) : query;
}

/* ---------- Notes ---------- */

export async function listNotes(siteId: string, youthId: string, userId: string, kind: "team" | "mine") {
  return db
    .select({
      id: notes.id,
      body: notes.body,
      isPrivate: notes.isPrivate,
      createdAt: notes.createdAt,
      authorId: notes.authorId,
      authorName: profiles.fullName,
    })
    .from(notes)
    .innerJoin(profiles, eq(profiles.id, notes.authorId))
    .where(
      and(
        eq(notes.siteId, siteId),
        eq(notes.youthId, youthId),
        // Private notes are only ever returned to their author.
        kind === "mine" ? and(eq(notes.isPrivate, true), eq(notes.authorId, userId)) : eq(notes.isPrivate, false),
      ),
    )
    .orderBy(desc(notes.createdAt));
}

export async function countNotes(siteId: string, youthId: string, userId: string) {
  const [row] = await db
    .select({
      team: sql<number>`count(*) filter (where not ${notes.isPrivate})`.mapWith(Number),
      mine: sql<number>`count(*) filter (where ${notes.isPrivate} and ${notes.authorId} = ${userId})`.mapWith(Number),
    })
    .from(notes)
    .where(and(eq(notes.siteId, siteId), eq(notes.youthId, youthId)));
  return row ?? { team: 0, mine: 0 };
}

/* ---------- Servers ---------- */

export async function listMembers(siteId: string) {
  const rows = await db
    .select({
      membershipId: memberships.id,
      userId: profiles.id,
      fullName: profiles.fullName,
      email: profiles.email,
      role: memberships.role,
      lastSeenAt: memberships.lastSeenAt,
    })
    .from(memberships)
    .innerJoin(profiles, eq(profiles.id, memberships.userId))
    .where(eq(memberships.siteId, siteId))
    .orderBy(asc(profiles.fullName));

  // Other sites each member also serves in.
  const ids = rows.map((r) => r.userId);
  const others = ids.length
    ? await db
        .select({ userId: memberships.userId, siteName: sites.name, siteId: sites.id })
        .from(memberships)
        .innerJoin(sites, eq(sites.id, memberships.siteId))
        .where(inArray(memberships.userId, ids))
    : [];
  const now = Date.now();
  return rows.map((r) => ({
    ...r,
    daysSinceSeen: r.lastSeenAt ? Math.floor((now - r.lastSeenAt.getTime()) / 86_400_000) : null,
    otherSites: others.filter((o) => o.userId === r.userId && o.siteId !== siteId).map((o) => o.siteName),
  }));
}

/** Just id and name, for "assign to" pickers. */
export async function listMemberNames(siteId: string) {
  return db
    .select({ id: profiles.id, name: profiles.fullName })
    .from(memberships)
    .innerJoin(profiles, eq(profiles.id, memberships.userId))
    .where(eq(memberships.siteId, siteId))
    .orderBy(asc(profiles.fullName));
}

export async function listOpenInvitations(siteId: string) {
  return db
    .select()
    .from(invitations)
    .where(and(eq(invitations.siteId, siteId), isNull(invitations.acceptedAt), isNull(invitations.declinedAt)))
    .orderBy(desc(invitations.createdAt));
}

/* ---------- Notification preferences ---------- */

export async function getNotificationPreferences(userId: string) {
  const [row] = await db
    .select()
    .from(schema.notificationPreferences)
    .where(eq(schema.notificationPreferences.userId, userId));
  return (
    row ?? { userId, birthdays: true, birthdayLeadDays: 3, absences: true, assignedAlerts: true, invitations: true, meetingReminder: true, mutedSiteIds: [] as string[] }
  );
}

/* ---------- Site settings ---------- */

export async function getSiteSchedule(siteId: string) {
  const [row] = await db
    .select({ meetingDays: sites.meetingDays, meetingTime: sites.meetingTime })
    .from(sites)
    .where(eq(sites.id, siteId));
  return row ?? { meetingDays: [] as number[], meetingTime: null };
}
