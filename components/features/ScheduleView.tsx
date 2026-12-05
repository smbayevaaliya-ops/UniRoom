"use client";

import { useMemo, useState } from "react";

import {
  useBuildings,
  useOccupations,
  useRooms,
  useRecurringSchedules,
} from "@/lib/stores";
import {
  buildRecurringOccupations,
  type Occupation,
} from "@/lib/availability";
import { useRole } from "@/lib/role-store";
import { useToday } from "@/lib/use-today";
import { SearchableSelectField } from "@/components/ui/Field";

type CalendarMode = "month" | "week" | "day";
type MainMode = "calendar" | "list";
type SortMode = "date-asc" | "date-desc" | "time-asc" | "time-desc";

function formatDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseDate(value: string) {
  return new Date(`${value}T12:00:00`);
}

function addDays(value: Date, amount: number) {
  const result = new Date(value);
  result.setDate(result.getDate() + amount);
  return result;
}

function startOfWeek(value: Date) {
  const result = new Date(value);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  return result;
}

function getWeekdayDate(value: string) {
  const date = parseDate(value);

  if (date.getDay() === 6) return formatDate(addDays(date, 2));
  if (date.getDay() === 0) return formatDate(addDays(date, 1));

  return value;
}

function getWeekDates(value: Date) {
  const monday = startOfWeek(value);

  return Array.from({ length: 5 }, (_, index) =>
    formatDate(addDays(monday, index)),
  );
}

function getMonthDates(value: Date) {
  const first = new Date(value.getFullYear(), value.getMonth(), 1, 12);
  const last = new Date(value.getFullYear(), value.getMonth() + 1, 0, 12);
  const start = startOfWeek(first);
  const end = startOfWeek(last);

  return Array.from({ length: Math.round((end.getTime() - start.getTime()) / 86400000) / 7 * 5 + 5 }, (_, index) => {
    const week = Math.floor(index / 5);
    const weekday = index % 5;
    return formatDate(addDays(start, week * 7 + weekday));
  }).filter((date) => {
    const parsed = parseDate(date);
    return parsed <= last && parsed >= start;
  });
}

