import { createInsertSchema } from "drizzle-zod";
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const sparkUpRoleEnum = pgEnum("sparkup_role", [
  "volunteer",
  "mentor",
  "coordinator",
  "moderator",
  "administrator",
  "student",
  "editor",
]);

export const eventStatusEnum = pgEnum("sparkup_event_status", [
  "upcoming",
  "cancelled",
]);

export const registrationStatusEnum = pgEnum("sparkup_registration_status", [
  "registered",
  "attended",
  "cancelled",
]);

export const volunteerHourStatusEnum = pgEnum("sparkup_volunteer_hour_status", [
  "pending",
  "approved",
  "rejected",
]);

export const usersTable = pgTable(
  "sparkup_users",
  {
    id: serial("id").primaryKey(),
    clerkUserId: text("clerk_user_id").notNull().unique(),
    displayName: text("display_name").notNull().default("Волонтёр"),
    city: text("city"),
    preferredLanguage: text("preferred_language").notNull().default("ru"),
    theme: text("theme").notNull().default("light"),
    role: sparkUpRoleEnum("role").notNull().default("volunteer"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("sparkup_users_role_idx").on(table.role)],
);

export const eventsTable = pgTable(
  "sparkup_events",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    category: text("category").notNull(),
    location: text("location"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    capacity: integer("capacity").notNull(),
    status: eventStatusEnum("status").notNull().default("upcoming"),
    imageUrl: text("image_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("sparkup_events_starts_at_idx").on(table.startsAt),
    index("sparkup_events_category_idx").on(table.category),
  ],
);

export const eventRegistrationsTable = pgTable(
  "sparkup_event_registrations",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id")
      .notNull()
      .references(() => eventsTable.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    status: registrationStatusEnum("status").notNull().default("registered"),
    registeredAt: timestamp("registered_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("sparkup_event_registrations_event_user_idx").on(
      table.eventId,
      table.userId,
    ),
    index("sparkup_event_registrations_user_status_idx").on(
      table.userId,
      table.status,
    ),
  ],
);

export const volunteerHoursTable = pgTable(
  "sparkup_volunteer_hours",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    eventId: integer("event_id").references(() => eventsTable.id, {
      onDelete: "set null",
    }),
    description: text("description").notNull(),
    hours: numeric("hours", { precision: 5, scale: 2, mode: "number" }).notNull(),
    workedAt: timestamp("worked_at", { withTimezone: true }).notNull(),
    status: volunteerHourStatusEnum("status").notNull().default("pending"),
    reviewerNote: text("reviewer_note"),
    reviewedByUserId: integer("reviewed_by_user_id").references(
      () => usersTable.id,
      { onDelete: "set null" },
    ),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("sparkup_volunteer_hours_user_status_idx").on(
      table.userId,
      table.status,
    ),
    index("sparkup_volunteer_hours_review_idx").on(
      table.status,
      table.workedAt,
    ),
  ],
);

export const partnersTable = pgTable(
  "sparkup_partners",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    websiteUrl: text("website_url"),
    logoUrl: text("logo_url"),
    category: text("category").notNull(),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("sparkup_partners_published_idx").on(table.isPublished)],
);

export const projectsTable = pgTable(
  "sparkup_projects",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    category: text("category").notNull(),
    status: text("status").notNull().default("active"),
    targetAmountKgs: integer("target_amount_kgs"),
    raisedAmountKgs: integer("raised_amount_kgs"),
    peopleHelped: integer("people_helped").notNull().default(0),
    animalsHelped: integer("animals_helped").notNull().default(0),
    imageUrl: text("image_url"),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("sparkup_projects_published_idx").on(table.isPublished),
    index("sparkup_projects_status_idx").on(table.status),
  ],
);

export const impactReportsTable = pgTable(
  "sparkup_impact_reports",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    period: text("period").notNull(),
    summary: text("summary").notNull(),
    reportUrl: text("report_url"),
    totalRaisedKgs: integer("total_raised_kgs"),
    totalSpentKgs: integer("total_spent_kgs"),
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (table) => [
    index("sparkup_impact_reports_published_idx").on(
      table.isPublished,
      table.publishedAt,
    ),
  ],
);

export const collaborationRequestStatusEnum = pgEnum(
  "sparkup_collaboration_request_status",
  ["new", "in_review", "approved", "rejected"],
);

export const collaborationRequestsTable = pgTable(
  "sparkup_collaboration_requests",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    organization: text("organization"),
    topic: text("topic").notNull(),
    message: text("message").notNull(),
    status: collaborationRequestStatusEnum("status")
      .notNull()
      .default("new"),
    reviewNote: text("review_note"),
    reviewedByUserId: integer("reviewed_by_user_id").references(
      () => usersTable.id,
      { onDelete: "set null" },
    ),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("sparkup_collaboration_requests_created_idx").on(table.createdAt),
    index("sparkup_collaboration_requests_status_idx").on(
      table.status,
      table.createdAt,
    ),
  ],
);

export const clubsTable = pgTable(
  "sparkup_clubs",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    nameRu: text("name_ru").notNull(),
    nameKy: text("name_ky").notNull(),
    summaryRu: text("summary_ru").notNull(),
    summaryKy: text("summary_ky").notNull(),
    descriptionRu: text("description_ru").notNull(),
    descriptionKy: text("description_ky").notNull(),
    categoryRu: text("category_ru").notNull(),
    categoryKy: text("category_ky").notNull(),
    coordinatorName: text("coordinator_name"),
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("sparkup_clubs_slug_idx").on(table.slug),
    index("sparkup_clubs_published_idx").on(
      table.isPublished,
      table.publishedAt,
    ),
  ],
);

