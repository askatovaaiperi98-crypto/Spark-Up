import { asc, desc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CreateAdminClubBody,
  CreateAdminClubResponse,
  CreateAdminClubScheduleBody,
  CreateAdminClubScheduleParams,
  CreateAdminClubScheduleResponse,
  CreateAdminNewsArticleBody,
  CreateAdminNewsArticleResponse,
  CreateAdminOpportunityBody,
  CreateAdminOpportunityResponse,
  ListAdminClubSchedulesResponse,
  ListAdminClubSchedulesParams,
  ListAdminClubsResponse,
  ListAdminNewsArticlesResponse,
  ListAdminOpportunitiesResponse,
  UpdateAdminClubBody,
  UpdateAdminClubParams,
  UpdateAdminClubResponse,
  UpdateAdminClubScheduleBody,
  UpdateAdminClubScheduleParams,
  UpdateAdminClubScheduleResponse,
  UpdateAdminNewsArticleBody,
  UpdateAdminNewsArticleParams,
  UpdateAdminNewsArticleResponse,
  UpdateAdminOpportunityBody,
  UpdateAdminOpportunityParams,
  UpdateAdminOpportunityResponse,
} from "@workspace/api-zod";
import {
  clubSchedulesTable,
  clubsTable,
  db,
  newsArticlesTable,
  opportunitiesTable,
} from "@workspace/db";
import { requireAuth, requireContentEditor } from "../middlewares/auth";
import { attachClubSchedules } from "../lib/content";

const router: IRouter = Router();

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

function hasEmptyBody(value: object): boolean {
  return Object.keys(value).length === 0;
}

function publishTimestamp(
  publish: boolean,
  wasPublished: boolean,
  currentTimestamp: Date | null,
): Date | null {
  if (!publish) {
    return null;
  }
  return wasPublished ? (currentTimestamp ?? new Date()) : new Date();
}

function validTimeRange(startTime: string, endTime: string): boolean {
  return startTime < endTime;
}

function validAgeRange(
  ageMin: number | null | undefined,
  ageMax: number | null | undefined,
): boolean {
  return ageMin == null || ageMax == null || ageMin <= ageMax;
}

router.get(
  "/admin/clubs",
  requireAuth,
  requireContentEditor,
  async (_req, res): Promise<void> => {
    const clubs = await db
      .select()
      .from(clubsTable)
      .orderBy(desc(clubsTable.createdAt));
    const clubsWithSchedules = await attachClubSchedules(clubs, false);
    res.json(ListAdminClubsResponse.parse(clubsWithSchedules));
  },
);

router.post(
  "/admin/clubs",
  requireAuth,
  requireContentEditor,
  async (req, res): Promise<void> => {
    const parsed = CreateAdminClubBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const isPublished = parsed.data.isPublished ?? false;
    try {
      const [club] = await db
        .insert(clubsTable)
        .values({
          ...parsed.data,
          isPublished,
          publishedAt: isPublished ? new Date() : null,
        })
        .returning();
      res.status(201).json(
        CreateAdminClubResponse.parse({ ...club, schedules: [] }),
      );
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }
      res.status(409).json({ error: "A club with this slug already exists." });
    }
  },
);

router.patch(
  "/admin/clubs/:clubId",
  requireAuth,
  requireContentEditor,
  async (req, res): Promise<void> => {
    const params = UpdateAdminClubParams.safeParse(req.params);
    const parsed = UpdateAdminClubBody.safeParse(req.body);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    if (hasEmptyBody(parsed.data)) {
      res.status(400).json({ error: "At least one field must be updated." });
      return;
    }

    const [current] = await db
      .select()
      .from(clubsTable)
      .where(eq(clubsTable.id, params.data.clubId))
      .limit(1);
    if (!current) {
      res.status(404).json({ error: "Club not found." });
      return;
    }

    const isPublished = parsed.data.isPublished ?? current.isPublished;
    try {
      const [club] = await db
        .update(clubsTable)
        .set({
          ...parsed.data,
          isPublished,
          publishedAt: publishTimestamp(
            isPublished,
            current.isPublished,
            current.publishedAt,
          ),
        })
        .where(eq(clubsTable.id, current.id))
        .returning();
      const [clubWithSchedules] = await attachClubSchedules([club], false);
      res.json(UpdateAdminClubResponse.parse(clubWithSchedules));
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }
      res.status(409).json({ error: "A club with this slug already exists." });
    }
  },
);

