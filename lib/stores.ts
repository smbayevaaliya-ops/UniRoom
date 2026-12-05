"use client";

import { useEffect, useMemo } from "react";
import {
  buildOccupations,
  buildRecurringOccupations,
  findConflicts,
  type Occupation,
} from "@/lib/availability";
import { classrooms } from "@/lib/data/classrooms";
import { buildings } from "@/lib/data/buildings";
import { initialBookings } from "@/lib/data/bookings";
import { lessons } from "@/lib/data/lessons";
import { createClient } from "@/lib/supabase/client";
import { createPersistentStore } from "@/lib/persistent-store";
import type {
  Booking,
  BookingStatus,
  Building,
  Classroom,
  RecurringSchedule,
} from "@/lib/types";

const bookingsStore = createPersistentStore<Booking[]>(
  "uniroom.bookings.v2",
  initialBookings,
);

const roomsStore = createPersistentStore<Classroom[]>(
  "uniroom.rooms.v2",
  classrooms,
);

const buildingsStore = createPersistentStore<Building[]>(
  "uniroom.buildings.v1",
  buildings,
);

const recurringScheduleStore =
  createPersistentStore<RecurringSchedule[]>(
    "uniroom.recurring-schedule.v1",
    [],
  );

type RecurringScheduleRow = {
  id: number;
  classroom_id: string;
  title: string;
  teacher_name: string | null;
  day_of_week: number;
  start_time: string;
  end_time: string;
  valid_from: string;
  valid_until: string | null;
  active: boolean;
};

function mapRecurringSchedule(
  row: RecurringScheduleRow,
): RecurringSchedule {
  return {
    id: row.id,
    classroomId: row.classroom_id,
    title: row.title,
    teacherName: row.teacher_name ?? undefined,
    dayOfWeek: row.day_of_week,
    start: row.start_time.slice(0, 5),
    end: row.end_time.slice(0, 5),
    validFrom: row.valid_from,
    validUntil: row.valid_until ?? undefined,
    active: row.active,
  };
}

let recurringLoaded = false;
let recurringLoading: Promise<void> | null = null;

async function loadRecurringSchedule() {
  if (recurringLoaded) return;

  if (!recurringLoading) {
    recurringLoading = (async () => {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("recurring_schedule")
        .select("*");

      if (error) {
        throw error;
      }

      recurringScheduleStore.set(
        (data ?? []).map((row) =>
          mapRecurringSchedule(row as RecurringScheduleRow),
        ),
      );

      recurringLoaded = true;
    })().catch((error) => {
      console.error("Ошибка загрузки регулярного расписания:", error);
      recurringLoading = null;
    });
  }

  await recurringLoading;
}

// Управление регулярным расписанием

export type NewRecurringSchedule = Omit<
  RecurringSchedule,
  "id"
>;

export type RecurringScheduleResult =
  | { ok: true }
  | { ok: false; message: string };

function recurringScheduleToRow(
  input: NewRecurringSchedule,
) {
  return {
    classroom_id: input.classroomId,
    title: input.title.trim(),
    teacher_name: input.teacherName?.trim() || null,
    day_of_week: input.dayOfWeek,
    start_time: input.start,
    end_time: input.end,
    valid_from: input.validFrom,
    valid_until: input.validUntil || null,
    active: input.active,
  };
}

export async function addRecurringSchedule(
  input: NewRecurringSchedule,
): Promise<RecurringScheduleResult> {
  await loadRecurringSchedule();

  if (input.end <= input.start) {
    return {
      ok: false,
      message: "Время окончания должно быть позже начала.",
    };
  }

  const supabase = createClient();

  const { data, error } = await supabase
    .from("recurring_schedule")
    .insert(recurringScheduleToRow(input))
    .select("*")
    .single();

  if (error) {
    console.error("Ошибка добавления расписания:", error);
    return { ok: false, message: error.message };
  }

  recurringScheduleStore.set([
    ...recurringScheduleStore.get(),
    mapRecurringSchedule(data as RecurringScheduleRow),
  ]);

  return { ok: true };
}

