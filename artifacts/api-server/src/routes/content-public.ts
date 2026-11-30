import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  GetClubParams,
  GetClubResponse,
  GetNewsArticleParams,
  GetNewsArticleResponse,
  GetOpportunityParams,
  GetOpportunityResponse,
  ListClubsResponse,
  ListNewsArticlesResponse,
  ListOpportunitiesResponse,
} from "@workspace/api-zod";
import {
  clubsTable,
  db,
  newsArticlesTable,
  opportunitiesTable,
} from "@workspace/db";
import { attachClubSchedules } from "../lib/content";

const router: IRouter = Router();

router.get("/clubs", async (_req, res): Promise<void> => {
  const clubs = await db
    .select()
    .from(clubsTable)
    .where(
      and(
        eq(clubsTable.isPublished, true),
        isNotNull(clubsTable.publishedAt),
      ),
    )
    .orderBy(asc(clubsTable.nameRu));
  const clubsWithSchedules = await attachClubSchedules(clubs, true);
  res.json(ListClubsResponse.parse(clubsWithSchedules));
});

router.get("/clubs/:slug", async (req, res): Promise<void> => {
  const params = GetClubParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [club] = await db
    .select()
    .from(clubsTable)
    .where(
      and(
        eq(clubsTable.slug, params.data.slug),
        eq(clubsTable.isPublished, true),
        isNotNull(clubsTable.publishedAt),
      ),
    )
    .limit(1);
  if (!club) {
    res.status(404).json({ error: "Club not found." });
    return;
  }

  const [clubWithSchedules] = await attachClubSchedules([club], true);
  res.json(GetClubResponse.parse(clubWithSchedules));
});

router.get("/opportunities", async (_req, res): Promise<void> => {
  const opportunities = await db
    .select()
    .from(opportunitiesTable)
    .where(
      and(
        eq(opportunitiesTable.isPublished, true),
        isNotNull(opportunitiesTable.publishedAt),
      ),
    )
    .orderBy(asc(opportunitiesTable.deadline), desc(opportunitiesTable.publishedAt));
  res.json(ListOpportunitiesResponse.parse(opportunities));
});

router.get("/opportunities/:slug", async (req, res): Promise<void> => {
  const params = GetOpportunityParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [opportunity] = await db
    .select()
    .from(opportunitiesTable)
    .where(
      and(
        eq(opportunitiesTable.slug, params.data.slug),
        eq(opportunitiesTable.isPublished, true),
        isNotNull(opportunitiesTable.publishedAt),
      ),
    )
    .limit(1);
  if (!opportunity) {
    res.status(404).json({ error: "Opportunity not found." });
    return;
  }

  res.json(GetOpportunityResponse.parse(opportunity));
});

router.get("/news", async (_req, res): Promise<void> => {
  const articles = await db
    .select()
    .from(newsArticlesTable)
    .where(
      and(
        eq(newsArticlesTable.isPublished, true),
        isNotNull(newsArticlesTable.publishedAt),
      ),
    )
    .orderBy(desc(newsArticlesTable.publishedAt));
  res.json(ListNewsArticlesResponse.parse(articles));
});

router.get("/news/:slug", async (req, res): Promise<void> => {
  const params = GetNewsArticleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [article] = await db
    .select()
    .from(newsArticlesTable)
    .where(
      and(
        eq(newsArticlesTable.slug, params.data.slug),
        eq(newsArticlesTable.isPublished, true),
        isNotNull(newsArticlesTable.publishedAt),
      ),
    )
    .limit(1);
  if (!article) {
    res.status(404).json({ error: "Article not found." });
    return;
  }

  res.json(GetNewsArticleResponse.parse(article));
});

export default router;
