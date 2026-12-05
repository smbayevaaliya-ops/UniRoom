import { createClient } from "@/lib/supabase/client";
import type { Booking } from "@/lib/types";

const supabase = createClient();

type BookingRow = {
  id: number;
  requester_id: string | null;
  requester: string;
  teacher_id: string | null;
  classroom_id: string | null;
  purpose: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  people: number | null;
  status: Booking["status"];
  comment: string | null;
  created_at: string;
};

function mapBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    requester: row.requester,
    teacherId: row.teacher_id ?? undefined,
    roomId: row.classroom_id ?? undefined,
    room: row.classroom_id ?? "",
    purpose: row.purpose,
    date: row.booking_date,
    start: row.start_time.slice(0, 5),
    end: row.end_time.slice(0, 5),
    status: row.status,
    comment: row.comment ?? undefined,
    people: row.people?.toString(),
    createdAt: row.created_at,
  };
}

export async function getBookingsFromSupabase(): Promise<Booking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data as BookingRow[]).map(mapBooking);
}

export async function createBookingInSupabase(
  input: {
    requester: string;
    requesterId: string;
    teacherId?: string;
    roomId: string;
    purpose: string;
    date: string;
    start: string;
    end: string;
  },
): Promise<Booking> {
  const { data, error } = await supabase
    .from("bookings")
    .insert({
      requester_id: input.requesterId,
      requester: input.requester,
      teacher_id: input.teacherId || null,
      classroom_id: input.roomId,
      purpose: input.purpose,
      booking_date: input.date,
      start_time: input.start,
      end_time: input.end,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapBooking(data as BookingRow);
}
export async function createBookingsInSupabase(
  inputs: Array<{
    requester: string;
    requesterId: string;
    teacherId?: string;
    roomId: string;
    purpose: string;
    date: string;
    start: string;
    end: string;
  }>,
): Promise<Booking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .insert(
      inputs.map((input) => ({
        requester_id: input.requesterId,
        requester: input.requester,
        teacher_id: input.teacherId || null,
        classroom_id: input.roomId,
        purpose: input.purpose,
        booking_date: input.date,
        start_time: input.start,
        end_time: input.end,
      })),
    )
    .select("*");

  if (error) {
    throw new Error(error.message);
  }

  return (data as BookingRow[]).map(mapBooking);
}
