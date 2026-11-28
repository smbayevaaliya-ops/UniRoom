"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { BOOKING_STATUS_META } from "@/lib/constants";
import {
  useBookings,
  useRooms,
  useBuildings,
  useOccupations,
  useRecurringSchedules,
  updateBookingStatus,
  updateBookingTeacher,
  toggleRoomActive,
  resetDemoData,
  addRoom,
  updateRoom,
  deleteRoom,
  addBuilding,
  updateBuilding,
  deleteBuilding,
  addRecurringSchedule,
  updateRecurringSchedule,
  deleteRecurringSchedule,
} from "@/lib/stores";
import { useRole, useTeacherId } from "@/lib/role-store";
import { teachers } from "@/lib/data/teachers";
import { useToday } from "@/lib/use-today";
import type {
  BookingStatus,
  Classroom,
  Building,
  RecurringSchedule,
} from "@/lib/types";

type Tab = "requests" | "rooms" | "buildings" | "schedule";

type AdminViewProps = {
  initialTab?: Tab;
  standalone?: boolean;
};

type RoomForm = {
  number: string;
  name: string;
  buildingId: string;
  floor: string;
  capacity: string;
  type: string;
  equipment: string;
  computerCount: string;
};

type BuildingForm = {
  name: string;
  floors: string;
  address: string;
};

type RecurringForm = {
  classroomId: string;
  title: string;
  teacherName: string;
  dayOfWeek: string;
  start: string;
  end: string;
  validFrom: string;
  validUntil: string;
};

const lessonPairs = [
  { label: "1 пара · 08:00–08:50", start: "08:00", end: "08:50" },
  { label: "2 пара · 09:00–09:50", start: "09:00", end: "09:50" },
  { label: "3 пара · 10:00–10:50", start: "10:00", end: "10:50" },
  { label: "4 пара · 11:00–11:50", start: "11:00", end: "11:50" },
  { label: "5 пара · 12:00–12:50", start: "12:00", end: "12:50" },
  { label: "6 пара · 13:00–13:50", start: "13:00", end: "13:50" },
  { label: "7 пара · 14:45–15:35", start: "14:45", end: "15:35" },
  { label: "8 пара · 15:45–16:35", start: "15:45", end: "16:35" },
  { label: "9 пара · 16:45–17:35", start: "16:45", end: "17:35" },
  { label: "10 пара · 17:40–18:30", start: "17:40", end: "18:30" },
];

const emptyRecurringForm: RecurringForm = {
  classroomId: "",
  title: "",
  teacherName: "",
  dayOfWeek: "1",
  start: "10:00",
  end: "10:50",
  validFrom: new Date().toISOString().slice(0, 10),
  validUntil: "",
};

const emptyRoomForm: RoomForm = {
  number: "",
  name: "",
  buildingId: "",
  floor: "1",
  capacity: "30",
  type: "Лекционная",
  equipment: "Проектор, Доска",
  computerCount: "0",
};

const emptyBuildingForm: BuildingForm = {
  name: "",
  floors: "1",
  address: "",
};

const weekdays = [
  "Воскресенье",
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
];

