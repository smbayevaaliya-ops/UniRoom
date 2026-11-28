import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST() {
  const authClient = await createClient();

  const {
    data: { user },
  } = await authClient.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Необходима авторизация" },
      { status: 401 },
    );
  }

  const { data: profile } = await authClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Доступ запрещён" },
      { status: 403 },
    );
  }

  const supabase = createAdminClient();

  const { data: teachers, error } = await supabase
    .from("teachers")
    .select("id, full_name, profile_id")
    .order("id");

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 },
    );
  }

  const results = [];

  for (const teacher of teachers ?? []) {
    if (!teacher.profile_id) continue;

    const password = `${crypto.randomUUID()}Aa1!`;

    const { error: updateError } =
      await supabase.auth.admin.updateUserById(
        teacher.profile_id,
        { password },
      );

    if (updateError) {
      return NextResponse.json(
        {
          error: updateError.message,
          teacher: teacher.full_name,
        },
        { status: 500 },
      );
    }

    results.push({
      name: teacher.full_name,
      email: `${teacher.id.toLowerCase()}@uniroom.test`,
      password,
    });
  }

  return NextResponse.json({
    success: true,
    updated: results.length,
    teachers: results,
  });
}