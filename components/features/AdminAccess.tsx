"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { PageContainer, PageHeader } from "@/components/ui/PageHeader";
import AdminView from "@/components/features/AdminView";
import AdminDashboard from "@/components/features/AdminDashboard";

export default function AdminAccess({
  initialSection = "",
}: {
  initialSection?: string;
}) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const [section, setSection] = useState(initialSection);


  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (profile && profile.role === "STUDENT") {
      router.replace("/");
    }
  }, [loading, user, profile, router]);

  if (loading || !user || !profile) {
    return (
      <PageContainer>
        <p className="text-sm text-slate-500">
          Проверка доступа...
        </p>
      </PageContainer>
    );
  }

  if (profile.role === "STUDENT") {
    return null;
  }

  const isAdmin = profile.role === "ADMIN";

  return (
    <PageContainer>
      <PageHeader
        title={
          isAdmin
            ? "Панель администратора"
            : "Заявки для рассмотрения"
        }
        description={
          isAdmin
            ? "Обзор системы и управление ресурсами университета."
            : "Просматривайте назначенные вам заявки и принимайте решения по бронированию."
        }
      />

      {isAdmin && section === "schedule" ? (
        <AdminView initialTab="schedule" />
      ) : isAdmin ? (
        <AdminDashboard />
      ) : (
        <AdminView />
      )}
    </PageContainer>
  );
}