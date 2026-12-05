"use client";

import { SearchableSelectField } from "@/components/ui/Field";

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
  const [requesterSearch, setRequesterSearch] = useState("");
  const [roomSearch, setRoomSearch] = useState("");
  const [purposeSearch, setPurposeSearch] = useState("");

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

  const [sortKey, setSortKey] = useState<
    "newest" | "requester" | "room" | "date" | "purpose" | "status"
  >("newest");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [notice, setNotice] = useState<{
    tone: "success" | "danger";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => {
      setNotice(null);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [notice]);

  const toggleBookingSort = (
    key: "requester" | "room" | "date" | "purpose" | "status",
  ) => {
    if (sortKey === key) {
      setSortDirection((current) => current === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const [recurringForm, setRecurringForm] =
    useState<RecurringForm>(emptyRecurringForm);
  const [editingRecurringId, setEditingRecurringId] =
    useState<number | null>(null);
  const [showRecurringForm, setShowRecurringForm] = useState(false);
  const [recurringError, setRecurringError] = useState("");
  const [recurringSaving, setRecurringSaving] = useState(false);
  const [showRecurringPreview, setShowRecurringPreview] = useState(false);
  const [selectedRecurringPairs, setSelectedRecurringPairs] = useState<string[]>([
    "10:00-10:50",
  ]);

  const recurringPreviewDates = useMemo(() => {
    if (!showRecurringPreview || !recurringForm.validFrom) return [];

    const dates: string[] = [];
    const current = new Date(`${recurringForm.validFrom}T12:00:00`);
    const end = recurringForm.validUntil
      ? new Date(`${recurringForm.validUntil}T12:00:00`)
      : new Date(current.getTime() + 365 * 24 * 60 * 60 * 1000);
    const targetDay = Number(recurringForm.dayOfWeek);

    while (current <= end && dates.length < 8) {
      if (current.getDay() === targetDay) {
        const year = current.getFullYear();
        const month = String(current.getMonth() + 1).padStart(2, "0");
        const day = String(current.getDate()).padStart(2, "0");
        dates.push(`${day}.${month}.${year}`);
      }

      current.setDate(current.getDate() + 1);
    }

    return dates;
  }, [
    showRecurringPreview,
    recurringForm.validFrom,
    recurringForm.validUntil,
    recurringForm.dayOfWeek,
  ]);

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
    setSelectedRecurringPairs(
      schedule
        ? [`${schedule.start}-${schedule.end}`]
        : ["10:00-10:50"],
    );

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
            classroomId: rooms.length === 1 ? rooms[0].id : "",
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

    if (selectedRecurringPairs.length === 0) {
      setRecurringError("Выберите хотя бы одну пару.");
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

    const active = editingRecurringId
      ? recurringSchedules.find(
          (item) => item.id === editingRecurringId,
        )?.active ?? true
      : true;

    const commonData = {
      classroomId: recurringForm.classroomId,
      title: recurringForm.title.trim(),
      teacherName: recurringForm.teacherName.trim(),
      dayOfWeek: Number(recurringForm.dayOfWeek),
      validFrom: recurringForm.validFrom,
      validUntil: recurringForm.validUntil || undefined,
      active,
    };

    const orderedPairs = lessonPairs.filter((pair) =>
      selectedRecurringPairs.includes(`${pair.start}-${pair.end}`),
    );

    for (let index = 0; index < orderedPairs.length; index++) {
      const pair = orderedPairs[index];

      const data = {
        ...commonData,
        start: pair.start,
        end: pair.end,
      };

      const existing = recurringSchedules.find(
        (item) =>
          item.id !== editingRecurringId &&
          item.classroomId === data.classroomId &&
          item.title === data.title &&
          (item.teacherName ?? "") === data.teacherName &&
          item.dayOfWeek === data.dayOfWeek &&
          item.start === data.start &&
          item.end === data.end &&
          item.validFrom === data.validFrom &&
          (item.validUntil ?? undefined) === data.validUntil,
      );

      if (existing) continue;

      const result =
        editingRecurringId !== null && index === 0
          ? await updateRecurringSchedule(editingRecurringId, data)
          : await addRecurringSchedule(data);

      if (!result.ok) {
        setRecurringSaving(false);
        setRecurringError(result.message);
        return;
      }
    }

    setRecurringSaving(false);
    setShowRecurringForm(false);
    setEditingRecurringId(null);
    setRecurringForm(emptyRecurringForm);
    setSelectedRecurringPairs(["10:00-10:50"]);
    setShowRecurringPreview(false);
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

    if (requesterSearch.trim()) {
      const query = requesterSearch.trim().toLocaleLowerCase("ru");
      result = result.filter((booking) =>
        booking.requester.toLocaleLowerCase("ru").includes(query),
      );
    }

    if (roomSearch.trim()) {
      const query = roomSearch.trim().toLocaleLowerCase("ru");
      result = result.filter((booking) =>
        booking.room.toLocaleLowerCase("ru").includes(query),
      );
    }

    if (purposeSearch.trim()) {
      const query = purposeSearch.trim().toLocaleLowerCase("ru");
      result = result.filter((booking) =>
        booking.purpose.toLocaleLowerCase("ru").includes(query),
      );
    }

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

    result.sort((a, b) => {
      let comparison = 0;

      switch (sortKey) {
        case "newest":
          comparison = a.id - b.id;
          break;
        case "requester":
          comparison = a.requester.localeCompare(b.requester, "ru");
          break;
        case "room":
          comparison = a.room.localeCompare(b.room, "ru", { numeric: true });
          break;
        case "date":
          comparison = `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);
          break;
        case "purpose":
          comparison = a.purpose.localeCompare(b.purpose, "ru");
          break;
        case "status":
          comparison = BOOKING_STATUS_META[a.status].label.localeCompare(
            BOOKING_STATUS_META[b.status].label, "ru",
          );
          break;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [
    visibleBookings,
    filter,
    selectedDate,
    selectedRoomIds,
    sortKey,
    sortDirection,
    teachers,
    requesterSearch,
    roomSearch,
    purposeSearch,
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

  async function changeStatus(
    id: number,
    status: BookingStatus,
    message?: string,
  ) {
    if (!canManageBooking(id)) {
      setNotice({ tone: "danger", message: "У вас нет прав для изменения этой заявки." });
      return false;
    }

    const result = await updateBookingStatus(id, status, message);

    if (!result.ok) {
      setNotice({
        tone: "danger",
        message:
          result.conflicts.length > 0
            ? "Нельзя одобрить заявку: время пересекается с другим занятием или бронированием."
            : result.message || "Не удалось изменить статус заявки.",
      });

      return false;
    }

    setNotice({ tone: "success", message: "Статус заявки успешно изменён." });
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

  async function submitComment() {
    if (!comment.trim()) {
      setNotice({ tone: "danger", message: "Напишите комментарий." });
      return;
    }

    if (editingBooking === null) return;

    const success = await changeStatus(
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
      buildingId: buildings.length === 1 ? buildings[0].id : "",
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
      setNotice({ tone: "danger", message: result.message || "Не удалось удалить аудиторию." });
    } else {
      setNotice({ tone: "success", message: "Аудитория успешно удалена." });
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
      setNotice({ tone: "danger", message: result.message || "Не удалось удалить корпус." });
    } else {
      setNotice({ tone: "success", message: "Корпус успешно удалён." });
    }
  }

  function handleToggleRoom(roomId: string) {
    if (!isAdmin) return;

    toggleRoomActive(roomId);
  }

  const visibleRooms = rooms.filter(
    (room) =>
      selectedBuilding === "all" ||
      room.buildingId === selectedBuilding,
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      {notice && (
        <div
          role={notice.tone === "danger" ? "alert" : "status"}
          className={`flex items-center gap-3 rounded-2xl border px-5 py-4 text-sm font-medium shadow-sm animate-in fade-in slide-in-from-top-2 duration-300 ${
            notice.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/70 text-lg">
            {notice.tone === "success" ? "✓" : "!"}
          </span>
          <span className="flex-1">{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Закрыть уведомление"
            className="rounded-lg px-2 py-1 text-lg opacity-60 transition hover:bg-black/5 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      {standalone && (
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          ← Назад к панели администратора
        </Link>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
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
        <div className="grid w-full max-w-5xl gap-3 sm:grid-cols-3">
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
        <div className="space-y-4">
          <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm font-medium text-slate-600">
              Поиск по заявителю
              <input
                type="search"
                value={requesterSearch}
                onChange={(event) => setRequesterSearch(event.target.value)}
                placeholder="Введите имя заявителя"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10"
              />
            </label>
            <label className="text-sm font-medium text-slate-600">
              Поиск по аудитории
              <input
                type="search"
                value={roomSearch}
                onChange={(event) => setRoomSearch(event.target.value)}
                placeholder="Например, 204"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10"
              />
            </label>
            <label className="text-sm font-medium text-slate-600">
              Поиск по цели
              <input
                type="search"
                value={purposeSearch}
                onChange={(event) => setPurposeSearch(event.target.value)}
                placeholder="Введите цель бронирования"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10"
              />
            </label>
            <div>
              <SearchableSelectField
                label="Статус заявки"
                value={filter}
                placeholder="Все статусы"
                searchPlaceholder="Поиск статуса..."
                options={[
                  { value: "ALL", label: "Все статусы" },
                  { value: "PENDING", label: "На рассмотрении" },
                  { value: "APPROVED", label: "Одобренные" },
                  { value: "REVISION", label: "На доработке" },
                  { value: "REJECTED", label: "Отклонённые" },
                  { value: "CANCELLED", label: "Отменённые" },
                ]}
                onChange={(value) =>
                  setFilter(value as "ALL" | BookingStatus)
                }
              />
            </div>

            <label className="text-sm">
              Дата

              <input
                type="date"
                value={selectedDate}
                onChange={(event) =>
                  setSelectedDate(event.target.value)
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10"
              />
            </label>

            <div>
              <SearchableSelectField
                label="Корпус и аудитории"
                value={selectedBuilding}
                placeholder="Все корпуса"
                searchPlaceholder="Поиск корпуса..."
                options={[
                  { value: "all", label: "Все корпуса" },
                  ...buildings.map((building) => ({
                    value: building.id,
                    label: building.name,
                  })),
                ]}
                onChange={(value) => {
                  setSelectedBuilding(value);
                  setSelectedRoomIds([]);
                }}
              />
            </div>

<div className="sm:col-span-2 lg:col-span-4">
              <div>
              <SearchableSelectField
                  label="Аудитория"
                  value={selectedRoomIds[0] ?? ""}
                  placeholder="Все аудитории"
                  searchPlaceholder="Поиск аудитории..."
                  options={[
                    { value: "", label: "Все аудитории" },
                    ...rooms
                      .filter(
                        (room) =>
                          selectedBuilding === "all" ||
                          room.buildingId === selectedBuilding,
                      )
                      .sort((a, b) =>
                        a.number.localeCompare(b.number, "ru", { numeric: true }),
                      )
                      .map((room) => ({
                        value: room.id,
                        label: room.number,
                      })),
                  ]}
                  onChange={(value) =>
                    setSelectedRoomIds(value ? [value] : [])
                  }
                />
            </div>
            </div>
            <div className="flex items-center justify-between sm:col-span-2 lg:col-span-4">
              <p className="text-xs text-slate-500">
                Найдено заявок: {filteredBookings.length}
              </p>

              <button
                type="button"
                onClick={() => {
                  setFilter("ALL");
                  setRequesterSearch("");
                  setRoomSearch("");
                  setPurposeSearch("");
                  setSelectedDate("");
                  setSelectedBuilding("all");
                  setSelectedRoomIds([]);
                  setSortKey("newest");
                  setSortDirection("desc");
                }}
                className="text-sm font-medium text-blue-600 hover:underline"
              >
                Сбросить фильтры
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-slate-500">
                <tr>
                  <th className="px-3 py-2"><button type="button" onClick={() => toggleBookingSort("requester")} className="font-semibold hover:text-slate-900">Заявитель {sortKey === "requester" ? (sortDirection === "asc" ? "↑" : "↓") : "↕"}</button></th>
                  <th className="px-3 py-2"><button type="button" onClick={() => toggleBookingSort("room")} className="font-semibold hover:text-slate-900">Аудитория {sortKey === "room" ? (sortDirection === "asc" ? "↑" : "↓") : "↕"}</button></th>
                  <th className="px-3 py-2"><button type="button" onClick={() => toggleBookingSort("date")} className="font-semibold hover:text-slate-900">Дата и время {sortKey === "date" ? (sortDirection === "asc" ? "↑" : "↓") : "↕"}</button></th>
                  <th className="px-3 py-2"><button type="button" onClick={() => toggleBookingSort("purpose")} className="font-semibold hover:text-slate-900">Цель {sortKey === "purpose" ? (sortDirection === "asc" ? "↑" : "↓") : "↕"}</button></th>
                  <th className="px-3 py-2"><button type="button" onClick={() => toggleBookingSort("status")} className="font-semibold hover:text-slate-900">Статус {sortKey === "status" ? (sortDirection === "asc" ? "↑" : "↓") : "↕"}</button></th>
                  <th className="px-3 py-2">Действия</th>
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
                      className="border-t border-slate-100 transition-colors hover:bg-slate-50/70"
                    >
                      <td className="p-4 font-medium">
                        {item.requester}
                      </td>

                      <td className="px-3 py-2">
                        {item.room}

                        <p className="mt-1 text-xs text-slate-500">
                          {room
                            ? `${getBuildingName(room.buildingId)}, этаж ${room.floor}`
                            : item.buildingId
                              ? getBuildingName(item.buildingId)
                              : "Корпус не указан"}
                        </p>
                      </td>

                      <td className="px-3 py-2">
                        {item.date}
                        <br />
                        {item.start}–{item.end}
                      </td>

                      <td className="px-3 py-2">{item.purpose}</td>

                      <td className="px-3 py-2">
                        <span className="font-medium">
                          {BOOKING_STATUS_META[item.status].label}
                        </span>

                        {item.comment && (
                          <p className="mt-1 max-w-48 text-xs text-slate-500">
                            {item.comment}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-2">
                        {canManage && item.status !== "APPROVED" ? (
                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void changeStatus(item.id, "APPROVED")
                              }
                              className="rounded-lg bg-green-600 px-3 py-2 text-xs text-white"
                            >
                              Одобрить
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openComment(item.id, "REVISION")
                              }
                              className="rounded-lg bg-amber-500 px-3 py-2 text-xs text-white"
                            >
                              На доработку
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openComment(item.id, "REJECTED")
                              }
                              className="rounded-lg bg-red-600 px-3 py-2 text-xs text-white"
                            >
                              Отклонить
                            </button>
                          </div>
                        ) : canManage && isAdmin && item.status === "APPROVED" ? (
                          <button
                            type="button"
                            onClick={() => void changeStatus(item.id, "CANCELLED")}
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
                    </tr>
                  );
                })}

                {filteredBookings.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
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
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchableSelectField
                label="Корпус и аудитории"
                value={selectedBuilding}
                placeholder="Все корпуса"
                searchPlaceholder="Поиск корпуса..."
                options={[
                  { value: "all", label: "Все корпуса" },
                  ...buildings.map((building) => ({
                    value: building.id,
                    label: building.name,
                  })),
                ]}
                onChange={(value) => {
                  setSelectedBuilding(value);
                  setSelectedRoomIds([]);
                }}
              />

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
              className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_24px_rgba(15,23,42,0.04)]"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3.5 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-100"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3.5 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </label>

                <SearchableSelectField
                  label="Корпус"
                  value={roomForm.buildingId}
                  disabled={editingRoomId !== null}
                  placeholder="Выберите корпус"
                  searchPlaceholder="Поиск корпуса..."
                  options={buildings.map((building) => ({
                    value: building.id,
                    label: building.name,
                  }))}
                  onChange={(value) =>
                    setRoomForm({
                      ...roomForm,
                      buildingId: value,
                      floor: "1",
                    })
                  }
                />

                <SearchableSelectField
                  label="Этаж"
                  value={roomForm.floor}
                  placeholder="Выберите этаж"
                  searchPlaceholder="Поиск этажа..."
                  options={Array.from(
                    {
                      length:
                        buildings.find(
                          (item) => item.id === roomForm.buildingId,
                        )?.floors || 1,
                    },
                    (_, index) => index + 1,
                  ).map((floor) => ({
                    value: String(floor),
                    label: String(floor),
                  }))}
                  onChange={(value) =>
                    setRoomForm({
                      ...roomForm,
                      floor: value,
                    })
                  }
                />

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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3.5 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3.5 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3.5 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3.5 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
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

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {visibleRooms.map((room) => (
              <div
                key={room.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_24px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">
                    Аудитория {room.number}
                  </h3>

                  <span
                    className={`rounded-full px-3 py-1 text-xs ${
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
                    className="rounded-xl border px-3 py-2 text-sm hover:bg-slate-50"
                  >
                    Изменить
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleRoom(room.id)}
                    className="rounded-xl border px-3 py-2 text-sm hover:bg-slate-50"
                  >
                    {room.active ? "Отключить" : "Включить"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteRoom(room)}
                    className="rounded-xl border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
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
        <div className="space-y-4">
          <div className="flex justify-end">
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
              className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_24px_rgba(15,23,42,0.04)]"
            >
              <h3 className="text-lg font-bold">
                {editingBuildingId
                  ? "Редактирование корпуса"
                  : "Новый корпус"}
              </h3>

              <div className="grid w-full max-w-5xl gap-3 sm:grid-cols-3">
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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3.5 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3.5 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3.5 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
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
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_24px_rgba(15,23,42,0.04)]"
                >
                  <h3 className="text-xl font-bold">
                    {building.name}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {building.address || "Адрес не указан"}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Этажи</p>
                      <p className="mt-1 text-xl font-bold">
                        {building.floors}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">
                        Аудитории
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {buildingRooms.length}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Активные</p>
                      <p className="mt-1 text-xl font-bold">
                        {activeBuildingRooms.length}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">
                        Вместимость
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {capacity}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">
                        Компьютеры
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {computers}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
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
                      className="rounded-xl border px-3 py-2 text-sm hover:bg-slate-50"
                    >
                      Изменить
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteBuilding(building)}
                      className="rounded-xl border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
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
                <SearchableSelectField
                  label="Аудитория"
                  value={recurringForm.classroomId}
                  placeholder="Выберите аудиторию"
                  searchPlaceholder="Поиск аудитории..."
                  options={[
                    { value: "", label: "Выберите аудиторию" },
                    ...rooms.map((room) => ({
                      value: room.id,
                      label: `${room.number} — ${room.name}`,
                    })),
                  ]}
                  onChange={(value) =>
                    setRecurringForm({
                      ...recurringForm,
                      classroomId: value,
                    })
                  }
                />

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

                <SearchableSelectField
                  label="День недели"
                  value={recurringForm.dayOfWeek}
                  placeholder="Выберите день"
                  searchPlaceholder="Поиск дня..."
                  options={weekdays.map((day, index) => ({
                    value: String(index),
                    label: day,
                  }))}
                  onChange={(value) =>
                    setRecurringForm({
                      ...recurringForm,
                      dayOfWeek: value,
                    })
                  }
                />

                <div className="text-sm">
                  <span className="mb-2 block font-medium">
                    Время пары
                  </span>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {lessonPairs.map((pair) => {
                      const value = `${pair.start}-${pair.end}`;
                      const selected = selectedRecurringPairs.includes(value);

                      return (
                        <label
                          key={value}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                            selected
                              ? "border-blue-500 bg-blue-50 text-blue-800"
                              : "border-slate-200 bg-white text-slate-700"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() =>
                              setSelectedRecurringPairs((current) =>
                                current.includes(value)
                                  ? current.filter((item) => item !== value)
                                  : [...current, value],
                              )
                            }
                            className="h-4 w-4"
                          />
                          <span>{pair.label}</span>
                        </label>
                      );
                    })}
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Можно выбрать несколько пар.
                  </p>
                </div>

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

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowRecurringPreview((value) => !value)}
                  className="rounded-xl border border-blue-200 px-5 py-2.5 text-sm font-medium text-blue-700"
                >
                  {showRecurringPreview ? "Скрыть предпросмотр" : "Предпросмотр расписания"}
                </button>
              </div>

              {showRecurringPreview && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <h4 className="font-semibold text-slate-900">
                    Предпросмотр регулярного расписания
                  </h4>
                  <p className="mt-1 text-sm text-slate-600">
                    {recurringForm.title || "Название занятия не указано"} ·{" "}
                    {weekdays[Number(recurringForm.dayOfWeek)]} ·{" "}
                    {selectedRecurringPairs
                      .map((value) => {
                        const pair = lessonPairs.find(
                          (item) => `${item.start}-${item.end}` === value,
                        );
                        return pair ? pair.label : "";
                      })
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <p className="text-sm text-slate-600">
                    Аудитория:{" "}
                    {rooms.find((room) => room.id === recurringForm.classroomId)?.number
                      ?? "Не выбрана"}
                  </p>

                  {recurringPreviewDates.length > 0 ? (
                    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                      {recurringPreviewDates.map((date) => (
                        <li
                          key={date}
                          className="rounded-lg bg-white px-3 py-2 text-sm text-slate-700"
                        >
                          {date} · {selectedRecurringPairs
                            .map((value) => {
                              const pair = lessonPairs.find(
                                (item) => `${item.start}-${item.end}` === value,
                              );
                              return pair ? `${pair.start}–${pair.end}` : "";
                            })
                            .filter(Boolean)
                            .join(", ")}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-slate-600">
                      На выбранный день нет дат в указанном периоде.
                    </p>
                  )}

                  <p className="mt-2 text-xs text-slate-500">
                    Это предварительный просмотр. Изменения ещё не сохранены.
                  </p>
                </div>
              )}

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
