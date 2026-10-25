import { Router, type IRouter } from "express";
import { rateLimit } from "express-rate-limit";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  isNotNull,
  ne,
  or,
  sum,
  type SQL,
} from "drizzle-orm";
import {
  CreateCollaborationRequestBody,
  CreateCollaborationRequestResponse,
  GetEventParams,
  GetEventResponse,
  GetPublicOverviewResponse,
  ListEventsQueryParams,
  ListEventsResponse,
  ListImpactReportsResponse,
  ListPartnersResponse,
  ListProjectsResponse,
} from "@workspace/api-zod";
import {
  collaborationRequestsTable,
  db,
  eventRegistrationsTable,
  eventsTable,
  impactReportsTable,
  partnersTable,
  projectsTable,
  usersTable,
  volunteerHoursTable,
} from "@workspace/db";
import { mapEventRow } from "../lib/events";

const router: IRouter = Router();

const collaborationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
});

router.get("/public/overview", async (_req, res): Promise<void> => {
  const [volunteerCount] = await db
    .select({ total: count() })
    .from(usersTable);
  const [hoursTotal] = await db
    .select({ total: sum(volunteerHoursTable.hours) })
    .from(volunteerHoursTable)
    .where(eq(volunteerHoursTable.status, "approved"));
  const [completedProjectCount] = await db
    .select({ total: count() })
    .from(projectsTable)
    .where(and(eq(projectsTable.isPublished, true), eq(projectsTable.status, "completed")));
  const [peopleTotal] = await db
    .select({ total: sum(projectsTable.peopleHelped) })
    .from(projectsTable)
    .where(eq(projectsTable.isPublished, true));
  const [animalsTotal] = await db
    .select({ total: sum(projectsTable.animalsHelped) })
    .from(projectsTable)
    .where(eq(projectsTable.isPublished, true));

  res.json(
    GetPublicOverviewResponse.parse({
      volunteers: volunteerCount.total,
      volunteerHours: Math.round(Number(hoursTotal.total ?? 0)),
      completedProjects: completedProjectCount.total,
      peopleHelped: Number(peopleTotal.total ?? 0),
      animalsHelped: Number(animalsTotal.total ?? 0),
    }),
  );
});

router.get("/events", async (req, res): Promise<void> => {
  const parsed = ListEventsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const conditions: SQL[] = [];
  if (parsed.data.q?.trim()) {
    const term = `%${parsed.data.q.trim()}%`;
    const searchCondition = or(
      ilike(eventsTable.title, term),
      ilike(eventsTable.description, term),
    );
    if (searchCondition) conditions.push(searchCondition);
  }
  if (parsed.data.category) {
    conditions.push(eq(eventsTable.category, parsed.data.category));
  }

  const rows = await db
    .select({
      id: eventsTable.id,
      title: eventsTable.title,
      description: eventsTable.description,
      category: eventsTable.category,
      location: eventsTable.location,
      startsAt: eventsTable.startsAt,
      endsAt: eventsTable.endsAt,
      capacity: eventsTable.capacity,
      imageUrl: eventsTable.imageUrl,
      databaseStatus: eventsTable.status,
      registrationCount: count(eventRegistrationsTable.id),
    })
    .from(eventsTable)
    .leftJoin(
      eventRegistrationsTable,
      and(
        eq(eventRegistrationsTable.eventId, eventsTable.id),
        ne(eventRegistrationsTable.status, "cancelled"),
      ),
    )
    .where(conditions.length ? and(...conditions) : undefined)
    .groupBy(eventsTable.id)
    .orderBy(asc(eventsTable.startsAt))
    .limit(parsed.data.limit ?? 100);

  res.json(ListEventsResponse.parse(rows.map(mapEventRow)));
});

router.get("/events/:eventId", async (req, res): Promise<void> => {
  const params = GetEventParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { getEventSnapshot } = await import("../lib/events");
  const event = await getEventSnapshot(params.data.eventId);
  if (!event) {
    res.status(404).json({ error: "Event not found." });
    return;
  }

  res.json(GetEventResponse.parse(event));
});

router.get("/partners", async (_req, res): Promise<void> => {
  const partners = await db
    .select()
    .from(partnersTable)
    .where(eq(partnersTable.isPublished, true))
    .orderBy(asc(partnersTable.name));
  res.json(ListPartnersResponse.parse(partners));
});

router.get("/projects", async (_req, res): Promise<void> => {
  const projects = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.isPublished, true))
    .orderBy(desc(projectsTable.createdAt));
  res.json(ListProjectsResponse.parse(projects));
});

router.get("/reports", async (_req, res): Promise<void> => {
  const reports = await db
    .select()
    .from(impactReportsTable)
    .where(
      and(
        eq(impactReportsTable.isPublished, true),
        isNotNull(impactReportsTable.publishedAt),
      ),
    )
    .orderBy(desc(impactReportsTable.publishedAt));
  res.json(ListImpactReportsResponse.parse(reports));
});

router.post(
  "/collaboration-requests",
  collaborationLimiter,
  async (req, res): Promise<void> => {
    const parsed = CreateCollaborationRequestBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const [request] = await db
      .insert(collaborationRequestsTable)
      .values(parsed.data)
      .returning({ id: collaborationRequestsTable.id });

    res.status(201).json(
      CreateCollaborationRequestResponse.parse({
        id: request.id,
        message: "Спасибо! Ваша заявка сохранена.",
      }),
    );
  },
);

export default router;