export async function updateRecurringSchedule(
  id: number,
  changes: NewRecurringSchedule,
): Promise<RecurringScheduleResult> {
  await loadRecurringSchedule();

  if (changes.end <= changes.start) {
    return {
      ok: false,
      message: "Время окончания должно быть позже начала.",
    };
  }

  const supabase = createClient();

  const { data, error } = await supabase
    .from("recurring_schedule")
    .update(recurringScheduleToRow(changes))
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("Ошибка изменения расписания:", error);
    return { ok: false, message: error.message };
  }

  const updated = mapRecurringSchedule(
    data as RecurringScheduleRow,
  );

  recurringScheduleStore.set(
    recurringScheduleStore
      .get()
      .map((item) => item.id === id ? updated : item),
  );

  return { ok: true };
}

export async function deleteRecurringSchedule(
  id: number,
): Promise<RecurringScheduleResult> {
  await loadRecurringSchedule();

  const supabase = createClient();

  const { error } = await supabase
    .from("recurring_schedule")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Ошибка удаления расписания:", error);
    return { ok: false, message: error.message };
  }

  recurringScheduleStore.set(
    recurringScheduleStore
      .get()
      .filter((item) => item.id !== id),
  );

  return { ok: true };
}

// Бронирования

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
  status: BookingStatus;
  comment: string | null;
  created_at: string;
};

function mapSupabaseBooking(row: BookingRow): Booking {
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

export type NewBooking = Omit<Booking, "id" | "status">;

export type AddBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; conflicts: Occupation[]; message?: string };

function getOccupations(
  bookings: Booking[],
  date: string,
): Occupation[] {
  return [
    ...buildOccupations(lessons, bookings),
    ...buildRecurringOccupations(
      recurringScheduleStore.get(),
      date,
    ),
  ];
}

function isBookingExpired(booking: Booking): boolean {
  const bookingEnd = new Date(
    `${booking.date}T${booking.end}:00`,
  );

  return (
    !Number.isNaN(bookingEnd.getTime()) &&
    bookingEnd.getTime() <= Date.now()
  );
}

function expireRevisionBookings(): Booking[] {
  const current = bookingsStore.get();

  let changed = false;

  const updated = current.map((booking) => {
    if (
      booking.status === "REVISION" &&
      isBookingExpired(booking)
    ) {
      changed = true;

      return {
        ...booking,
        status: "CANCELLED" as const,
        comment:
          "Срок доработки истёк: время бронирования уже прошло.",
      };
    }

    return booking;
  });

  if (changed) {
    bookingsStore.set(updated);
    return updated;
  }

  return current;
}

export async function addBooking(
  input: NewBooking,
): Promise<AddBookingResult> {
  await loadRecurringSchedule();

  const current = expireRevisionBookings();
  const rooms = roomsStore.get();

  const selectedRoom = rooms.find(
    (room) => room.id === input.roomId,
  );

  if (!selectedRoom || !selectedRoom.active) {
    return {
      ok: false,
      conflicts: [],
      message: "Эта аудитория недоступна для бронирования.",
    };
  }

  const requestedEnd = new Date(`${input.date}T${input.end}:00`);

  if (
    Number.isNaN(requestedEnd.getTime()) ||
    requestedEnd.getTime() <= Date.now()
  ) {
    return {
      ok: false,
      conflicts: [],
      message: "Нельзя создать заявку на прошедшее время.",
    };
  }

  const conflicts = findConflicts(
    getOccupations(current, input.date),
    {
      room: input.room,
      roomId: selectedRoom.id,
      date: input.date,
      start: input.start,
      end: input.end,
    },
  );

  if (conflicts.length > 0) {
    return { ok: false, conflicts };
  }

  const booking: Booking = {
    ...input,
    id: current.reduce(
      (max, item) => Math.max(max, item.id),
      0,
    ) + 1,
    status: "PENDING",
    createdAt: new Date().toISOString(),
  };

  bookingsStore.set([...current, booking]);

  return { ok: true, booking };
}

export type UpdateStatusResult =
  | { ok: true }
  | { ok: false; conflicts: Occupation[]; message?: string };

async function saveBookingStatusToSupabase(
  id: number,
  status: BookingStatus,
  comment?: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const supabase = createClient();

    const { data, error } = await supabase
      .from("bookings")
      .update({
        status,
        comment: comment?.trim() || null,
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Ошибка сохранения статуса заявки:", error);
      return { ok: false, message: error.message };
    }

    if (!data) {
      return {
        ok: false,
        message: "Заявка не найдена или недостаточно прав для изменения.",
      };
    }

    return { ok: true };
  } catch (error) {
    console.error("Ошибка сохранения статуса заявки:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Неизвестная ошибка Supabase.",
    };
  }
}

