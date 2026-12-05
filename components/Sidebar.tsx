"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/lib/types";

const navigation = [
  { name: "Главная", href: "/", icon: "home" },
  { name: "Аудитории", href: "/classrooms", icon: "rooms" },
  { name: "Расписание", href: "/schedule", icon: "schedule" },
  { name: "Бронирование", href: "/book", icon: "book" },
  { name: "Мои заявки", href: "/requests", icon: "requests" },
];

const roleNames: Record<UserRole, string> = {
  STUDENT: "Студент",
  TEACHER: "Преподаватель",
  ADMIN: "Администратор",
};


function NavigationIcon({
  name,
}: {
  name: string;
}) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  const paths: Record<string, React.ReactNode> = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9" /><path d="M9 20v-6h6v6" /></>,
    rooms: <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="8" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /><rect x="13" y="13" width="8" height="8" rx="1.5" /></>,
    schedule: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    book: <><path d="M12 5v14M5 12h14" /></>,
    requests: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>,
    admin: <><path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[19px] w-[19px]"
      {...common}
      aria-hidden="true"
    >
      {paths[name] ?? paths.home}
    </svg>
  );
}

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);

  const pathname = usePathname();
  const router = useRouter();

  const { user, profile, loading, signOut } = useAuth();

  if (pathname === "/login" || pathname === "/register") {
    return null;
  }

  const role = profile?.role ?? "STUDENT";

  const items = [
    ...navigation,
    ...(role === "TEACHER" || role === "ADMIN"
      ? [{ name: "Админ-панель", href: "/admin", icon: "admin" }]
      : []),
  ];

  const displayName =
    profile?.full_name || user?.email || "Пользователь";

  const initial = displayName.charAt(0).toUpperCase();

  async function handleSignOut() {
    await signOut();
    setIsOpen(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Закрыть меню" : "Открыть меню"}
        className={`fixed left-5 top-5 z-[70] flex h-12 w-12 items-center justify-center rounded-2xl border text-xl shadow-lg backdrop-blur-xl transition duration-300 ${
          isOpen
            ? "border-white/10 bg-[#172541] text-white"
            : "border-slate-200/80 bg-white/90 text-slate-800 hover:-translate-y-0.5 hover:shadow-xl"
        }`}
      >
        {isOpen ? "×" : "☰"}
      </button>

      <button
        aria-label="Закрыть меню"
        onClick={() => setIsOpen(false)}
        tabIndex={isOpen ? 0 : -1}
        className={`fixed inset-0 z-50 bg-[#071225]/50 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen
            ? "opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-[60] flex w-[300px] flex-col overflow-y-auto border-r border-white/10 bg-[#101a32] px-5 py-7 text-white shadow-[20px_0_60px_rgba(15,23,42,0.25)] transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-12 flex items-center gap-3 pl-14">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 to-blue-600 text-xl font-extrabold text-white shadow-lg shadow-blue-500/30">
            U
          </div>

          <div>
            <p className="text-xl font-bold tracking-tight">
              UniRoom
            </p>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              University workspace
            </p>
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between px-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Рабочее пространство
          </p>
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
        </div>

        <nav className="space-y-1.5">
          {items.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href + "/"));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`group relative flex items-center gap-3 overflow-hidden rounded-xl px-4 py-3.5 text-sm font-medium transition duration-200 ${
                  active
                    ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-950/30"
                    : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {active && (
                  <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-cyan-300" />
                )}

                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-lg transition ${
                    active
                      ? "bg-white/15 text-white"
                      : "bg-white/[0.05] text-slate-400 group-hover:bg-white/10 group-hover:text-cyan-300"
                  }`}
                >
                  <NavigationIcon name={item.icon} />
                </span>

                <span>{item.name}</span>

                {active && (
                  <span className="ml-auto text-sm text-blue-100">
                    ●
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-10 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Ваше пространство
          </p>

          <p className="mt-3 text-sm font-semibold text-white">
            Всё под контролем
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            Аудитории, расписание и заявки в одной системе.
          </p>


        </div>

        <div className="mt-auto pt-8">
          <div className="mb-3 flex items-center gap-2 px-2">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Аккаунт
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            {loading ? (
              <p className="text-sm text-slate-400">
                Загрузка аккаунта...
              </p>
            ) : user ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-300 to-blue-600 text-lg font-bold text-white">
                    {initial}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {displayName}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {roleNames[role]}
                    </p>
                  </div>
                </div>

                <Link
                  href="/profile"
                  onClick={() => setIsOpen(false)}
                  className="mt-4 block rounded-xl border border-white/10 px-3 py-2.5 text-center text-xs font-medium text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
                >
                  Мой профиль
                </Link>

                <button
                  onClick={handleSignOut}
                  className="mt-2 w-full rounded-xl border border-red-400/20 px-3 py-2.5 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
                >
                  Выйти из аккаунта
                </button>
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-400">
                  Вы не вошли в аккаунт.
                </p>

                <Link
                  href="/login"
                  onClick={() => setIsOpen(false)}
                  className="block rounded-xl bg-blue-600 px-3 py-2.5 text-center text-xs font-semibold text-white transition hover:bg-blue-500"
                >
                  Войти
                </Link>

                <Link
                  href="/register"
                  onClick={() => setIsOpen(false)}
                  className="block rounded-xl border border-white/10 px-3 py-2.5 text-center text-xs font-medium text-slate-300 transition hover:bg-white/[0.08]"
                >
                  Регистрация
                </Link>
              </div>
            )}
          </div>

          <p className="mt-5 text-center text-[10px] tracking-wider text-slate-600">
            UNIROOM ©️ 2026
          </p>
        </div>
      </aside>
    </>
  );
}
