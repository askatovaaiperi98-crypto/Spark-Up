import { and, desc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  ListPendingVolunteerHoursResponse,
  ReviewVolunteerHoursBody,
  ReviewVolunteerHoursParams,
  ReviewVolunteerHoursResponse,
} from "@workspace/api-zod";
import { db, usersTable, volunteerHoursTable } from "@workspace/db";
import { requireAuth, requireHourReviewer } from "../middlewares/auth";

const router: IRouter = Router();

router.get(
  "/volunteer-hours/pending",
  requireAuth,
  requireHourReviewer,
  async (_req, res): Promise<void> => {
    const pending = await db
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
      .where(eq(volunteerHoursTable.status, "pending"))
      .orderBy(desc(volunteerHoursTable.workedAt));

    res.json(ListPendingVolunteerHoursResponse.parse(pending));
  },
);

router.patch(
  "/volunteer-hours/:hourId/review",
  requireAuth,
  requireHourReviewer,
  async (req, res): Promise<void> => {
    const params = ReviewVolunteerHoursParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const parsed = ReviewVolunteerHoursBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const reviewerUserId = res.locals.sparkUpUserId as number;
    const [updated] = await db
      .update(volunteerHoursTable)
      .set({
        status: parsed.data.decision === "approve" ? "approved" : "rejected",
        reviewerNote: parsed.data.reviewerNote,
        reviewedByUserId: reviewerUserId,
        reviewedAt: new Date(),
      })
      .where(
        and(
          eq(volunteerHoursTable.id, params.data.hourId),
          eq(volunteerHoursTable.status, "pending"),
        ),
      )
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Pending hour record not found." });
      return;
    }

    const [volunteer] = await db
      .select({ displayName: usersTable.displayName })
      .from(usersTable)
      .where(eq(usersTable.id, updated.userId))
      .limit(1);

    res.json(
      ReviewVolunteerHoursResponse.parse({
        id: updated.id,
        volunteerDisplayName: volunteer?.displayName ?? "Волонтёр",
        eventId: updated.eventId,
        description: updated.description,
        hours: updated.hours,
        workedAt: updated.workedAt,
        status: updated.status,
        reviewerNote: updated.reviewerNote,
      }),
    );
  },
);

export default router;
