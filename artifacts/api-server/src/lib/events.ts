import { and, count, eq, ne } from "drizzle-orm";
import { db, eventRegistrationsTable, eventsTable } from "@workspace/db";
import { GetEventResponse } from "@workspace/api-zod";

type EventSnapshot = ReturnType<typeof GetEventResponse.parse>;

export async function getEventSnapshot(
  eventId: number,
): Promise<EventSnapshot | null> {
  const [row] = await db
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
    .where(eq(eventsTable.id, eventId))
    .groupBy(eventsTable.id)
    .limit(1);

  return row ? mapEventRow(row) : null;
}

export function mapEventRow(row: {
  id: number;
  title: string;
  description: string;
  category: string;
  location: string | null;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  imageUrl: string | null;
  databaseStatus: "upcoming" | "cancelled";
  registrationCount: number;
}): EventSnapshot {
  const status =
    row.databaseStatus === "cancelled"
      ? "cancelled"
      : row.endsAt.getTime() < Date.now()
        ? "completed"
        : row.registrationCount >= row.capacity
          ? "full"
          : "upcoming";

  return GetEventResponse.parse({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    location: row.location,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    capacity: row.capacity,
    registrationCount: row.registrationCount,
    status,
    imageUrl: row.imageUrl,
  });
}

