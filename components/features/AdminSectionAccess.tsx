"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import AdminView from "@/components/features/AdminView";

type AdminTab = "requests" | "rooms" | "buildings";

type Props = {
  tab: AdminTab;
};

export default function AdminSectionAccess({ tab }: Props) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  const isRestricted =
    profile?.role === "TEACHER" &&
    (tab === "rooms" || tab === "buildings");

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (profile?.role === "STUDENT") {
      router.replace("/");
      return;
    }

    if (isRestricted) {
      router.replace("/admin");
    }
  }, [loading, user, profile, isRestricted, router]);

  if (loading || !user || !profile || profile.role === "STUDENT" || isRestricted) {
    return null;
  }

  return (
    <AdminView
      initialTab={tab}
      standalone
    />
  );
}
