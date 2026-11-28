import type {
  Booking,
  Lesson,
  RecurringSchedule,
} from "@/lib/types";

export type Occupation = {
  id: string;
  kind: "LESSON" | "BOOKING";
  room: string;
  roomId: string;
  date: string;
  start: string;
  end: string;
  title: string;
  group: string;
  owner: string;
};

export type OccupationQuery = {
  room: string;
  roomId?: string;
  date: string;
  start: string;
  end: string;
};

export function timesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function buildOccupations(
  lessons: Lesson[],
  bookings: Booking[],
): Occupation[] {
  const fromLessons: Occupation[] = lessons.map((lesson) => ({
    id: `lesson-${lesson.id}`,
    kind: "LESSON",
    room: lesson.room,
    roomId: lesson.roomId || `building-6-${lesson.room}`,
    date: lesson.date,
    start: lesson.start,
    end: lesson.end,
    title: lesson.subject,
    group: lesson.group,
    owner: lesson.teacher,
  }));

  const fromBookings: Occupation[] = bookings
    .filter((booking) => booking.status === "APPROVED")
    .map((booking) => ({
      id: `booking-${booking.id}`,
      kind: "BOOKING",
      room: booking.room,
      roomId: booking.roomId || `building-6-${booking.room}`,
      date: booking.date,
      start: booking.start,
      end: booking.end,
      title: booking.purpose,
      group: "—",
      owner: booking.requester,
    }));

  return [...fromLessons, ...fromBookings];
}

export function buildRecurringOccupations(
  schedules: RecurringSchedule[],
  date: string,
): Occupation[] {
  const [year, month, day] = date.split("-").map(Number);

  // ISO: понедельник = 1, воскресенье = 7
  const weekday = new Date(
    Date.UTC(year, month - 1, day),
  ).getUTCDay() || 7;

  return schedules
    .filter(
      (item) =>
        item.active &&
        item.dayOfWeek === weekday &&
        date >= item.validFrom &&
        (!item.validUntil || date <= item.validUntil),
    )
    .map((item) => ({
      id: `recurring-${item.id}`,
      kind: "LESSON" as const,
      room: item.classroomId,
      roomId: item.classroomId,
      date,
      start: item.start,
      end: item.end,
      title: item.title,
      group: "Регулярное занятие",
      owner: item.teacherName || "—",
    }));
}

export function findConflicts(
  occupations: Occupation[],
  query: OccupationQuery,
  ignoreId?: string,
): Occupation[] {
  const roomId = query.roomId || `building-6-${query.room}`;

  return occupations.filter(
    (item) =>
      item.id !== ignoreId &&
      item.roomId === roomId &&
      item.date === query.date &&
      timesOverlap(
        item.start,
        item.end,
        query.start,
        query.end,
      ),
  );
}

export function getRoomDay(
  occupations: Occupation[],
  room: string,
  date: string,
): Occupation[] {
  return occupations
    .filter(
      (item) =>
        (item.roomId === room || item.room === room) &&
        item.date === date,
    )
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function describeOccupation(item: Occupation): string {
  return `${item.start}–${item.end} ${item.title}`;
}