"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { Session, User } from "@supabase/supabase-js";
import type { UserRole } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";

type AuthProfile = {
  id: string;
  full_name: string;
  role: UserRole;
  teacher_id: string | null;
};

type AuthContextType = {
  user: User | null;
  session: Session | null;
  profile: AuthProfile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (fullName: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [supabase] = useState(() => createClient());

  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const requestId = useRef(0);

  const loadProfile = useCallback(
    async (userId: string): Promise<AuthProfile | null> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", userId)
        .single();

      if (error || !data) {
        console.error("Ошибка загрузки профиля:", error);
        return null;
      }

      let teacherId: string | null = null;

      if (data.role === "TEACHER") {
        const { data: teacher, error: teacherError } = await supabase
          .from("teachers")
          .select("id")
          .eq("profile_id", userId)
          .maybeSingle();

        if (teacherError) {
          console.error(
            "Ошибка загрузки данных преподавателя:",
            teacherError,
          );
        }

        teacherId = teacher?.id ?? null;
      }

      return {
        id: data.id,
        full_name: data.full_name,
        role: data.role as UserRole,
        teacher_id: teacherId,
      };
    },
    [supabase],
  );

  const refreshProfile = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setLoading(true);

    try {
      const {
        data: { user: currentUser },
        error,
      } = await supabase.auth.getUser();

      if (error) {
        throw error;
      }

      if (currentRequest !== requestId.current) return;

      setUser(currentUser);

      if (!currentUser) {
        setProfile(null);
        setSession(null);
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();

      if (currentRequest !== requestId.current) return;

      setSession(sessionData.session);

      const loadedProfile = await loadProfile(currentUser.id);

      if (currentRequest !== requestId.current) return;

      setProfile(loadedProfile);
    } catch (error) {
      console.error("Ошибка обновления авторизации:", error);

      if (currentRequest === requestId.current) {
        setProfile(null);
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [supabase, loadProfile]);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      const currentRequest = ++requestId.current;

      setLoading(true);

      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;
        if (!mounted || currentRequest !== requestId.current) return;

        const currentSession = data.session;
        const currentUser = currentSession?.user ?? null;

        setSession(currentSession);
        setUser(currentUser);

        if (currentUser) {
          const loadedProfile = await loadProfile(currentUser.id);

          if (!mounted || currentRequest !== requestId.current) return;

          setProfile(loadedProfile);
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error("Ошибка инициализации авторизации:", error);

        if (mounted && currentRequest === requestId.current) {
          setUser(null);
          setSession(null);
          setProfile(null);
        }
      } finally {
        if (mounted && currentRequest === requestId.current) {
          setLoading(false);
        }
      }
    }

    void initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;

      if (event === "INITIAL_SESSION") return;

      const currentRequest = ++requestId.current;

      setSession(newSession);
      setUser(newSession?.user ?? null);
      setProfile(null);

      if (!newSession) {
        setLoading(false);
        return;
      }

      setLoading(true);

      setTimeout(async () => {
        if (!mounted || currentRequest !== requestId.current) return;

        try {
          const loadedProfile = await loadProfile(newSession.user.id);

          if (!mounted || currentRequest !== requestId.current) return;

          setProfile(loadedProfile);
        } catch (error) {
          console.error("Ошибка загрузки профиля:", error);

          if (mounted && currentRequest === requestId.current) {
            setProfile(null);
          }
        } finally {
          if (mounted && currentRequest === requestId.current) {
            setLoading(false);
          }
        }
      }, 0);
    });

    return () => {
      mounted = false;
      requestId.current++;
      subscription.unsubscribe();
    };
  }, [supabase, loadProfile]);

  const updateProfile = useCallback(
    async (fullName: string) => {
      if (!user) {
        throw new Error("Пользователь не авторизован");
      }

      const trimmedName = fullName.trim();

      if (!trimmedName) {
        throw new Error("Введите имя и фамилию");
      }

      const { error } = await supabase
        .from("profiles")
        .update({ full_name: trimmedName })
        .eq("id", user.id);

      if (error) {
        console.error("Ошибка сохранения профиля:", error);
        throw error;
      }

      setProfile((currentProfile) =>
        currentProfile
          ? { ...currentProfile, full_name: trimmedName }
          : currentProfile,
      );
    },
    [supabase, user],
  );

  async function signOut() {
    setLoading(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      requestId.current++;

      setUser(null);
      setSession(null);
      setProfile(null);
    } catch (error) {
      console.error("Ошибка выхода из аккаунта:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        signOut,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}