export async function updateBookingStatus(
  id: number,
  status: BookingStatus,
  comment?: string,
): Promise<UpdateStatusResult> {
  if (status === "APPROVED") {
    await loadRecurringSchedule();
  }

  const current = expireRevisionBookings();
  const target = current.find((item) => item.id === id);

  if (!target) {
    return { ok: false, conflicts: [], message: "Заявка не найдена." };
  }

  if (
    target.status !== "PENDING" &&
    target.status !== "REVISION" &&
    !(target.status === "APPROVED" && status === "CANCELLED")
  ) {
    return { ok: false, conflicts: [], message: "Эта заявка уже обработана." };
  }

  if (status === "APPROVED") {
    if (isBookingExpired(target)) {
      const expiredComment =
        "Заявка отменена: время бронирования уже прошло.";

      const saved = await saveBookingStatusToSupabase(
        id,
        "CANCELLED",
        expiredComment,
      );

      if (!saved.ok) {
        return {
          ok: false,
          conflicts: [],
          message: saved.message,
        };
      }

      bookingsStore.set(
        current.map((item) =>
          item.id === id
            ? { ...item, status: "CANCELLED", comment: expiredComment }
            : item,
        ),
      );

      return {
        ok: false,
        conflicts: [],
        message: "Нельзя одобрить заявку на прошедшее время.",
      };
    }

    const conflicts = findConflicts(
      getOccupations(current, target.date),
      {
        room: target.room,
        roomId: target.roomId,
        date: target.date,
        start: target.start,
        end: target.end,
      },
      `booking-${id}`,
    );

    if (conflicts.length > 0) {
      return {
        ok: false,
        conflicts,
        message: "Время пересекается с другим занятием или бронированием.",
      };
    }
  }

  const saved = await saveBookingStatusToSupabase(id, status, comment);

  if (!saved.ok) {
    return {
      ok: false,
      conflicts: [],
      message: saved.message,
    };
  }

  bookingsStore.set(
    current.map((item) =>
      item.id === id
        ? {
            ...item,
            status,
            comment: comment?.trim() || undefined,
          }
        : item,
    ),
  );

  return { ok: true };
}
export function updateBookingTeacher(
  id: number,
  teacherId: string,
): boolean {
  const current = expireRevisionBookings();
  const target = current.find((item) => item.id === id);

  if (!target) return false;

  bookingsStore.set(
    current.map((item) =>
      item.id === id
        ? { ...item, teacherId }
        : item,
    ),
  );

  const supabase = createClient();

  void supabase
    .from("bookings")
    .update({ teacher_id: teacherId || null })
    .eq("id", id)
    .then(({ error }) => {
      if (error) {
        console.error(
          "Ошибка сохранения преподавателя:",
          error,
        );
      }
    });

  return true;
}

// Аудитории

export async function toggleRoomActive(
  roomId: string,
): Promise<{ ok: boolean; message?: string }> {
  const current = roomsStore.get();
  const target = current.find((room) => room.id === roomId);

  if (!target) return { ok: false, message: "Аудитория не найдена." };

  const supabase = createClient();
  const { error } = await supabase
    .from("classrooms")
    .update({ active: !target.active })
    .eq("id", roomId);

  if (error) return { ok: false, message: error.message };

  roomsStore.set(
    current.map((room) =>
      room.id === roomId ? { ...room, active: !target.active } : room,
    ),
  );

  return { ok: true };
}

export async function addRoom(
  input: Omit<Classroom, "id">,
): Promise<{ ok: boolean; message?: string }> {
  const current = roomsStore.get();
  const building = buildingsStore.get().find(
    (item) => item.id === input.buildingId,
  );

  if (!building) return { ok: false, message: "Корпус не найден." };

  if (input.floor < 1 || input.floor > building.floors) {
    return { ok: false, message: "Указан неверный этаж." };
  }

  const roomNumber = input.number.trim();

  if (current.some(
    (room) =>
      room.buildingId === input.buildingId &&
      room.number.trim() === roomNumber,
  )) {
    return { ok: false, message: "Аудитория с таким номером уже существует." };
  }

  const room: Classroom = {
    ...input,
    id: `${input.buildingId}-${roomNumber}`,
    number: roomNumber,
  };

  const supabase = createClient();
  const { error } = await supabase.from("classrooms").insert({
    id: room.id,
    building_id: room.buildingId,
    number: room.number,
    name: room.name,
    capacity: room.capacity,
    type: room.type,
    equipment: room.equipment,
    active: room.active,
    floor: room.floor,
    computer_count: room.computerCount,
  });

  if (error) return { ok: false, message: error.message };

  roomsStore.set([...current, room]);
  return { ok: true };
}