router.get(
  "/admin/clubs/:clubId/schedules",
  requireAuth,
  requireContentEditor,
  async (req, res): Promise<void> => {
    const params = ListAdminClubSchedulesParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const [club] = await db
      .select({ id: clubsTable.id })
      .from(clubsTable)
      .where(eq(clubsTable.id, params.data.clubId))
      .limit(1);
    if (!club) {
      res.status(404).json({ error: "Club not found." });
      return;
    }

    const schedules = await db
      .select()
      .from(clubSchedulesTable)
      .where(eq(clubSchedulesTable.clubId, club.id))
      .orderBy(asc(clubSchedulesTable.dayOfWeek), asc(clubSchedulesTable.startTime));
    res.json(ListAdminClubSchedulesResponse.parse(schedules));
  },
);

router.post(
  "/admin/clubs/:clubId/schedules",
  requireAuth,
  requireContentEditor,
  async (req, res): Promise<void> => {
    const params = CreateAdminClubScheduleParams.safeParse(req.params);
    const parsed = CreateAdminClubScheduleBody.safeParse(req.body);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    if (!validTimeRange(parsed.data.startTime, parsed.data.endTime)) {
      res.status(400).json({ error: "End time must be later than start time." });
      return;
    }

    const [club] = await db
      .select({ id: clubsTable.id })
      .from(clubsTable)
      .where(eq(clubsTable.id, params.data.clubId))
      .limit(1);
    if (!club) {
      res.status(404).json({ error: "Club not found." });
      return;
    }

    const [schedule] = await db
      .insert(clubSchedulesTable)
      .values({
        ...parsed.data,
        clubId: club.id,
        isPublished: parsed.data.isPublished ?? false,
      })
      .returning();
    res.status(201).json(CreateAdminClubScheduleResponse.parse(schedule));
  },
);

router.patch(
  "/admin/club-schedules/:scheduleId",
  requireAuth,
  requireContentEditor,
  async (req, res): Promise<void> => {
    const params = UpdateAdminClubScheduleParams.safeParse(req.params);
    const parsed = UpdateAdminClubScheduleBody.safeParse(req.body);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    if (hasEmptyBody(parsed.data)) {
      res.status(400).json({ error: "At least one field must be updated." });
      return;
    }

    const [current] = await db
      .select()
      .from(clubSchedulesTable)
      .where(eq(clubSchedulesTable.id, params.data.scheduleId))
      .limit(1);
    if (!current) {
      res.status(404).json({ error: "Schedule not found." });
      return;
    }

    const startTime = parsed.data.startTime ?? current.startTime;
    const endTime = parsed.data.endTime ?? current.endTime;
    if (!validTimeRange(startTime, endTime)) {
      res.status(400).json({ error: "End time must be later than start time." });
      return;
    }

    const [schedule] = await db
      .update(clubSchedulesTable)
      .set(parsed.data)
      .where(eq(clubSchedulesTable.id, current.id))
      .returning();
    res.json(UpdateAdminClubScheduleResponse.parse(schedule));
  },
);

router.get(
  "/admin/opportunities",
  requireAuth,
  requireContentEditor,
  async (_req, res): Promise<void> => {
    const opportunities = await db
      .select()
      .from(opportunitiesTable)
      .orderBy(desc(opportunitiesTable.createdAt));
    res.json(ListAdminOpportunitiesResponse.parse(opportunities));
  },
);

router.post(
  "/admin/opportunities",
  requireAuth,
  requireContentEditor,
  async (req, res): Promise<void> => {
    const parsed = CreateAdminOpportunityBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    if (!validAgeRange(parsed.data.ageMin, parsed.data.ageMax)) {
      res.status(400).json({ error: "Minimum age cannot exceed maximum age." });
      return;
    }

    const isPublished = parsed.data.isPublished ?? false;
    try {
      const [opportunity] = await db
        .insert(opportunitiesTable)
        .values({
          ...parsed.data,
          isPublished,
          publishedAt: isPublished ? new Date() : null,
        })
        .returning();
      res.status(201).json(
        CreateAdminOpportunityResponse.parse(opportunity),
      );
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }
      res.status(409).json({
        error: "An opportunity with this slug already exists.",
      });
    }
  },
);

