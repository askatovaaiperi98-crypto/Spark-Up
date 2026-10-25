import { eq } from "drizzle-orm";
import { db, usersTable, type UserProfile } from "@workspace/db";

export async function getOrCreateUserProfile(
  clerkUserId: string,
): Promise<UserProfile> {
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkUserId, clerkUserId))
    .limit(1);

  if (existing) return existing;

  await db
    .insert(usersTable)
    .values({ clerkUserId })
    .onConflictDoNothing({ target: usersTable.clerkUserId });

  const [created] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkUserId, clerkUserId))
    .limit(1);

  if (!created) {
    throw new Error("Could not create the volunteer profile.");
  }

  return created;
}