export const clubSchedulesTable = pgTable(
  "sparkup_club_schedules",
  {
    id: serial("id").primaryKey(),
    clubId: integer("club_id")
      .notNull()
      .references(() => clubsTable.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    location: text("location"),
    notesRu: text("notes_ru"),
    notesKy: text("notes_ky"),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("sparkup_club_schedules_club_published_idx").on(
      table.clubId,
      table.isPublished,
    ),
  ],
);

export const opportunitiesTable = pgTable(
  "sparkup_opportunities",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    titleRu: text("title_ru").notNull(),
    titleKy: text("title_ky").notNull(),
    summaryRu: text("summary_ru").notNull(),
    summaryKy: text("summary_ky").notNull(),
    descriptionRu: text("description_ru").notNull(),
    descriptionKy: text("description_ky").notNull(),
    organizer: text("organizer").notNull(),
    countryRu: text("country_ru"),
    countryKy: text("country_ky"),
    formatRu: text("format_ru"),
    formatKy: text("format_ky"),
    ageMin: integer("age_min"),
    ageMax: integer("age_max"),
    deadline: date("deadline", { mode: "string" }),
    applicationUrl: text("application_url"),
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("sparkup_opportunities_slug_idx").on(table.slug),
    index("sparkup_opportunities_published_idx").on(
      table.isPublished,
      table.deadline,
    ),
  ],
);

export const newsArticlesTable = pgTable(
  "sparkup_news_articles",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    titleRu: text("title_ru").notNull(),
    titleKy: text("title_ky").notNull(),
    excerptRu: text("excerpt_ru").notNull(),
    excerptKy: text("excerpt_ky").notNull(),
    contentRu: text("content_ru").notNull(),
    contentKy: text("content_ky").notNull(),
    coverImageUrl: text("cover_image_url"),
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("sparkup_news_articles_slug_idx").on(table.slug),
    index("sparkup_news_articles_published_idx").on(
      table.isPublished,
      table.publishedAt,
    ),
  ],
);

export const notificationsTable = pgTable(
  "sparkup_notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    message: text("message").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    readAt: timestamp("read_at", { withTimezone: true }),
  },
  (table) => [
    index("sparkup_notifications_user_created_idx").on(
      table.userId,
      table.createdAt,
    ),
  ],
);

export const insertUserSchema = createInsertSchema(usersTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertEventSchema = createInsertSchema(eventsTable).omit({
  id: true,
  createdAt: true,
});
export const insertEventRegistrationSchema = createInsertSchema(
  eventRegistrationsTable,
).omit({ id: true, registeredAt: true, updatedAt: true });
export const insertVolunteerHourSchema = createInsertSchema(
  volunteerHoursTable,
).omit({ id: true, createdAt: true, reviewedAt: true });
export const insertPartnerSchema = createInsertSchema(partnersTable).omit({
  id: true,
  createdAt: true,
});
export const insertProjectSchema = createInsertSchema(projectsTable).omit({
  id: true,
  createdAt: true,
});
export const insertImpactReportSchema = createInsertSchema(
  impactReportsTable,
).omit({ id: true });
export const insertCollaborationRequestSchema = createInsertSchema(
  collaborationRequestsTable,
).omit({ id: true, createdAt: true });
export const insertClubSchema = createInsertSchema(clubsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertClubScheduleSchema = createInsertSchema(
  clubSchedulesTable,
).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOpportunitySchema = createInsertSchema(
  opportunitiesTable,
).omit({ id: true, createdAt: true, updatedAt: true });
export const insertNewsArticleSchema = createInsertSchema(
  newsArticlesTable,
).omit({ id: true, createdAt: true, updatedAt: true });
export const insertNotificationSchema = createInsertSchema(
  notificationsTable,
).omit({ id: true, createdAt: true });

export type UserProfile = typeof usersTable.$inferSelect;
export type NewUserProfile = z.infer<typeof insertUserSchema>;
export type EventRecord = typeof eventsTable.$inferSelect;
export type NewEventRecord = z.infer<typeof insertEventSchema>;
export type EventRegistrationRecord =
  typeof eventRegistrationsTable.$inferSelect;
export type NewEventRegistrationRecord = z.infer<
  typeof insertEventRegistrationSchema
>;
export type VolunteerHourRecord = typeof volunteerHoursTable.$inferSelect;
export type NewVolunteerHourRecord = z.infer<
  typeof insertVolunteerHourSchema
>;
export type PartnerRecord = typeof partnersTable.$inferSelect;
export type NewPartnerRecord = z.infer<typeof insertPartnerSchema>;
export type ProjectRecord = typeof projectsTable.$inferSelect;
export type NewProjectRecord = z.infer<typeof insertProjectSchema>;
export type ImpactReportRecord = typeof impactReportsTable.$inferSelect;
export type NewImpactReportRecord = z.infer<typeof insertImpactReportSchema>;
export type CollaborationRequestRecord =
  typeof collaborationRequestsTable.$inferSelect;
export type NewCollaborationRequestRecord = z.infer<
  typeof insertCollaborationRequestSchema
>;
export type ClubRecord = typeof clubsTable.$inferSelect;
export type NewClubRecord = z.infer<typeof insertClubSchema>;
export type ClubScheduleRecord = typeof clubSchedulesTable.$inferSelect;
export type NewClubScheduleRecord = z.infer<typeof insertClubScheduleSchema>;
export type OpportunityRecord = typeof opportunitiesTable.$inferSelect;
export type NewOpportunityRecord = z.infer<typeof insertOpportunitySchema>;
export type NewsArticleRecord = typeof newsArticlesTable.$inferSelect;
export type NewNewsArticleRecord = z.infer<typeof insertNewsArticleSchema>;
export type NotificationRecord = typeof notificationsTable.$inferSelect;
export type NewNotificationRecord = z.infer<typeof insertNotificationSchema>;
