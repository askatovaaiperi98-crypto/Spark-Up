import { and, asc, desc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  ListAdminCollaborationRequestsQueryParams,
  ListAdminCollaborationRequestsResponse,
  ListAdminUsersQueryParams,
  ListAdminUsersResponse,
  UpdateAdminCollaborationRequestBody,
  UpdateAdminCollaborationRequestParams,
  UpdateAdminCollaborationRequestResponse,
  UpdateAdminUserRoleBody,
  UpdateAdminUserRoleParams,
  UpdateAdminUserRoleResponse,
} from "@workspace/api-zod";
import {
  collaborationRequestsTable,
  db,
  usersTable,
} from "@workspace/db";
import { requireAdministrator, requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get(
  "/admin/collaboration-requests",
  requireAuth,
  requireAdministrator,
  async (req, res): Promise<void> => {
    const parsed = ListAdminCollaborationRequestsQueryParams.safeParse(
      req.query,
    );
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const conditions = parsed.data.status
      ? [eq(collaborationRequestsTable.status, parsed.data.status)]
      : [];
    const requests = await db
      .select()
      .from(collaborationRequestsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(collaborationRequestsTable.createdAt))
      .limit(parsed.data.limit ?? 50)
      .offset(parsed.data.offset ?? 0);
    res.json(ListAdminCollaborationRequestsResponse.parse(requests));
  },
);

router.patch(
  "/admin/collaboration-requests/:requestId",
  requireAuth,
  requireAdministrator,
  async (req, res): Promise<void> => {
    const params = UpdateAdminCollaborationRequestParams.safeParse(req.params);
    const parsed = UpdateAdminCollaborationRequestBody.safeParse(req.body);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    if (Object.keys(parsed.data).length === 0) {
      res.status(400).json({ error: "At least one field must be updated." });
      return;
    }

    const [current] = await db
      .select()
      .from(collaborationRequestsTable)
      .where(eq(collaborationRequestsTable.id, params.data.requestId))
      .limit(1);
    if (!current) {
      res.status(404).json({ error: "Request not found." });
      return;
    }

    const changes: Partial<typeof collaborationRequestsTable.$inferInsert> = {
      reviewedAt: new Date(),
      reviewedByUserId: res.locals.sparkUpUserId as number,
    };
    if (parsed.data.status !== undefined) {
      changes.status = parsed.data.status;
    }
    if (parsed.data.reviewNote !== undefined) {
      changes.reviewNote = parsed.data.reviewNote ?? null;
    }

    const [request] = await db
      .update(collaborationRequestsTable)
      .set(changes)
      .where(eq(collaborationRequestsTable.id, current.id))
      .returning();
    res.json(UpdateAdminCollaborationRequestResponse.parse(request));
  },
);

router.get(
  "/admin/users",
  requireAuth,
  requireAdministrator,
  async (req, res): Promise<void> => {
    const parsed = ListAdminUsersQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const users = await db
      .select({
        id: usersTable.id,
        displayName: usersTable.displayName,
        city: usersTable.city,
        role: usersTable.role,
        createdAt: usersTable.createdAt,
      })
      .from(usersTable)
      .orderBy(asc(usersTable.id))
      .limit(parsed.data.limit ?? 50)
      .offset(parsed.data.offset ?? 0);
    res.json(ListAdminUsersResponse.parse(users));
  },
);

router.patch(
  "/admin/users/:userId/role",
  requireAuth,
  requireAdministrator,
  async (req, res): Promise<void> => {
    const params = UpdateAdminUserRoleParams.safeParse(req.params);
    const parsed = UpdateAdminUserRoleBody.safeParse(req.body);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const actorUserId = res.locals.sparkUpUserId as number;
    if (
      params.data.userId === actorUserId &&
      parsed.data.role !== "administrator"
    ) {
      res.status(400).json({
        error: "Administrators cannot remove their own administrator access.",
      });
      return;
    }

    const result = await db.transaction(async (tx) => {
      const administrators = await tx
        .select({ id: usersTable.id })
        .from(usersTable)
        .where(eq(usersTable.role, "administrator"))
        .orderBy(asc(usersTable.id))
        .for("update");
      const [target] = await tx
        .select({ id: usersTable.id, role: usersTable.role })
        .from(usersTable)
        .where(eq(usersTable.id, params.data.userId))
        .for("update")
        .limit(1);

      if (!target) {
        return { kind: "not_found" as const };
      }
      if (
        target.role === "administrator" &&
        parsed.data.role !== "administrator" &&
        administrators.length <= 1
      ) {
        return { kind: "last_administrator" as const };
      }

      const [user] = await tx
        .update(usersTable)
        .set({ role: parsed.data.role })
        .where(eq(usersTable.id, target.id))
        .returning({
          id: usersTable.id,
          displayName: usersTable.displayName,
          city: usersTable.city,
          role: usersTable.role,
          createdAt: usersTable.createdAt,
        });
      return { kind: "updated" as const, user };
    });

    if (result.kind === "not_found") {
      res.status(404).json({ error: "User profile not found." });
      return;
    }
    if (result.kind === "last_administrator") {
      res.status(409).json({
        error: "At least one administrator account must remain.",
      });
      return;
    }

    res.json(UpdateAdminUserRoleResponse.parse(result.user));
  },
);

export default router;
