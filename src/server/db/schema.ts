import { relations, sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

/**
 * Every table has RLS enabled and no policies: the Supabase REST API (anon /
 * authenticated keys) cannot read or write anything. All access goes through
 * the server (Drizzle connects as the database owner), where authorization is
 * enforced by `requireMembership` in `src/server/auth.ts`.
 */

export const memberRole = pgEnum("member_role", ["admin", "leader", "server"]);
export const attendanceStatus = pgEnum("attendance_status", ["present", "absent"]);
export const alertType = pgEnum("alert_type", ["follow_up", "absence", "birthday", "welcome"]);
export const alertStatus = pgEnum("alert_status", ["open", "done"]);

export const MEETING_KINDS = ["meeting", "evangelism", "gathering", "other"] as const;
export type MeetingKind = (typeof MEETING_KINDS)[number];

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const profiles = pgTable("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  createdAt: createdAt(),
}).enableRLS();

/** A "sede": each one only sees its own youths. */
export const sites = pgTable("sites", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /** Weekdays with a meeting: 0 = Sunday … 6 = Saturday. */
  meetingDays: integer("meeting_days")
    .array()
    .notNull()
    .default(sql`'{}'::integer[]`),
  /** Local time in Argentina, "HH:MM". */
  meetingTime: text("meeting_time"),
  createdAt: createdAt(),
}).enableRLS();

/** A user can serve in many sites, with a different role in each. */
export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull().default("server"),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("memberships_site_user_idx").on(t.siteId, t.userId)],
).enableRLS();

export const invitations = pgTable(
  "invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    fullName: text("full_name"),
    role: memberRole("role").notNull().default("server"),
    token: text("token").notNull(),
    invitedBy: uuid("invited_by").references(() => profiles.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    declinedAt: timestamp("declined_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("invitations_token_idx").on(t.token), index("invitations_email_idx").on(t.email)],
).enableRLS();

export const youths = pgTable(
  "youths",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    birthDate: date("birth_date"),
    phone: text("phone"),
    hasWhatsapp: boolean("has_whatsapp").notNull().default(true),
    address: text("address"),
    guardianContact: text("guardian_contact"),
    invitedByName: text("invited_by_name"),
    photoPath: text("photo_path"),
    mentorId: uuid("mentor_id").references(() => profiles.id, { onDelete: "set null" }),
    active: boolean("active").notNull().default(true),
    createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("youths_site_idx").on(t.siteId)],
).enableRLS();

/** One meeting ("encuentro") per site and day. */
export const meetings = pgTable(
  "meetings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    heldOn: date("held_on").notNull(),
    /**
     * "meeting" is the site's regular meeting. Anything else is a special event
     * (see MEETING_KINDS) and does not count towards absence alerts.
     */
    kind: text("kind").$type<MeetingKind>().notNull().default("meeting"),
    /** Name of a special event, e.g. "Evangelismo en la plaza". */
    name: text("name"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("meetings_site_day_idx").on(t.siteId, t.heldOn)],
).enableRLS();

export const attendance = pgTable(
  "attendance",
  {
    meetingId: uuid("meeting_id")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    youthId: uuid("youth_id")
      .notNull()
      .references(() => youths.id, { onDelete: "cascade" }),
    status: attendanceStatus("status").notNull(),
    markedBy: uuid("marked_by").references(() => profiles.id, { onDelete: "set null" }),
    markedAt: timestamp("marked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.meetingId, t.youthId] }), index("attendance_youth_idx").on(t.youthId)],
).enableRLS();

/** Team notes are visible to the site; private notes only to their author. */
export const notes = pgTable(
  "notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    youthId: uuid("youth_id")
      .notNull()
      .references(() => youths.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    isPrivate: boolean("is_private").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("notes_youth_idx").on(t.youthId)],
).enableRLS();

export const alerts = pgTable(
  "alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    youthId: uuid("youth_id").references(() => youths.id, { onDelete: "cascade" }),
    type: alertType("type").notNull(),
    title: text("title").notNull(),
    assigneeId: uuid("assignee_id").references(() => profiles.id, { onDelete: "set null" }),
    status: alertStatus("status").notNull().default("open"),
    dueOn: date("due_on"),
    /** Lets the daily job create each automatic alert only once. */
    dedupeKey: text("dedupe_key"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedBy: uuid("resolved_by").references(() => profiles.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("alerts_site_status_idx").on(t.siteId, t.status),
    uniqueIndex("alerts_dedupe_idx").on(t.dedupeKey).where(sql`${t.dedupeKey} is not null`),
  ],
).enableRLS();

/** One row per device (phone, computer) that accepted notifications. */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("push_endpoint_idx").on(t.endpoint)],
).enableRLS();

export const notificationPreferences = pgTable("notification_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  birthdays: boolean("birthdays").notNull().default(true),
  /** Days before a birthday to notify (0 = only on the day). */
  birthdayLeadDays: integer("birthday_lead_days").notNull().default(3),
  absences: boolean("absences").notNull().default(true),
  assignedAlerts: boolean("assigned_alerts").notNull().default(true),
  invitations: boolean("invitations").notNull().default(true),
  /** Morning reminder on meeting days. */
  meetingReminder: boolean("meeting_reminder").notNull().default(true),
  mutedSiteIds: uuid("muted_site_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
}).enableRLS();

export const youthsRelations = relations(youths, ({ one }) => ({
  site: one(sites, { fields: [youths.siteId], references: [sites.id] }),
  mentor: one(profiles, { fields: [youths.mentorId], references: [profiles.id] }),
}));

export type MemberRole = (typeof memberRole.enumValues)[number];
export type Youth = typeof youths.$inferSelect;
export type Alert = typeof alerts.$inferSelect;
