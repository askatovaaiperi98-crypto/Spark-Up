import { Router, type IRouter } from "express";
import { and, asc, count, desc, eq, gt, isNull, ne, sum } from "drizzle-orm";
import {
  GetDashboardSummaryResponse,
  GetMyProfileResponse,
  ListMyNotificationsResponse,
  ListMyRegistrationsResponse,
  ListMyVolunteerHoursResponse,
  SubmitVolunteerHoursBody,
  SubmitVolunteerHoursResponse,
  UpdateMyProfileBody,
  UpdateMyProfileResponse,
} from "@workspace/api-zod";
import {
  db,
  eventRegistrationsTable,
  notificationsTable,
  usersTable,
  volunteerHoursTable,
  eventsTable,
} from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import { getEventSnapshot } from "../lib/events";
import { getOrCreateUserProfile } from "../lib/users";

const router: IRouter = Router();

router.get("/me", requireAuth, async (_req, res): Promise<void> => {
  const profile = await getOrCreateUserProfile(
    res.locals.clerkUserId as string,
  );
  res.json(GetMyProfileResponse.parse(profile));
});

router.patch("/me", requireAuth, async (req, res): Promise<void> => {
  const parsed = UpdateMyProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const clerkUserId = res.locals.clerkUserId as string;
  await getOrCreateUserProfile(clerkUserId);
  const [updated] = await db
    .update(usersTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(usersTable.clerkUserId, clerkUserId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Volunteer profile not found." });
    return;
  }

  res.json(UpdateMyProfileResponse.parse(updated));
});

router.get("/dashboard/summary", requireAuth, async (_req, res): Promise<void> => {
  const profile = await getOrCreateUserProfile(
    res.locals.clerkUserId as string,
  );
  const hoursByStatus = await db
    .select({
      status: volunteerHoursTable.status,
      total: sum(volunteerHoursTable.hours),
    })
    .from(volunteerHoursTable)
    .where(eq(volunteerHoursTable.userId, profile.id))
    .groupBy(volunteerHoursTable.status);
  const upcomingRows = await db
    .select({
      eventId: eventRegistrationsTable.eventId,
    })
    .from(eventRegistrationsTable)
    .innerJoin(eventsTable, eq(eventsTable.id, eventRegistrationsTable.eventId))
    .where(
      and(
        eq(eventRegistrationsTable.userId, profile.id),
        eq(eventRegistrationsTable.status, "registered"),
        gt(eventsTable.startsAt, new Date()),
        eq(eventsTable.status, "upcoming"),
      ),
    )
    .orderBy(asc(eventsTable.startsAt));
  const [unread] = await db
    .select({ total: count() })
    .from(notificationsTable)
    .where(
      and(
        eq(notificationsTable.userId, profile.id),
        isNull(notificationsTable.readAt),
      ),
    );

  const approvedVolunteerHours = Number(
    hoursByStatus.find((entry) => entry.status === "approved")?.total ?? 0,
  );
  const pendingVolunteerHours = Number(
    hoursByStatus.find((entry) => entry.status === "pending")?.total ?? 0,
  );
  const nextEvent = upcomingRows[0]
    ? await getEventSnapshot(upcomingRows[0].eventId)
    : null;

  res.json(
    GetDashboardSummaryResponse.parse({
      approvedVolunteerHours,
      pendingVolunteerHours,
      upcomingRegistrations: upcomingRows.length,
      unreadNotifications: unread.total,
      nextEvent,
    }),
  );
});

router.get("/me/registrations", requireAuth, async (_req, res): Promise<void> => {
  const profile = await getOrCreateUserProfile(
    res.locals.clerkUserId as string,
  );
  const rows = await db
    .select()
    .from(eventRegistrationsTable)
    .where(
      and(
        eq(eventRegistrationsTable.userId, profile.id),
        ne(eventRegistrationsTable.status, "cancelled"),
      ),
    )
    .orderBy(desc(eventRegistrationsTable.registeredAt));

  const registrations = await Promise.all(
    rows.map(async (registration) => {
      const event = await getEventSnapshot(registration.eventId);
      return event
        ? {
            id: registration.id,
            event,
            status: registration.status,
            registeredAt: registration.registeredAt,
          }
        : null;
    }),
  );

  res.json(
    ListMyRegistrationsResponse.parse(
      registrations.filter((registration) => registration !== null),
    ),
  );
});

router.get("/me/volunteer-hours", requireAuth, async (_req, res): Promise<void> => {
  const profile = await getOrCreateUserProfile(
    res.locals.clerkUserId as string,
  );
  const rows = await db
    .select({
      id: volunteerHoursTable.id,
      volunteerDisplayName: usersTable.displayName,
      eventId: volunteerHoursTable.eventId,
      description: volunteerHoursTable.description,
      hours: volunteerHoursTable.hours,
      workedAt: volunteerHoursTable.workedAt,
      status: volunteerHoursTable.status,
      reviewerNote: volunteerHoursTable.reviewerNote,
    })
    .from(volunteerHoursTable)
    .innerJoin(usersTable, eq(usersTable.id, volunteerHoursTable.userId))
    .where(eq(volunteerHoursTable.userId, profile.id))
    .orderBy(desc(volunteerHoursTable.workedAt));

  res.json(ListMyVolunteerHoursResponse.parse(rows));
});

router.post("/me/volunteer-hours", requireAuth, async (req, res): Promise<void> => {
  const parsed = SubmitVolunteerHoursBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const profile = await getOrCreateUserProfile(
    res.locals.clerkUserId as string,
  );
  if (parsed.data.eventId !== null) {
    const [event] = await db
      .select({ id: eventsTable.id })
      .from(eventsTable)
      .where(eq(eventsTable.id, parsed.data.eventId))
      .limit(1);
    if (!event) {
      res.status(400).json({ error: "Event not found." });
      return;
    }
  }

  const [hourRecord] = await db
    .insert(volunteerHoursTable)
    .values({
      ...parsed.data,
      userId: profile.id,
      status: "pending",
    })
    .returning();

  res.status(201).json(
    SubmitVolunteerHoursResponse.parse({
      id: hourRecord.id,
      volunteerDisplayName: profile.displayName,
      eventId: hourRecord.eventId,
      description: hourRecord.description,
      hours: hourRecord.hours,
      workedAt: hourRecord.workedAt,
      status: hourRecord.status,
      reviewerNote: hourRecord.reviewerNote,
    }),
  );
});

router.get("/me/notifications", requireAuth, async (_req, res): Promise<void> => {
  const profile = await getOrCreateUserProfile(
    res.locals.clerkUserId as string,
  );
  const notifications = await db
    .select({
      id: notificationsTable.id,
      title: notificationsTable.title,
      message: notificationsTable.message,
      createdAt: notificationsTable.createdAt,
      readAt: notificationsTable.readAt,
    })
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, profile.id))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(100);

  res.json(ListMyNotificationsResponse.parse(notifications));
});

export default router;