export async function updateRoom(
  roomId: string,
  changes: Partial<Omit<Classroom, "id">>,
): Promise<{ ok: boolean; message?: string }> {
  const current = roomsStore.get();
  const target = current.find((room) => room.id === roomId);

  if (!target) return { ok: false, message: "Аудитория не найдена." };

  const next = { ...target, ...changes };
  next.number = next.number.trim();

  const building = buildingsStore.get().find(
    (item) => item.id === next.buildingId,
  );

  if (!building || next.floor < 1 || next.floor > building.floors) {
    return { ok: false, message: "Проверьте корпус и этаж." };
  }

  if (current.some(
    (room) =>
      room.id !== roomId &&
      room.buildingId === next.buildingId &&
      room.number.trim() === next.number,
  )) {
    return { ok: false, message: "Такая аудитория уже есть в корпусе." };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("classrooms")
    .update({
      building_id: next.buildingId,
      number: next.number,
      name: next.name,
      capacity: next.capacity,
      type: next.type,
      equipment: next.equipment,
      active: next.active,
      floor: next.floor,
      computer_count: next.computerCount,
    })
    .eq("id", roomId);

  if (error) return { ok: false, message: error.message };

  roomsStore.set(
    current.map((room) => room.id === roomId ? next : room),
  );

  return { ok: true };
}

export async function deleteRoom(
  roomId: string,
): Promise<{ ok: boolean; message?: string }> {
  const hasBookings = bookingsStore.get().some(
    (booking) => booking.roomId === roomId,
  );
  const hasLessons = lessons.some((lesson) => lesson.roomId === roomId);
  const hasRecurring = recurringScheduleStore.get().some(
    (item) => item.classroomId === roomId,
  );

  if (hasBookings || hasLessons || hasRecurring) {
    return {
      ok: false,
      message: "Нельзя удалить аудиторию, у которой есть занятия или бронирования.",
    };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("classrooms")
    .delete()
    .eq("id", roomId);

  if (error) return { ok: false, message: error.message };

  roomsStore.set(roomsStore.get().filter((room) => room.id !== roomId));
  return { ok: true };
}

export async function addBuilding(
  input: Omit<Building, "id">,
): Promise<{ ok: boolean; message?: string }> {
  const current = buildingsStore.get();
  const buildingName = input.name.trim();

  if (current.some(
    (building) => building.name.trim().toLowerCase() === buildingName.toLowerCase(),
  )) {
    return { ok: false, message: "Корпус с таким названием уже существует." };
  }

  const id = `building-${Date.now()}`;

  const supabase = createClient();
  const { error } = await supabase.from("buildings").insert({
    id,
    name: buildingName,
    floors: input.floors,
    address: input.address,
  });

  if (error) return { ok: false, message: error.message };

  buildingsStore.set([...current, { ...input, name: buildingName, id }]);
  return { ok: true };
}

export async function updateBuilding(
  id: string,
  changes: Partial<Omit<Building, "id">>,
): Promise<{ ok: boolean; message?: string }> {
  if (
    changes.floors !== undefined &&
    roomsStore.get().some(
      (room) => room.buildingId === id && room.floor > changes.floors!,
    )
  ) {
    return {
      ok: false,
      message: "Нельзя уменьшить количество этажей: на них есть аудитории.",
    };
  }

  const current = buildingsStore.get();
  const target = current.find((building) => building.id === id);

  if (!target) return { ok: false, message: "Корпус не найден." };

  const supabase = createClient();
  const { error } = await supabase
    .from("buildings")
    .update({
      name: changes.name,
      floors: changes.floors,
      address: changes.address,
    })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  buildingsStore.set(
    current.map((building) =>
      building.id === id ? { ...building, ...changes } : building,
    ),
  );

  return { ok: true };
}

export async function deleteBuilding(
  id: string,
): Promise<{ ok: boolean; message?: string }> {
  if (roomsStore.get().some((room) => room.buildingId === id)) {
    return {
      ok: false,
      message: "Сначала удалите аудитории этого корпуса.",
    };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("buildings")
    .delete()
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  buildingsStore.set(
    buildingsStore.get().filter((building) => building.id !== id),
  );

  return { ok: true };
}
export function resetDemoData(): void {
  bookingsStore.set(initialBookings);
  roomsStore.set(classrooms);
  buildingsStore.set(buildings);
}

// Загрузка бронирований

let bookingsLoaded = false;
let bookingsLoading: Promise<void> | null = null;

async function loadBookingsFromSupabase() {
  if (bookingsLoaded) return;

  if (!bookingsLoading) {
    bookingsLoading = (async () => {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      const loadedBookings = (data ?? []).map((row) =>
        mapSupabaseBooking(row as BookingRow),
      );

      bookingsStore.set(loadedBookings);
      bookingsLoaded = true;
    })().catch((error) => {
      console.error("Ошибка загрузки заявок:", error);
      bookingsLoading = null;
    });
  }

  await bookingsLoading;
}

export function useBookings(): Booking[] {
  const bookings = bookingsStore.useStore();

  useEffect(() => {
    const supabase = createClient();

    void loadBookingsFromSupabase();
    void loadRecurringSchedule();

    async function refreshBookings() {
      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Ошибка обновления заявок:", error);
        return;
      }

      bookingsStore.set(
        (data ?? []).map((row) =>
          mapSupabaseBooking(row as BookingRow),
        ),
      );
    }

    async function refreshRecurringSchedule() {
      recurringLoaded = false;
      recurringLoading = null;
      await loadRecurringSchedule();
    }

    const channel = supabase.channel(
      `bookings-realtime-${crypto.randomUUID()}`,
    );

    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "bookings",
      },
      () => {
        void refreshBookings();
      },
    );

    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "recurring_schedule",
      },
      () => {
        void refreshRecurringSchedule();
      },
    );

    channel.subscribe();

    window.addEventListener("bookings-updated", refreshBookings);

    return () => {
      window.removeEventListener(
        "bookings-updated",
        refreshBookings,
      );
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    expireRevisionBookings();
  }, [bookings]);

  return bookings;
}

