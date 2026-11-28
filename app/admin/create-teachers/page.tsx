export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import CreateTeachersButton from "./CreateTeachersButton";
import ResetTeacherPasswordsButton from "./ResetTeacherPasswordsButton";

export default async function CreateTeachersPage() {

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "ADMIN") redirect("/");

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