export default function AdminView({
  initialTab = "requests",
  standalone = false,
}: AdminViewProps) {
  const role = useRole();
  const teacherId = useTeacherId();

  const isAdmin = role === "ADMIN";
  const isTeacher = role === "TEACHER";

  const selectedTeacher = teachers.find(
    (teacher) => teacher.id === teacherId,
  );

  const bookings = useBookings();
  const rooms = useRooms();
  const buildings = useBuildings();
  const occupations = useOccupations();
  const today = useToday();
  const recurringSchedules = useRecurringSchedules();

  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [filter, setFilter] = useState<"ALL" | BookingStatus>("ALL");

  const [editingBooking, setEditingBooking] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [commentAction, setCommentAction] = useState<
    "REJECTED" | "REVISION"
  >("REJECTED");

  const [roomForm, setRoomForm] = useState<RoomForm>(emptyRoomForm);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomError, setRoomError] = useState("");

  const [buildingForm, setBuildingForm] =
    useState<BuildingForm>(emptyBuildingForm);
  const [editingBuildingId, setEditingBuildingId] =
    useState<string | null>(null);
  const [buildingError, setBuildingError] = useState("");

  const [showRoomForm, setShowRoomForm] = useState(false);
  const [showBuildingForm, setShowBuildingForm] = useState(false);

  const [selectedBuilding, setSelectedBuilding] = useState("all");
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState("");

  const [sortBy, setSortBy] = useState<
    "newest" | "oldest" | "date" | "room"
  >("newest");

  const [recurringForm, setRecurringForm] =
    useState<RecurringForm>(emptyRecurringForm);
  const [editingRecurringId, setEditingRecurringId] =
    useState<number | null>(null);
  const [showRecurringForm, setShowRecurringForm] = useState(false);
  const [recurringError, setRecurringError] = useState("");
  const [recurringSaving, setRecurringSaving] = useState(false);

  const visibleBookings = useMemo(() => {
    if (isTeacher) {
      if (!teacherId) return [];

      return bookings.filter(
        (booking) => booking.teacherId === teacherId,
      );
    }

    return bookings;
  }, [bookings, isTeacher, teacherId]);

  const openRecurringForm = (schedule?: RecurringSchedule) => {
    setRecurringError("");
    setEditingRecurringId(schedule?.id ?? null);

    setRecurringForm(
      schedule
        ? {
            classroomId: schedule.classroomId,
            title: schedule.title,
            teacherName: schedule.teacherName ?? "",
            dayOfWeek: String(schedule.dayOfWeek),
            start: schedule.start,
            end: schedule.end,
            validFrom: schedule.validFrom,
            validUntil: schedule.validUntil ?? "",
          }
        : {
            ...emptyRecurringForm,
            classroomId: rooms[0]?.id ?? "",
          },
    );

    setShowRecurringForm(true);
  };

  const handleRecurringSave = async () => {
    setRecurringError("");

    if (!recurringForm.classroomId || !recurringForm.title.trim()) {
      setRecurringError("Заполните аудиторию и название занятия.");
      return;
    }

    if (recurringForm.end <= recurringForm.start) {
      setRecurringError("Время окончания должно быть позже начала.");
      return;
    }

    if (
      recurringForm.validUntil &&
      recurringForm.validUntil < recurringForm.validFrom
    ) {
      setRecurringError("Дата окончания не может быть раньше даты начала.");
      return;
    }

    setRecurringSaving(true);

    const data = {
      classroomId: recurringForm.classroomId,
      title: recurringForm.title.trim(),
      teacherName: recurringForm.teacherName.trim(),
      dayOfWeek: Number(recurringForm.dayOfWeek),
      start: recurringForm.start,
      end: recurringForm.end,
      validFrom: recurringForm.validFrom,
      validUntil: recurringForm.validUntil || undefined,
      active: editingRecurringId
        ? recurringSchedules.find(
            (item) => item.id === editingRecurringId,
          )?.active ?? true
        : true,
    };

    const result = editingRecurringId
      ? await updateRecurringSchedule(editingRecurringId, data)
      : await addRecurringSchedule(data);

    setRecurringSaving(false);

    if (!result.ok) {
      setRecurringError(result.message);
      return;
    }

    setShowRecurringForm(false);
    setEditingRecurringId(null);
    setRecurringForm(emptyRecurringForm);
  };

  const handleRecurringDelete = async (id: number) => {
    if (!window.confirm("Удалить это регулярное занятие?")) return;

    const result = await deleteRecurringSchedule(id);

    if (!result.ok) {
      setRecurringError(result.message);
    }
  };

  const handleRecurringToggle = async (schedule: RecurringSchedule) => {
    const result = await updateRecurringSchedule(schedule.id, {
      classroomId: schedule.classroomId,
      title: schedule.title,
      teacherName: schedule.teacherName,
      dayOfWeek: schedule.dayOfWeek,
      start: schedule.start,
      end: schedule.end,
      validFrom: schedule.validFrom,
      validUntil: schedule.validUntil,
      active: !schedule.active,
    });

    if (!result.ok) {
      setRecurringError(result.message);
    }
  };

  const filteredBookings = useMemo(() => {
    let result = [...visibleBookings];

    if (filter !== "ALL") {
      result = result.filter(
        (booking) => booking.status === filter,
      );
    }

    if (selectedDate) {
      result = result.filter(
        (booking) => booking.date === selectedDate,
      );
    }

    if (selectedRoomIds.length > 0) {
      result = result.filter(
        (booking) =>
          booking.roomId !== undefined &&
          selectedRoomIds.includes(booking.roomId),
      );
    }

    if (sortBy === "newest") {
      result.sort((a, b) => b.id - a.id);
    }

    if (sortBy === "oldest") {
      result.sort((a, b) => a.id - b.id);
    }

    if (sortBy === "date") {
      result.sort((a, b) =>
        `${a.date} ${a.start}`.localeCompare(
          `${b.date} ${b.start}`,
        ),
      );
    }

    if (sortBy === "room") {
      result.sort((a, b) =>
        a.room.localeCompare(b.room, "ru", {
          numeric: true,
        }),
      );
    }

    return result;
  }, [
    visibleBookings,
    filter,
    selectedDate,
    selectedRoomIds,
    sortBy,
  ]);

  const pendingCount = visibleBookings.filter(
    (booking) =>
      booking.status === "PENDING" ||
      booking.status === "REVISION",
  ).length;

  const activeRooms = rooms.filter((room) => room.active).length;

  const totalCapacity = rooms.reduce(
    (sum, room) => sum + room.capacity,
    0,
  );

  const totalComputers = rooms.reduce(
    (sum, room) => sum + room.computerCount,
    0,
  );

  const todayOccupations = occupations.filter(
    (item) => item.date === today,
  );

  useEffect(() => {
    const now = new Date();

    bookings.forEach((booking) => {
      if (booking.status !== "REVISION") return;

      const bookingEnd = new Date(
        `${booking.date}T${booking.end}:00`,
      );

      if (
        !Number.isNaN(bookingEnd.getTime()) &&
        bookingEnd <= now
      ) {
        updateBookingStatus(
          booking.id,
          "CANCELLED",
          "Время бронирования прошло. Заявка автоматически отменена.",
        );
      }
    });
  }, [bookings]);

  function getBuildingName(buildingId: string) {
    return (
      buildings.find((building) => building.id === buildingId)?.name ||
      "Корпус не найден"
    );
  }

  function canManageBooking(id: number) {
    const booking = bookings.find((item) => item.id === id);

    if (!booking) return false;

    if (isAdmin) {
      return (
        booking.status === "PENDING" ||
        booking.status === "REVISION" ||
        booking.status === "APPROVED"
      );
    }

    if (!isTeacher || !teacherId) return false;

    return (
      booking.teacherId === teacherId &&
      (booking.status === "PENDING" ||
        booking.status === "REVISION")
    );
  }

  function changeStatus(
    id: number,
    status: BookingStatus,
    message?: string,
  ) {
    if (!canManageBooking(id)) {
      alert("У вас нет прав для изменения этой заявки.");
      return false;
    }

    const result = updateBookingStatus(id, status, message);

    if (!result.ok) {
      alert(
        result.conflicts.length > 0
          ? "Нельзя одобрить заявку: время пересекается с другим занятием или бронированием."
          : "Не удалось изменить статус заявки.",
      );

      return false;
    }

    return true;
  }

  function openComment(
    id: number,
    action: "REJECTED" | "REVISION",
  ) {
    if (!canManageBooking(id)) return;

    setEditingBooking(id);
    setComment("");
    setCommentAction(action);
  }

  function submitComment() {
    if (!comment.trim()) {
      alert("Напишите комментарий.");
      return;
    }

    if (editingBooking === null) return;

    const success = changeStatus(
      editingBooking,
      commentAction,
      comment.trim(),
    );

    if (success) {
      setEditingBooking(null);
      setComment("");
    }
  }

  function handleReset() {
    if (!isAdmin) return;

    if (
      confirm(
        "Все изменения аудиторий, корпусов и заявок будут потеряны. Продолжить?",
      )
    ) {
      resetDemoData();
      setShowRoomForm(false);
      setShowBuildingForm(false);
      setEditingRoomId(null);
      setEditingBuildingId(null);
    }
  }

  function openNewRoomForm() {
    if (!isAdmin) return;

    setEditingRoomId(null);
    setRoomForm({
      ...emptyRoomForm,
      buildingId: buildings[0]?.id || "",
    });
    setRoomError("");
    setShowRoomForm(true);
  }

  function openEditRoomForm(room: Classroom) {
    if (!isAdmin) return;

    setEditingRoomId(room.id);

    setRoomForm({
      number: room.number,
      name: room.name,
      buildingId: room.buildingId,
      floor: String(room.floor),
      capacity: String(room.capacity),
      type: room.type,
      equipment: room.equipment.join(", "),
      computerCount: String(room.computerCount),
    });

    setRoomError("");
    setShowRoomForm(true);
  }

  async function saveRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isAdmin) return;

    const floor = Number(roomForm.floor);
    const capacity = Number(roomForm.capacity);
    const computerCount = Number(roomForm.computerCount);

    if (
      !roomForm.number.trim() ||
      !roomForm.name.trim() ||
      !roomForm.buildingId ||
      !roomForm.type.trim()
    ) {
      setRoomError("Заполните все обязательные поля.");
      return;
    }

    if (
      !Number.isInteger(floor) ||
      !Number.isInteger(capacity) ||
      !Number.isInteger(computerCount) ||
      floor < 1 ||
      capacity < 1 ||
      computerCount < 0
    ) {
      setRoomError(
        "Проверьте этаж, вместимость и количество компьютеров.",
      );
      return;
    }

    const building = buildings.find(
      (item) => item.id === roomForm.buildingId,
    );

    if (!building || floor > building.floors) {
      setRoomError("Выбранный этаж не существует в этом корпусе.");
      return;
    }

    const equipment = roomForm.equipment
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const roomData = {
      name: roomForm.name.trim(),
      buildingId: roomForm.buildingId,
      floor,
      capacity,
      type: roomForm.type.trim(),
      equipment,
      computerCount,
    };

    if (editingRoomId) {
      const result = await updateRoom(editingRoomId, roomData);

      if (!result.ok) {
        setRoomError(
          result.message || "Не удалось изменить аудиторию.",
        );
        return;
      }
    } else {
      const result = await addRoom({
        ...roomData,
        number: roomForm.number.trim(),
        active: true,
      });

      if (!result.ok) {
        setRoomError(
          result.message || "Не удалось добавить аудиторию.",
        );
        return;
      }
    }

    setShowRoomForm(false);
    setEditingRoomId(null);
    setRoomForm(emptyRoomForm);
    setRoomError("");
  }

  async function handleDeleteRoom(room: Classroom) {
    if (!isAdmin) return;

    if (
      !confirm(
        `Удалить аудиторию №${room.number} из корпуса ${getBuildingName(room.buildingId)}?`,
      )
    ) {
      return;
    }

    const result = await deleteRoom(room.id);

    if (!result.ok) {
      alert(result.message || "Не удалось удалить аудиторию.");
    }
  }

  function openNewBuildingForm() {
    if (!isAdmin) return;

    setEditingBuildingId(null);
    setBuildingForm(emptyBuildingForm);
    setBuildingError("");
    setShowBuildingForm(true);
  }

  function openEditBuildingForm(building: Building) {
    if (!isAdmin) return;

    setEditingBuildingId(building.id);

    setBuildingForm({
      name: building.name,
      floors: String(building.floors),
      address: building.address,
    });

    setBuildingError("");
    setShowBuildingForm(true);
  }

  async function saveBuilding(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isAdmin) return;

    const floors = Number(buildingForm.floors);

    if (!buildingForm.name.trim()) {
      setBuildingError("Укажите название корпуса.");
      return;
    }

    if (!Number.isInteger(floors) || floors < 1) {
      setBuildingError(
        "Количество этажей должно быть положительным числом.",
      );
      return;
    }

    const buildingData = {
      name: buildingForm.name.trim(),
      floors,
      address: buildingForm.address.trim(),
    };

    const result = editingBuildingId
      ? await updateBuilding(editingBuildingId, buildingData)
      : await addBuilding(buildingData);

    if (!result.ok) {
      setBuildingError(
        result.message || "Не удалось сохранить корпус.",
      );
      return;
    }

    setShowBuildingForm(false);
    setEditingBuildingId(null);
    setBuildingForm(emptyBuildingForm);
    setBuildingError("");
  }

  async function handleDeleteBuilding(building: Building) {
    if (!isAdmin) return;

    if (!confirm(`Удалить ${building.name}?`)) {
      return;
    }

    const result = await deleteBuilding(building.id);

    if (!result.ok) {
      alert(result.message || "Не удалось удалить корпус.");
    }
  }

  async function handleToggleRoom(roomId: string) {
    if (!isAdmin) return;

    const result = await toggleRoomActive(roomId);
    if (!result.ok) alert(result.message || "Не удалось изменить аудиторию.");
  }

  const visibleRooms = rooms.filter(
    (room) =>
      selectedBuilding === "all" ||
      room.buildingId === selectedBuilding,
  );

  return (
    <div className={["requests", "rooms", "buildings"].includes(activeTab) ? "mx-auto w-full max-w-7xl space-y-8" : "space-y-8"}>
      {standalone && (
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          ← Назад к панели администратора
        </Link>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_8px_30px_rgba(15,23,42,0.07)]">
            <p className="text-xs text-slate-500">
              {isTeacher ? "Мои заявки" : "Всего заявок"}
            </p>
            <p className="mt-1 text-2xl font-bold">
              {visibleBookings.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_8px_30px_rgba(15,23,42,0.07)]">
            <p className="text-xs text-slate-500">На рассмотрении</p>
            <p className="mt-1 text-2xl font-bold">
              {pendingCount}
            </p>
          </div>

          {isAdmin && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_8px_30px_rgba(15,23,42,0.07)]">
              <p className="text-xs text-slate-500">
                Активные аудитории
              </p>
              <p className="mt-1 text-2xl font-bold">
                {activeRooms} / {rooms.length}
              </p>
            </div>
          )}
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Сбросить демо-данные
          </button>
        )}
      </div>

      {isAdmin && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <p className="text-xs text-slate-500">Корпуса</p>
            <p className="mt-1 text-2xl font-bold">
              {buildings.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <p className="text-xs text-slate-500">Общая вместимость</p>
            <p className="mt-1 text-2xl font-bold">
              {totalCapacity}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <p className="text-xs text-slate-500">
              Компьютеры во всех аудиториях
            </p>
            <p className="mt-1 text-2xl font-bold">
              {totalComputers}
            </p>
          </div>
        </div>
      )}

      {isTeacher && (
        <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-5 shadow-sm">
          <p className="text-sm font-medium text-blue-900">
            {selectedTeacher
              ? `Вы вошли как преподаватель: ${selectedTeacher.name}`
              : "Преподаватель не выбран"}
          </p>
          <p className="mt-1 text-xs text-blue-700">
            Здесь отображаются только заявки, назначенные выбранному преподавателю.
          </p>
        </div>
      )}

      {!standalone && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              activeTab === "requests"
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Заявки
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab("rooms")}
                className={`rounded-xl px-4 py-2 text-sm font-medium ${
                  activeTab === "rooms"
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Аудитории
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("buildings")}
                className={`rounded-xl px-4 py-2 text-sm font-medium ${
                  activeTab === "buildings"
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Корпуса
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("schedule")}
                className={`rounded-xl px-4 py-2 text-sm font-medium ${
                  activeTab === "schedule"
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Расписание
              </button>
            </>
          )}
        </div>
      )}

      {activeTab === "requests" && (
        <div className="w-full space-y-6">
          <div className="grid gap-5 rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/70 p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">

  <label className="text-sm">
    Статус заявки
    <select
      value={filter}
      onChange={(event) => setFilter(event.target.value as "ALL" | BookingStatus)}
      className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
    >
      <option value="ALL">Все статусы</option>
      <option value="PENDING">На рассмотрении</option>
      <option value="APPROVED">Одобренные</option>
      <option value="REVISION">На доработке</option>
      <option value="REJECTED">Отклонённые</option>
      <option value="CANCELLED">Отменённые</option>
    </select>
  </label>

  <label className="text-sm">
    Дата
    <input
      type="date"
      value={selectedDate}
      onChange={(event) => setSelectedDate(event.target.value)}
      className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
    />
  </label>

  <label className="text-sm">
    Корпус
    <select
      value={selectedBuilding}
      onChange={(event) => {
        setSelectedBuilding(event.target.value);
        setSelectedRoomIds([]);
      }}
      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700"
    >
      <option value="all">Все корпуса</option>
      {buildings.map((building) => (
        <option key={building.id} value={building.id}>
          {building.name}
        </option>
      ))}
    </select>
  </label>

  <label className="text-sm">
    Сортировка
    <select
      value={sortBy}
      onChange={(event) =>
        setSortBy(event.target.value as "newest" | "oldest" | "date" | "room")
      }
      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700"
    >
      <option value="newest">Сначала новые</option>
      <option value="oldest">Сначала старые</option>
      <option value="date">По дате и времени</option>
      <option value="room">По номеру аудитории</option>
    </select>
  </label>

  <label className="text-sm">
    Аудитория
    <select
      value={selectedRoomIds[0] ?? ""}
      onChange={(event) =>
        setSelectedRoomIds(event.target.value ? [event.target.value] : [])
      }
      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700"
    >
      <option value="">Все аудитории</option>
      {rooms
        .filter(
          (room) =>
            selectedBuilding === "all" ||
            room.buildingId === selectedBuilding,
        )
        .sort((a, b) =>
          a.number.localeCompare(b.number, "ru", { numeric: true }),
        )
        .map((room) => (
          <option key={room.id} value={room.id}>
            Аудитория {room.number} — {getBuildingName(room.buildingId)}
          </option>
        ))}
    </select>
  </label>

  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:col-span-2 lg:col-span-3 xl:col-span-5">
    <p className="text-xs text-slate-500">
      Найдено заявок: {filteredBookings.length}
    </p>
    <button
      type="button"
      onClick={() => {
        setFilter("ALL");
        setSelectedDate("");
        setSelectedBuilding("all");
        setSelectedRoomIds([]);
        setSortBy("newest");
      }}
      className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
    >
      Сбросить фильтры
    </button>
  </div>
</div><div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase tracking-wider text-white">
                <tr>
                  <th className="p-4">Заявитель</th>
                  <th className="p-4">Аудитория</th>
                  <th className="p-4">Дата и время</th>
                  <th className="p-4">Цель</th>
                  <th className="p-4">Статус</th>
                  <th className="p-4">Действия</th>
                  <th className="p-4">Преподаватель</th>
                </tr>
              </thead>

              <tbody>
                {filteredBookings.map((item) => {
                  const room = rooms.find(
                    (currentRoom) =>
                      currentRoom.id === item.roomId,
                  );

                  const canManage = canManageBooking(item.id);

                  return (
                    <tr
                      key={item.id}
                      className="border-t border-slate-100 transition-colors duration-150 hover:bg-blue-50/70"
                    >
                      <td className="p-4 font-semibold text-slate-900">
                        {item.requester}
                      </td>

                      <td className="p-4">
                        {item.room}

                        <p className="mt-1 text-xs text-slate-500">
                          {room
                            ? `${getBuildingName(room.buildingId)}, этаж ${room.floor}`
                            : item.buildingId
                              ? getBuildingName(item.buildingId)
                              : "Корпус не указан"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap p-4 font-medium text-slate-700">
                        {item.date}
                        <br />
                        {item.start}–{item.end}
                      </td>

                      <td className="max-w-xs p-4 text-slate-600">{item.purpose}</td>

                      <td className="p-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          item.status === "APPROVED"
                            ? "bg-green-100 text-green-700"
                            : item.status === "REJECTED"
                              ? "bg-red-100 text-red-700"
                              : item.status === "REVISION"
                                ? "bg-amber-100 text-amber-700"
                                : item.status === "CANCELLED"
                                  ? "bg-slate-100 text-slate-600"
                                  : "bg-blue-100 text-blue-700"
                        }`}>
                          {BOOKING_STATUS_META[item.status].label}
                        </span>

                        {item.comment && (
                          <p className="mt-1 max-w-48 text-xs text-slate-500">
                            {item.comment}
                          </p>
                        )}
                      </td>

                      <td className="p-4">
                        {canManage && item.status !== "APPROVED" ? (
                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                changeStatus(item.id, "APPROVED")
                              }
                              className="rounded-lg bg-green-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-green-700"
                            >
                              Одобрить
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openComment(item.id, "REVISION")
                              }
                              className="rounded-lg bg-amber-500 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-600"
                            >
                              На доработку
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openComment(item.id, "REJECTED")
                              }
                              className="rounded-lg bg-red-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700"
                            >
                              Отклонить
                            </button>
                          </div>
                        ) : canManage && isAdmin && item.status === "APPROVED" ? (
                          <button
                            type="button"
                            onClick={() => changeStatus(item.id, "CANCELLED")}
                            className="rounded-lg bg-red-600 px-3 py-2 text-xs text-white"
                          >
                            Отменить бронирование
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {isAdmin
                              ? "Просмотр"
                              : item.status === "APPROVED"
                                ? "Одобрена"
                                : item.status === "REJECTED"
                                  ? "Отклонена"
                                  : item.status === "CANCELLED"
                                    ? "Отменена"
                                    : "Обработана"}
                          </span>
                        )}
                      </td>

                      <td className="p-4">
                        {isAdmin ? (
                          <select
                            value={item.teacherId ?? ""}
                            onChange={(event) =>
                              updateBookingTeacher(item.id, event.target.value)
                            }
                            className="w-full min-w-36 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10"
                          >
                            <option value="">Не назначен</option>
                            {teachers.map((teacher) => (
                              <option key={teacher.id} value={teacher.id}>
                                {teacher.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          teachers.find(
                            (teacher) => teacher.id === item.teacherId,
                          )?.name ?? "Не назначен"
                        )}
                      </td>
                    </tr>
                  );
                })}

                {filteredBookings.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-8 text-center text-slate-400"
                    >
                      {isTeacher && !teacherId
                        ? "Сначала выберите преподавателя в боковом меню."
                        : "Заявок нет"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isAdmin && activeTab === "rooms" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/70 p-5 shadow-sm">
            <select
              value={selectedBuilding}
              onChange={(event) =>
                setSelectedBuilding(event.target.value)
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            >
              <option value="all">Все корпуса</option>

              {buildings.map((building) => (
                <option key={building.id} value={building.id}>
                  {building.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={openNewRoomForm}
              disabled={buildings.length === 0}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/25 disabled:opacity-50"
            >
              + Добавить аудиторию
            </button>
          </div>

          {showRoomForm && (
            <form
              onSubmit={saveRoom}
              className="space-y-5 rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/70 p-6 shadow-sm"
            >
              <h3 className="text-lg font-bold">
                {editingRoomId
                  ? "Редактирование аудитории"
                  : "Новая аудитория"}
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm">
                  Номер аудитории

                  <input
                    required
                    disabled={editingRoomId !== null}
                    value={roomForm.number}
                    onChange={(event) =>
                      setRoomForm({
                        ...roomForm,
                        number: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-100"
                  />
                </label>

                <label className="text-sm">
                  Название

                  <input
                    required
                    value={roomForm.name}
                    onChange={(event) =>
                      setRoomForm({
                        ...roomForm,
                        name: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </label>

                <label className="text-sm">
                  Корпус

                  <select
                    value={roomForm.buildingId}
                    disabled={editingRoomId !== null}
                    onChange={(event) =>
                      setRoomForm({
                        ...roomForm,
                        buildingId: event.target.value,
                        floor: "1",
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-100"
                  >
                    {buildings.map((building) => (
                      <option key={building.id} value={building.id}>
                        {building.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-sm">
                  Этаж

                  <select
                    value={roomForm.floor}
                    onChange={(event) =>
                      setRoomForm({
                        ...roomForm,
                        floor: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  >
                    {Array.from(
                      {
                        length:
                          buildings.find(
                            (item) =>
                              item.id === roomForm.buildingId,
                          )?.floors || 1,
                      },
                      (_, index) => index + 1,
                    ).map((floor) => (
                      <option key={floor} value={floor}>
                        {floor}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-sm">
                  Вместимость

                  <input
                    type="number"
                    min="1"
                    required
                    value={roomForm.capacity}
                    onChange={(event) =>
                      setRoomForm({
                        ...roomForm,
                        capacity: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </label>

                <label className="text-sm">
                  Тип аудитории

                  <input
                    required
                    value={roomForm.type}
                    onChange={(event) =>
                      setRoomForm({
                        ...roomForm,
                        type: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </label>

                <label className="text-sm">
                  Количество компьютеров

                  <input
                    type="number"
                    min="0"
                    required
                    value={roomForm.computerCount}
                    onChange={(event) =>
                      setRoomForm({
                        ...roomForm,
                        computerCount: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </label>

                <label className="text-sm sm:col-span-2">
                  Оборудование

                  <input
                    value={roomForm.equipment}
                    onChange={(event) =>
                      setRoomForm({
                        ...roomForm,
                        equipment: event.target.value,
                      })
                    }
                    placeholder="Проектор, Доска, Компьютеры"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />

                  <span className="mt-1 block text-xs text-slate-500">
                    Перечисляйте оборудование через запятую.
                  </span>
                </label>
              </div>

              {editingRoomId && (
                <p className="text-xs text-slate-500">
                  Номер и корпус нельзя изменить, чтобы не нарушить
                  связи с существующими занятиями и заявками.
                </p>
              )}

              {roomError && (
                <p className="text-sm text-red-600">{roomError}</p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-sm text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/25"
                >
                  Сохранить
                </button>

                <button
                  type="button"
                  onClick={() => setShowRoomForm(false)}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Отмена
                </button>
              </div>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleRooms.map((room) => (
              <div
                key={room.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-blue-200 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">
                    Аудитория {room.number}
                  </h3>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ring-current/10 ${
                      room.active
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {room.active ? "Активна" : "Отключена"}
                  </span>
                </div>

                <p className="mt-2 text-sm text-slate-500">
                  {room.name}
                </p>

                <div className="mt-3 space-y-1 text-sm text-slate-600">
                  <p>{getBuildingName(room.buildingId)}</p>
                  <p>Этаж: {room.floor}</p>
                  <p>Вместимость: {room.capacity}</p>
                  <p>Тип: {room.type}</p>
                  <p>Компьютеры: {room.computerCount}</p>
                  <p>
                    Оборудование:{" "}
                    {room.equipment.join(", ") || "Не указано"}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openEditRoomForm(room)}
                    className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100"
                  >
                    Изменить
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleRoom(room.id)}
                    className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100"
                  >
                    {room.active ? "Отключить" : "Включить"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteRoom(room)}
                    className="rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            ))}

            {visibleRooms.length === 0 && (
              <p className="text-sm text-slate-500">
                В выбранном корпусе пока нет аудиторий.
              </p>
            )}
          </div>
        </div>
      )}

      {isAdmin && activeTab === "buildings" && (
        <div className="space-y-6">
          <div className="flex justify-end rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/70 p-5 shadow-sm">
            <button
              type="button"
              onClick={openNewBuildingForm}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/25"
            >
              + Добавить корпус
            </button>
          </div>

          {showBuildingForm && (
            <form
              onSubmit={saveBuilding}
              className="space-y-5 rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/70 p-6 shadow-sm"
            >
              <h3 className="text-lg font-bold">
                {editingBuildingId
                  ? "Редактирование корпуса"
                  : "Новый корпус"}
              </h3>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-sm">
                  Название корпуса

                  <input
                    required
                    value={buildingForm.name}
                    onChange={(event) =>
                      setBuildingForm({
                        ...buildingForm,
                        name: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </label>

                <label className="text-sm">
                  Количество этажей

                  <input
                    type="number"
                    min="1"
                    required
                    value={buildingForm.floors}
                    onChange={(event) =>
                      setBuildingForm({
                        ...buildingForm,
                        floors: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </label>

                <label className="text-sm">
                  Адрес

                  <input
                    value={buildingForm.address}
                    onChange={(event) =>
                      setBuildingForm({
                        ...buildingForm,
                        address: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </label>
              </div>

              {buildingError && (
                <p className="text-sm text-red-600">
                  {buildingError}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-sm text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/25"
                >
                  Сохранить
                </button>

                <button
                  type="button"
                  onClick={() => setShowBuildingForm(false)}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Отмена
                </button>
              </div>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {buildings.map((building) => {
              const buildingRooms = rooms.filter(
                (room) => room.buildingId === building.id,
              );

              const activeBuildingRooms = buildingRooms.filter(
                (room) => room.active,
              );

              const capacity = buildingRooms.reduce(
                (sum, room) => sum + room.capacity,
                0,
              );

              const computers = buildingRooms.reduce(
                (sum, room) => sum + room.computerCount,
                0,
              );

              const occupiedToday = new Set(
                todayOccupations
                  .filter((item) =>
                    buildingRooms.some(
                      (room) => room.id === item.roomId,
                    ),
                  )
                  .map((item) => item.roomId),
              ).size;

              return (
                <div
                  key={building.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-blue-200 hover:shadow-md"
                >
                  <h3 className="text-xl font-bold">
                    {building.name}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {building.address || "Адрес не указан"}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                      <p className="text-xs text-slate-500">Этажи</p>
                      <p className="mt-1 text-xl font-bold">
                        {building.floors}
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                      <p className="text-xs text-slate-500">
                        Аудитории
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {buildingRooms.length}
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                      <p className="text-xs text-slate-500">Активные</p>
                      <p className="mt-1 text-xl font-bold">
                        {activeBuildingRooms.length}
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                      <p className="text-xs text-slate-500">
                        Вместимость
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {capacity}
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                      <p className="text-xs text-slate-500">
                        Компьютеры
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {computers}
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                      <p className="text-xs text-slate-500">
                        Заняты сегодня
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {occupiedToday}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditBuildingForm(building)}
                      className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100"
                    >
                      Изменить
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteBuilding(building)}
                      className="rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              );
            })}

            {buildings.length === 0 && (
              <p className="text-sm text-slate-500">
                Корпусов пока нет.
              </p>
            )}
          </div>
        </div>
      )}

      {isAdmin && activeTab === "schedule" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Регулярное расписание
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Управление постоянными занятиями в аудиториях.
              </p>
            </div>

            <button
              type="button"
              onClick={() => openRecurringForm()}
              disabled={rooms.length === 0}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-md shadow-blue-600/20 disabled:opacity-50"
            >
              + Добавить занятие
            </button>
          </div>

          {showRecurringForm && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleRecurringSave();
              }}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="text-lg font-bold">
                {editingRecurringId
                  ? "Редактирование занятия"
                  : "Новое регулярное занятие"}
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm">
                  Аудитория
                  <select
                    required
                    value={recurringForm.classroomId}
                    onChange={(event) =>
                      setRecurringForm({
                        ...recurringForm,
                        classroomId: event.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3"
                  >
                    <option value="">Выберите аудиторию</option>
                    {rooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.number} — {room.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-sm">
                  Название занятия
                  <input
                    required
                    value={recurringForm.title}
                    onChange={(event) =>
                      setRecurringForm({
                        ...recurringForm,
                        title: event.target.value,
                      })
                    }
                    placeholder="Например, Лекция по математике"
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3"
                  />
                </label>

                <label className="text-sm">
                  Преподаватель
                  <input
                    value={recurringForm.teacherName}
                    onChange={(event) =>
                      setRecurringForm({
                        ...recurringForm,
                        teacherName: event.target.value,
                      })
                    }
                    placeholder="ФИО преподавателя"
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3"
                  />
                </label>

                <label className="text-sm">
                  День недели
                  <select
                    value={recurringForm.dayOfWeek}
                    onChange={(event) =>
                      setRecurringForm({
                        ...recurringForm,
                        dayOfWeek: event.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3"
                  >
                    {weekdays.map((day, index) => (
                      <option key={index} value={index}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-sm">
                  <div>
  <label className="mb-1 block text-sm font-medium">
    Время пары
  </label>

  <select
    value={`${recurringForm.start}-${recurringForm.end}`}
    onChange={(e) => {
      const pair = lessonPairs.find(
        (item) => `${item.start}-${item.end}` === e.target.value,
      );

      if (pair) {
        setRecurringForm((prev) => ({
          ...prev,
          start: pair.start,
          end: pair.end,
        }));
      }
    }}
    className="w-full rounded-lg border px-3 py-2"
  >
    {lessonPairs.map((pair) => (
      <option
        key={pair.start}
        value={`${pair.start}-${pair.end}`}
      >
        {pair.label}
      </option>
    ))}
  </select>
</div>
                  <input
                    type="time"
                    required
                    value={recurringForm.end}
                    onChange={(event) =>
                      setRecurringForm({
                        ...recurringForm,
                        end: event.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3"
                  />
                </label>

                <label className="text-sm">
                  Действует с
                  <input
                    type="date"
                    required
                    value={recurringForm.validFrom}
                    onChange={(event) =>
                      setRecurringForm({
                        ...recurringForm,
                        validFrom: event.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3"
                  />
                </label>

                <label className="text-sm">
                  Действует до
                  <input
                    type="date"
                    value={recurringForm.validUntil}
                    onChange={(event) =>
                      setRecurringForm({
                        ...recurringForm,
                        validUntil: event.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3"
                  />
                  <span className="mt-1 block text-xs text-slate-500">
                    Оставьте пустым, если дата окончания не ограничена.
                  </span>
                </label>
              </div>

              {recurringError && (
                <p className="text-sm text-red-600">{recurringError}</p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={recurringSaving}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                >
                  {recurringSaving ? "Сохранение..." : "Сохранить"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowRecurringForm(false);
                    setEditingRecurringId(null);
                    setRecurringError("");
                  }}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm"
                >
                  Отмена
                </button>
              </div>
            </form>
          )}

          {recurringError && !showRecurringForm && (
            <p className="text-sm text-red-600">{recurringError}</p>
          )}

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Занятие</th>
                  <th className="p-4">Аудитория</th>
                  <th className="p-4">Преподаватель</th>
                  <th className="p-4">День</th>
                  <th className="p-4">Время</th>
                  <th className="p-4">Период</th>
                  <th className="p-4">Статус</th>
                  <th className="p-4">Действия</th>
                </tr>
              </thead>

              <tbody>
                {recurringSchedules.map((schedule) => {
                  const room = rooms.find(
                    (item) => item.id === schedule.classroomId,
                  );

                  return (
                    <tr
                      key={schedule.id}
                      className="border-t border-slate-100 hover:bg-slate-50"
                    >
                      <td className="p-4 font-medium">
                        {schedule.title}
                      </td>

                      <td className="p-4">
                        {room
                          ? `№ ${room.number}`
                          : "Аудитория не найдена"}
                      </td>

                      <td className="p-4">
                        {schedule.teacherName || "Не указан"}
                      </td>

                      <td className="p-4">
                        {weekdays[schedule.dayOfWeek] ?? "Не указан"}
                      </td>

                      <td className="p-4">
                        {schedule.start}–{schedule.end}
                      </td>

                      <td className="p-4">
                        {schedule.validFrom}
                        <br />
                        {schedule.validUntil || "Без ограничения"}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs ${
                            schedule.active
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {schedule.active ? "Активно" : "Отключено"}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => openRecurringForm(schedule)}
                            className="rounded-lg border px-3 py-2 text-xs hover:bg-slate-50"
                          >
                            Изменить
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void handleRecurringToggle(schedule)
                            }
                            className="rounded-lg border px-3 py-2 text-xs hover:bg-slate-50"
                          >
                            {schedule.active ? "Отключить" : "Включить"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void handleRecurringDelete(schedule.id)
                            }
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs text-red-600 hover:bg-red-50"
                          >
                            Удалить
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {recurringSchedules.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="p-8 text-center text-slate-400"
                    >
                      Регулярных занятий пока нет.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editingBooking !== null && (isTeacher || isAdmin) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl shadow-slate-950/20">
            <h3 className="text-lg font-bold">
              {commentAction === "REJECTED"
                ? "Причина отклонения"
                : "Комментарий для доработки"}
            </h3>

            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Напишите комментарий..."
              className="mt-4 min-h-32 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
            />

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Отмена
              </button>

              <button
                type="button"
                onClick={submitComment}
                className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/25"
              >
                Подтвердить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}