function formatDay(value: string) {
  return parseDate(value).toLocaleDateString("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatLongDate(value: string) {
  return parseDate(value).toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatMonth(value: Date) {
  return value.toLocaleDateString("ru-RU", {
    month: "long",
    year: "numeric",
  });
}

function roomDetails(
  roomId: string,
  rooms: ReturnType<typeof useRooms>,
  buildings: ReturnType<typeof useBuildings>,
) {
  const room = rooms.find((item) => item.id === roomId);

  if (!room) return "Аудитория не найдена";

  const building = buildings.find(
    (item) => item.id === room.buildingId,
  );

  return `${building?.name || "Корпус"} · ${room.floor} этаж · №${room.number}`;
}

function EventCard({
  item,
  rooms,
  buildings,
  role,
  compact = false,
}: {
  item: Occupation;
  rooms: ReturnType<typeof useRooms>;
  buildings: ReturnType<typeof useBuildings>;
  role: ReturnType<typeof useRole>;
  compact?: boolean;
}) {
  const lesson = item.kind === "LESSON";

  return (
    <div
      className={`rounded-lg border p-2 ${
        lesson
          ? "border-blue-200 bg-blue-50"
          : "border-emerald-200 bg-emerald-50"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-xs font-bold text-slate-800">
          {item.start}–{item.end}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            lesson
              ? "bg-blue-100 text-blue-700"
              : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {lesson ? "Занятие" : "Бронь"}
        </span>
      </div>

      <p className="mt-1 text-xs font-semibold text-slate-900">
        {item.title}
      </p>

      <p className="mt-1 text-[11px] text-slate-600">
        {roomDetails(item.roomId, rooms, buildings)}
      </p>

      {role !== "STUDENT" && (
        <p className="mt-1 text-[11px] text-slate-500">
          {item.group} · {item.owner}
        </p>
      )}
    </div>
  );
}

export default function ScheduleView() {
  const rooms = useRooms();
  const buildings = useBuildings();
  const role = useRole();
  const today = useToday();
  const recurringSchedules = useRecurringSchedules();
  const baseOccupations = useOccupations();

  const [selectedDate, setSelectedDate] = useState("");
  const [mainMode, setMainMode] = useState<MainMode>("calendar");
  const [calendarMode, setCalendarMode] = useState<CalendarMode>("week");
  const [buildingFilter, setBuildingFilter] = useState("all");
  const [roomFilter, setRoomFilter] = useState("all");
  const [sortMode, setSortMode] = useState<SortMode>("date-asc");

  const date = selectedDate || (today ? getWeekdayDate(today) : "2026-11-30");
  const selected = parseDate(date);

  const visibleDates = useMemo(() => {
    if (calendarMode === "day") return [date];
    if (calendarMode === "week") return getWeekDates(selected);
    return getMonthDates(selected);
  }, [calendarMode, date, selectedDate]);

  const allOccupations = useMemo(() => {
    const recurring = visibleDates.flatMap((day) =>
      buildRecurringOccupations(recurringSchedules, day),
    );

    const unique = new Map<string, Occupation>();

    [...baseOccupations, ...recurring].forEach((item) => {
      unique.set(`${item.id}-${item.date}`, item);
    });

    return Array.from(unique.values());
  }, [baseOccupations, recurringSchedules, visibleDates]);

  const filteredRooms = useMemo(
    () =>
      rooms.filter(
        (room) =>
          room.active !== false &&
          (buildingFilter === "all" ||
            room.buildingId === buildingFilter),
      ),
    [rooms, buildingFilter],
  );

  const filteredOccupations = useMemo(() => {
    return allOccupations
      .filter((item) => {
        if (!visibleDates.includes(item.date)) return false;

        const room = rooms.find(
          (currentRoom) => currentRoom.id === item.roomId,
        );

        if (!room) return false;

        if (
          buildingFilter !== "all" &&
          room.buildingId !== buildingFilter
        ) {
          return false;
        }

        if (roomFilter !== "all" && room.id !== roomFilter) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const dateComparison = a.date.localeCompare(b.date);
        if (dateComparison !== 0) return dateComparison;
        return a.start.localeCompare(b.start);
      });
  }, [allOccupations, visibleDates, rooms, buildingFilter, roomFilter]);

  const lessonCount = filteredOccupations.filter(
    (item) => item.kind === "LESSON",
  ).length;

  const bookingCount = filteredOccupations.filter(
    (item) => item.kind === "BOOKING",
  ).length;

  const hours = Array.from({ length: 12 }, (_, index) => index + 8);

  function changePeriod(direction: number) {
    if (calendarMode === "month") {
      const next = new Date(selected);
      next.setMonth(next.getMonth() + direction);
      setSelectedDate(getWeekdayDate(formatDate(next)));
      return;
    }

    if (calendarMode === "week") {
      setSelectedDate(formatDate(addDays(selected, direction * 7)));
      return;
    }

    const next = addDays(selected, direction);
    setSelectedDate(getWeekdayDate(formatDate(next)));
  }

  function goToday() {
    if (today) {
      setSelectedDate(getWeekdayDate(today));
    } else {
      setSelectedDate(formatDate(new Date()));
    }
  }

  function periodTitle() {
    if (calendarMode === "month") return formatMonth(selected);
    if (calendarMode === "day") return formatLongDate(date);

    const dates = getWeekDates(selected);
    return `${formatDay(dates[0]).toLowerCase()} — ${formatDay(dates[4]).toLowerCase()}`;
  }

  const sortedList = useMemo(() => {
    const result = [...filteredOccupations];

    result.sort((a, b) => {
      if (sortMode === "date-asc") {
        return a.date.localeCompare(b.date) || a.start.localeCompare(b.start);
      }
      if (sortMode === "date-desc") {
        return b.date.localeCompare(a.date) || a.start.localeCompare(b.start);
      }
      if (sortMode === "time-asc") {
        return a.start.localeCompare(b.start) || a.date.localeCompare(b.date);
      }
      return b.start.localeCompare(a.start) || a.date.localeCompare(b.date);
    });

    return result;
  }, [filteredOccupations, sortMode]);

  function renderEventList(day: string) {
    const items = filteredOccupations.filter((item) => item.date === day);

    if (items.length === 0) {
      return <p className="p-2 text-xs text-slate-300">Нет событий</p>;
    }

    return (
      <div className="space-y-2">
        {items.map((item) => (
          <EventCard
            key={`${item.id}-${item.date}`}
            item={item}
            rooms={rooms}
            buildings={buildings}
            role={role}
            compact
          />
        ))}
      </div>
    );
  }

  function renderTimeGrid(days: string[]) {
    return (
      <div className="overflow-x-auto">
        <div
          className="min-w-[720px]"
          style={{
            display: "grid",
            gridTemplateColumns: `76px repeat(${days.length}, minmax(0, 1fr))`,
          }}
        >
          <div className="border-b border-r bg-slate-50 p-3 text-xs font-semibold text-slate-500">
            Время
          </div>

          {days.map((day) => (
            <button
              type="button"
              key={day}
              onClick={() => {
                setSelectedDate(day);
                setCalendarMode("day");
              }}
              className={`border-b border-r p-3 text-left transition hover:bg-blue-50 ${
                day === date ? "bg-blue-50" : "bg-slate-50"
              }`}
            >
              <span className="block text-xs font-semibold capitalize text-slate-700">
                {formatDay(day)}
              </span>
            </button>
          ))}

          {hours.map((hour) => {
            const hourStart = `${String(hour).padStart(2, "0")}:00`;
            const hourEnd = `${String(hour + 1).padStart(2, "0")}:00`;

            return (
              <div key={hour} className="contents">
                <div className="min-h-28 border-b border-r bg-slate-50 p-3">
                  <span className="text-xs font-bold text-slate-500">
                    {hourStart}
                  </span>
                </div>

                {days.map((day) => {
                  const items = filteredOccupations.filter(
                    (item) =>
                      item.date === day &&
                      item.start >= hourStart &&
                      item.start < hourEnd,
                  );

                  return (
                    <div
                      key={`${day}-${hour}`}
                      className="min-h-28 space-y-2 border-b border-r p-2"
                    >
                      {items.length > 0 ? (
                        items.map((item) => (
                          <EventCard
                            key={`${item.id}-${item.date}`}
                            item={item}
                            rooms={rooms}
                            buildings={buildings}
                            role={role}
                            compact
                          />
                        ))
                      ) : (
                        <div className="h-full min-h-16" />
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[30px] bg-[#101d3a] px-6 py-8 text-white shadow-xl shadow-blue-950/10 sm:px-9 sm:py-10">
        <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Управление пространством
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Расписание аудиторий
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/75 sm:text-base">
              Следите за занятостью помещений, занятиями и бронированиями в удобном календарном представлении.
            </p>

            <p className="mt-3 text-xs font-medium text-blue-200">
              Рабочие дни: понедельник — пятница
            </p>
          </div>

          <button
            type="button"
            onClick={goToday}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#17264a] shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50"
          >
            ↻ Сегодня
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              Расписание
            </p>
            <h2 className="mt-1 text-xl font-bold capitalize text-slate-900 sm:text-2xl">
              {mainMode === "calendar" ? periodTitle() : "Список событий"}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMainMode("calendar")}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                mainMode === "calendar"
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              Календарь
            </button>
            <button
              type="button"
              onClick={() => setMainMode("list")}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                mainMode === "list"
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              Список
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          {mainMode === "calendar" ? (
            <div className="flex flex-wrap gap-2">
              {(["month", "week", "day"] as CalendarMode[]).map((mode) => (
                <button
                  type="button"
                  key={mode}
                  onClick={() => setCalendarMode(mode)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                    calendarMode === mode
                      ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {mode === "month" ? "Месяц" : mode === "week" ? "Неделя" : "День"}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm font-medium text-slate-500">
              {periodTitle()}
            </p>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => changePeriod(-1)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-lg text-slate-600 hover:bg-slate-50"
              aria-label="Предыдущий период"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goToday}
              className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Сегодня
            </button>
            <button
              type="button"
              onClick={() => changePeriod(1)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-lg text-slate-600 hover:bg-slate-50"
              aria-label="Следующий период"
            >
              ›
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {mainMode === "list" ? (
            sortedList.length === 0 ? (
              <div className="px-6 py-16 text-center text-sm text-slate-500">
                За выбранный период событий нет.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-4">Дата</th>
                      <th className="px-4 py-4">Время</th>
                      <th className="px-4 py-4">Событие</th>
                      <th className="px-4 py-4">Аудитория</th>
                      <th className="px-4 py-4">Преподаватель / заявитель</th>
                      <th className="px-4 py-4">Тип</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedList.map((item) => (
                      <tr key={`${item.id}-${item.date}`} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-700">
                          {formatDay(item.date)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-slate-700">
                          {item.start}–{item.end}
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm font-semibold text-slate-900">
                            {item.title}
                          </p>
                          {role !== "STUDENT" && (
                            <p className="mt-1 text-xs text-slate-500">
                              {item.group}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">
                          {roomDetails(item.roomId, rooms, buildings)}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">
                          {role === "STUDENT" ? "—" : item.owner}
                        </td>
                        <td className="px-4 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            item.kind === "LESSON"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}>
                            {item.kind === "LESSON" ? "Занятие" : "Бронирование"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : calendarMode === "month" ? (
            <div className="p-3 sm:p-5">
              <div className="mb-2 grid grid-cols-5 gap-2">
                {["Пн", "Вт", "Ср", "Чт", "Пт"].map((day) => (
                  <div key={day} className="p-2 text-center text-xs font-bold text-slate-500">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-5 gap-2">
                {visibleDates.map((day) => {
                  const outsideMonth =
                    parseDate(day).getMonth() !== selected.getMonth();

                  const items = filteredOccupations.filter(
                    (item) => item.date === day,
                  );

                  return (
                    <button
                      type="button"
                      key={day}
                      onClick={() => {
                        setSelectedDate(day);
                        setCalendarMode("day");
                      }}
                      className={`min-h-28 rounded-xl border p-2 text-left transition hover:border-blue-300 hover:bg-blue-50 sm:min-h-36 ${
                        day === date
                          ? "border-blue-300 bg-blue-50"
                          : "border-slate-100 bg-white"
                      } ${outsideMonth ? "opacity-50" : ""}`}
                    >
                      <span className="text-xs font-bold text-slate-700">
                        {parseDate(day).getDate()}
                      </span>
                      <div className="mt-2 space-y-1">
                        {items.slice(0, 3).map((item) => (
                          <div
                            key={`${item.id}-${item.date}`}
                            className={`truncate rounded px-1.5 py-1 text-[10px] font-medium ${
                              item.kind === "LESSON"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {item.start} {item.title}
                          </div>
                        ))}
                        {items.length > 3 && (
                          <p className="text-[10px] font-semibold text-slate-500">
                            + ещё {items.length - 3}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            renderTimeGrid(
              calendarMode === "day" ? [date] : getWeekDates(selected),
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <span className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span className="h-3 w-3 rounded bg-blue-500" />
            Учебное занятие
          </span>
          <span className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span className="h-3 w-3 rounded bg-emerald-500" />
            Бронирование
          </span>
        </div>
      </section>
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="font-semibold text-slate-900">Параметры расписания</h2>
          <p className="mt-1 text-xs text-slate-400">
            Выберите дату и нужные помещения
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Дата
            </label>
            <input
              type="date"
              value={date}
              onChange={(event) => {
                if (event.target.value) {
                  setSelectedDate(getWeekdayDate(event.target.value));
                }
              }}
              className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-400 focus:bg-white"
            />
          </div>

          <SearchableSelectField
              label="Корпус"
              value={buildingFilter}
              options={[
                { value: "all", label: "Все корпуса" },
                ...buildings.map((building) => ({
                  value: building.id,
                  label: building.name,
                })),
              ]}
              onChange={(value) => {
                setBuildingFilter(value);
                setRoomFilter("all");
              }}
              placeholder="Выберите корпус"
              searchPlaceholder="Поиск по названию корпуса..."
              emptyMessage="Корпуса не найдены"
            />

          <SearchableSelectField
              label="Аудитория"
              value={roomFilter}
              options={[
                { value: "all", label: "Все аудитории" },
                ...filteredRooms.map((room) => {
                  const building = buildings.find(
                    (item) => item.id === room.buildingId,
                  );

                  return {
                    value: room.id,
                    label: `${building?.name || "Корпус"} · №${room.number}`,
                  };
                }),
              ]}
              onChange={setRoomFilter}
              placeholder="Выберите аудиторию"
              searchPlaceholder="Поиск по номеру аудитории..."
              emptyMessage="Аудитории не найдены"
            />
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              goToday();
              setBuildingFilter("all");
              setRoomFilter("all");
            }}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            Сбросить фильтры
          </button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Всего событий</p>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {filteredOccupations.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">За выбранный период</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Учебные занятия</p>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {lessonCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">Занятость по расписанию</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Бронирования</p>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {bookingCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">Подтверждённые события</p>
        </div>
      </section>

    </div>
  );
}





