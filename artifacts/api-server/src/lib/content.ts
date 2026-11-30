import { and, asc, eq, inArray } from "drizzle-orm";
import { clubsTable, clubSchedulesTable, db } from "@workspace/db";

type ClubRow = typeof clubsTable.$inferSelect;

export async function attachClubSchedules(
  clubs: ClubRow[],
  publishedSchedulesOnly: boolean,
) {
  if (clubs.length === 0) {
    return [];
  }

  const clubIds = clubs.map((club) => club.id);
  const scheduleCondition = publishedSchedulesOnly
    ? and(
        inArray(clubSchedulesTable.clubId, clubIds),
        eq(clubSchedulesTable.isPublished, true),
      )
    : inArray(clubSchedulesTable.clubId, clubIds);
  const schedules = await db
    .select()
    .from(clubSchedulesTable)
    .where(scheduleCondition)
    .orderBy(asc(clubSchedulesTable.dayOfWeek), asc(clubSchedulesTable.startTime));

  return clubs.map((club) => ({
    ...club,
    schedules: schedules.filter((schedule) => schedule.clubId === club.id),
  }));
}
