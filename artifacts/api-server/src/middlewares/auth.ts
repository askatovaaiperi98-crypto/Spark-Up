import { getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { getOrCreateUserProfile } from "../lib/users";

export const requireAuth: RequestHandler = (req, res, next): void => {
  const { userId } = getAuth(req);

  if (!userId) {
    res.status(401).json({ error: "Sign in is required." });
    return;
  }

  res.locals.clerkUserId = userId;
  next();
};

const REVIEW_ROLES = new Set([
  "mentor",
  "coordinator",
  "moderator",
  "administrator",
]);

const CONTENT_EDITOR_ROLES = new Set(["editor", "administrator"]);

const requireRoles = (
  allowedRoles: ReadonlySet<string>,
  permissionMessage: string,
): RequestHandler =>
  async (_req, res, next): Promise<void> => {
    const clerkUserId = res.locals.clerkUserId as string | undefined;

    if (!clerkUserId) {
      res.status(401).json({ error: "Sign in is required." });
      return;
    }

    const profile = await getOrCreateUserProfile(clerkUserId);

    if (!allowedRoles.has(profile.role)) {
      res.status(403).json({ error: permissionMessage });
      return;
    }

    res.locals.sparkUpUserId = profile.id;
    res.locals.sparkUpRole = profile.role;
    next();
  };

export const requireContentEditor = requireRoles(
  CONTENT_EDITOR_ROLES,
  "You do not have permission to manage content.",
);

export const requireAdministrator = requireRoles(
  new Set(["administrator"]),
  "Administrator access is required.",
);

export const requireHourReviewer: RequestHandler = async (
  _req,
  res,
  next,
): Promise<void> => {
  const clerkUserId = res.locals.clerkUserId as string | undefined;

  if (!clerkUserId) {
    res.status(401).json({ error: "Sign in is required." });
    return;
  }

  const profile = await getOrCreateUserProfile(clerkUserId);

  if (!REVIEW_ROLES.has(profile.role)) {
    res.status(403).json({ error: "You do not have permission to review hours." });
    return;
  }

  res.locals.sparkUpUserId = profile.id;
  res.locals.sparkUpRole = profile.role;
  next();
};
