"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import CreateTeachersButton from "./CreateTeachersButton";
import ResetTeacherPasswordsButton from "./ResetTeacherPasswordsButton";

export default function CreateTeachersPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();

  useEffect(() => {
    if (!loading && (!user || profile?.role !== "ADMIN")) {
      router.replace(user ? "/" : "/login");
    }
  }, [loading, user, profile, router]);

  if (loading || !user || profile?.role !== "ADMIN") {
    return <div className="p-8">Загрузка...</div>;
  }

  return (
    <main className="p-8">
      <h1 className="mb-4 text-2xl font-bold">
        Создание преподавателей
      </h1>

      <CreateTeachersButton />
      <ResetTeacherPasswordsButton />
    </main>
  );
}