"use client";

import { useEffect, useState } from "react";
import { PageContainer, PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/lib/types";

const roleNames: Record<UserRole, string> = {
  STUDENT: "Студент",
  TEACHER: "Преподаватель",
  ADMIN: "Администратор",
};

export default function ProfilePage() {
  const { user, profile, loading, updateProfile } = useAuth();

  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const parts = (profile?.full_name || "").trim().split(/\s+/);
    setFirstName(parts[0] || "");
    setLastName(parts.slice(1).join(" "));
  }, [profile?.full_name]);

  if (loading) {
    return (
      <PageContainer>
        <PageHeader
          title="Мой профиль"
          description="Загрузка информации об аккаунте..."
        />
      </PageContainer>
    );
  }

  const role = profile?.role ?? "STUDENT";
  const roleName = roleNames[role];
  const displayName = profile?.full_name || user?.email || "Пользователь";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function handleSave() {
    if (!firstName.trim() || !lastName.trim()) {
      setError("Заполните имя и фамилию.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateProfile(`${firstName.trim()} ${lastName.trim()}`);
      setEditing(false);
      setSuccess("Профиль успешно обновлён.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Не удалось сохранить изменения.",
      );
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    const parts = (profile?.full_name || "").trim().split(/\s+/);
    setFirstName(parts[0] || "");
    setLastName(parts.slice(1).join(" "));
    setEditing(false);
    setError("");
    setSuccess("");
  }

  return (
    <PageContainer>
      <PageHeader
        title="Мой профиль"
        description="Информация о вашем аккаунте UniRoom."
      />

      <div className="grid max-w-4xl gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden rounded-3xl border-slate-200/80 bg-white p-0 shadow-sm lg:col-span-2">
          <div className="relative overflow-hidden bg-[#101d3a] px-6 py-8 text-white sm:px-8">
            <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />

            <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-gradient-to-br from-blue-400 to-indigo-600 text-3xl font-bold text-white shadow-xl shadow-blue-950/30">
                {initials || "U"}
              </div>

              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-blue-100">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Аккаунт UniRoom
                </div>

                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {displayName}
                </h2>

                <p className="mt-1 text-sm text-blue-100/75">{roleName}</p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Информация об аккаунте
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Основные данные вашего профиля.
                </p>
              </div>

              {!editing && (
                <button
                  onClick={() => {
                    setEditing(true);
                    setError("");
                    setSuccess("");
                  }}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Редактировать
                </button>
              )}
            </div>

            {success && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                {success}
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {editing ? (
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Имя
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Введите имя"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Фамилия
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Введите фамилию"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Сохранение..." : "Сохранить"}
                  </button>

                  <button
                    onClick={handleCancel}
                    disabled={saving}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Имя и фамилия
                    </p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {profile?.full_name || "Не указано"}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <span className="text-lg">👤</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Электронная почта
                    </p>
                    <p className="mt-1 truncate font-semibold text-slate-900">
                      {user?.email || "Не указана"}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                    <span className="text-lg">✉</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Роль аккаунта
                    </p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {roleName}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <span className="text-lg">♙</span>
                  </div>
                </div>

                {role === "TEACHER" && (
                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        ID преподавателя
                      </p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {profile?.teacher_id || "Не привязан"}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                      <span className="text-lg">▤</span>
                    </div>
                  </div>
                )}

                {role === "STUDENT" && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="font-semibold text-emerald-900">
                      Аккаунт студента активен
                    </p>
                    <p className="mt-1 text-sm leading-5 text-emerald-800">
                      Вы можете просматривать аудитории, расписание и отправлять заявки на бронирование.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="rounded-3xl border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-6 w-6"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  d="M12 3 4 7v5c0 5 3.4 8 8 9 4.6-1 8-4 8-9V7l-8-4Z"
                  strokeLinejoin="round"
                />
                <path
                  d="m9 12 2 2 4-4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <h3 className="mt-4 font-bold text-slate-900">
              Ваше пространство
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              UniRoom помогает управлять бронированием аудиторий
              и получать актуальную информацию о расписании.
            </p>
          </Card>

          <div className="rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              UniRoom
            </p>

            <p className="mt-3 text-lg font-bold leading-snug text-slate-900">
              Всё необходимое для удобного управления аудиториями.
            </p>

            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-blue-100">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-blue-600 to-indigo-500" />
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