// Загрузка аудиторий и корпусов

let catalogLoaded = false;
let catalogLoading: Promise<void> | null = null;

async function loadCatalogFromSupabase() {
  if (catalogLoaded) return;

  if (!catalogLoading) {
    catalogLoading = (async () => {
      const supabase = createClient();

      const [roomsResult, buildingsResult] = await Promise.all([
        supabase.from("classrooms").select("*"),
        supabase.from("buildings").select("*"),
      ]);

      if (roomsResult.error) {
        throw roomsResult.error;
      }

      if (buildingsResult.error) {
        throw buildingsResult.error;
      }

      const loadedRooms: Classroom[] = (roomsResult.data ?? []).map(
        (row) => ({
          id: row.id,
          buildingId: row.building_id,
          number: row.number,
          name: row.name,
          capacity: row.capacity,
          type: row.type,
          equipment: row.equipment ?? [],
          active: row.active,
          floor: row.floor,
          computerCount: row.computer_count,
        }),
      );

      const loadedBuildings: Building[] = (
        buildingsResult.data ?? []
      ).map((row) => ({
        id: row.id,
        name: row.name,
        floors: row.floors,
        address: row.address,
      }));

      roomsStore.set(loadedRooms);
      buildingsStore.set(loadedBuildings);
      catalogLoaded = true;
    })().catch((error) => {
      console.error("Ошибка загрузки аудиторий:", error);
      catalogLoading = null;
    });
  }

  await catalogLoading;
}

function useCatalog(): void {
  useEffect(() => {
    void loadCatalogFromSupabase();
  }, []);
}

export function useRooms(): Classroom[] {
  useCatalog();
  return roomsStore.useStore();
}

export function useBuildings(): Building[] {
  useCatalog();
  return buildingsStore.useStore();
}

// Занятость аудиторий

export function useOccupations(date?: string): Occupation[] {
  const bookings = useBookings();
  const schedules = recurringScheduleStore.useStore();

  return useMemo(
    () => [
      ...buildOccupations(lessons, bookings),
      ...(date
        ? buildRecurringOccupations(schedules, date)
        : []),
    ],
    [bookings, schedules, date],
  );
}
export function useRecurringSchedules(): RecurringSchedule[] {
  const schedules = recurringScheduleStore.useStore();

  useEffect(() => {
    void loadRecurringSchedule();
  }, []);

  return schedules;
}