router.patch(
  "/admin/opportunities/:opportunityId",
  requireAuth,
  requireContentEditor,
  async (req, res): Promise<void> => {
    const params = UpdateAdminOpportunityParams.safeParse(req.params);
    const parsed = UpdateAdminOpportunityBody.safeParse(req.body);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    if (hasEmptyBody(parsed.data)) {
      res.status(400).json({ error: "At least one field must be updated." });
      return;
    }

    const [current] = await db
      .select()
      .from(opportunitiesTable)
      .where(eq(opportunitiesTable.id, params.data.opportunityId))
      .limit(1);
    if (!current) {
      res.status(404).json({ error: "Opportunity not found." });
      return;
    }

    const ageMin =
      parsed.data.ageMin === undefined ? current.ageMin : parsed.data.ageMin;
    const ageMax =
      parsed.data.ageMax === undefined ? current.ageMax : parsed.data.ageMax;
    if (!validAgeRange(ageMin, ageMax)) {
      res.status(400).json({ error: "Minimum age cannot exceed maximum age." });
      return;
    }

    const isPublished = parsed.data.isPublished ?? current.isPublished;
    try {
      const [opportunity] = await db
        .update(opportunitiesTable)
        .set({
          ...parsed.data,
          isPublished,
          publishedAt: publishTimestamp(
            isPublished,
            current.isPublished,
            current.publishedAt,
          ),
        })
        .where(eq(opportunitiesTable.id, current.id))
        .returning();
      res.json(UpdateAdminOpportunityResponse.parse(opportunity));
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }
      res.status(409).json({
        error: "An opportunity with this slug already exists.",
      });
    }
  },
);

router.get(
  "/admin/news",
  requireAuth,
  requireContentEditor,
  async (_req, res): Promise<void> => {
    const articles = await db
      .select()
      .from(newsArticlesTable)
      .orderBy(desc(newsArticlesTable.createdAt));
    res.json(ListAdminNewsArticlesResponse.parse(articles));
  },
);

router.post(
  "/admin/news",
  requireAuth,
  requireContentEditor,
  async (req, res): Promise<void> => {
    const parsed = CreateAdminNewsArticleBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const isPublished = parsed.data.isPublished ?? false;
    try {
      const [article] = await db
        .insert(newsArticlesTable)
        .values({
          ...parsed.data,
          isPublished,
          publishedAt: isPublished ? new Date() : null,
        })
        .returning();
      res.status(201).json(
        CreateAdminNewsArticleResponse.parse(article),
      );
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }
      res.status(409).json({ error: "An article with this slug already exists." });
    }
  },
);

router.patch(
  "/admin/news/:articleId",
  requireAuth,
  requireContentEditor,
  async (req, res): Promise<void> => {
    const params = UpdateAdminNewsArticleParams.safeParse(req.params);
    const parsed = UpdateAdminNewsArticleBody.safeParse(req.body);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    if (hasEmptyBody(parsed.data)) {
      res.status(400).json({ error: "At least one field must be updated." });
      return;
    }

    const [current] = await db
      .select()
      .from(newsArticlesTable)
      .where(eq(newsArticlesTable.id, params.data.articleId))
      .limit(1);
    if (!current) {
      res.status(404).json({ error: "Article not found." });
      return;
    }

    const isPublished = parsed.data.isPublished ?? current.isPublished;
    try {
      const [article] = await db
        .update(newsArticlesTable)
        .set({
          ...parsed.data,
          isPublished,
          publishedAt: publishTimestamp(
            isPublished,
            current.isPublished,
            current.publishedAt,
          ),
        })
        .where(eq(newsArticlesTable.id, current.id))
        .returning();
      res.json(UpdateAdminNewsArticleResponse.parse(article));
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }
      res.status(409).json({ error: "An article with this slug already exists." });
    }
  },
);

export default router;
