"use client";

import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/lib/types";

export function useRole(): UserRole {
  const { profile } = useAuth();

  return profile?.role ?? "STUDENT";
}

export function useTeacherId(): string {
  const { profile } = useAuth();

  return profile?.teacher_id ?? "";
}
