import { and, count, eq, ne } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CancelEventRegistrationParams,
  GetEventParams,
  RegisterForEventParams,
  RegisterForEventResponse,
} from "@workspace/api-zod";
import {
  db,
  eventRegistrationsTable,
  eventsTable,
} from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import { getEventSnapshot } from "../lib/events";
import { getOrCreateUserProfile } from "../lib/users";

const router: IRouter = Router();

router.post(
  "/events/:eventId/registrations",
  requireAuth,
  async (req, res): Promise<void> => {
    const params = RegisterForEventParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const profile = await getOrCreateUserProfile(
      res.locals.clerkUserId as string,
    );
    const outcome = await db.transaction(async (tx) => {
      const [event] = await tx
        .select({
          id: eventsTable.id,
          capacity: eventsTable.capacity,
          endsAt: eventsTable.endsAt,
          status: eventsTable.status,
        })
        .from(eventsTable)
        .where(eq(eventsTable.id, params.data.eventId))
        .for("update")
        .limit(1);

      if (!event) return { kind: "missing" as const };
      if (event.status !== "upcoming" || event.endsAt.getTime() < Date.now()) {
        return { kind: "closed" as const };
      }

      const [existing] = await tx
        .select()
        .from(eventRegistrationsTable)
        .where(
          and(
            eq(eventRegistrationsTable.eventId, event.id),
            eq(eventRegistrationsTable.userId, profile.id),
          ),
        )
        .limit(1);

      if (existing?.status !== "cancelled" && existing) {
        return { kind: "duplicate" as const };
      }

      const [activeCount] = await tx
        .select({ total: count() })
        .from(eventRegistrationsTable)
        .where(
          and(
            eq(eventRegistrationsTable.eventId, event.id),
            ne(eventRegistrationsTable.status, "cancelled"),
          ),
        );
      if (activeCount.total >= event.capacity) {
        return { kind: "full" as const };
      }

      if (existing) {
        const [updated] = await tx
          .update(eventRegistrationsTable)
          .set({
            status: "registered",
            registeredAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(eventRegistrationsTable.id, existing.id))
          .returning();
        return {
          kind: "registered" as const,
          registrationId: updated.id,
          registeredAt: updated.registeredAt,
        };
      }

      const [registration] = await tx
        .insert(eventRegistrationsTable)
        .values({
          eventId: event.id,
          userId: profile.id,
          status: "registered",
        })
        .returning();

      return {
        kind: "registered" as const,
        registrationId: registration.id,
        registeredAt: registration.registeredAt,
      };
    });

    if (outcome.kind === "missing") {
      res.status(404).json({ error: "Event not found." });
      return;
    }
    if (outcome.kind === "closed") {
      res.status(409).json({ error: "This event is no longer accepting registrations." });
      return;
    }
    if (outcome.kind === "duplicate") {
      res.status(409).json({ error: "You are already registered for this event." });
      return;
    }
    if (outcome.kind === "full") {
      res.status(409).json({ error: "This event has reached its capacity." });
      return;
    }

    const event = await getEventSnapshot(params.data.eventId);
    if (!event) {
      res.status(404).json({ error: "Event not found." });
      return;
    }

    res.status(201).json(
      RegisterForEventResponse.parse({
        id: outcome.registrationId,
        event,
        status: "registered",
        registeredAt: outcome.registeredAt,
      }),
    );
  },
);

router.delete(
  "/events/:eventId/registrations",
  requireAuth,
  async (req, res): Promise<void> => {
    const params = CancelEventRegistrationParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const profile = await getOrCreateUserProfile(
      res.locals.clerkUserId as string,
    );
    const [cancelled] = await db
      .update(eventRegistrationsTable)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(
        and(
          eq(eventRegistrationsTable.eventId, params.data.eventId),
          eq(eventRegistrationsTable.userId, profile.id),
          eq(eventRegistrationsTable.status, "registered"),
        ),
      )
      .returning({ id: eventRegistrationsTable.id });

    if (!cancelled) {
      res.status(404).json({ error: "Registration not found." });
      return;
    }

    res.sendStatus(204);
  },
);

export default router;
