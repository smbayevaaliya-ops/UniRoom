import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST() {
  // Проверка авторизации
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

  // Проверка роли администратора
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

  const teachers = [
    { id: "T001", full_name: "Александр Иванов" },
    { id: "T002", full_name: "Мария Смирнова" },
    { id: "T003", full_name: "Дмитрий Кузнецов" },
    { id: "T004", full_name: "Анна Попова" },
    { id: "T005", full_name: "Илья Соколов" },
    { id: "T006", full_name: "Екатерина Волкова" },
    { id: "T007", full_name: "Максим Новиков" },
    { id: "T008", full_name: "Ольга Морозова" },
    { id: "T009", full_name: "Артём Петров" },
    { id: "T010", full_name: "Дарья Фёдорова" },
  ];

  const results = [];
  const skipped = [];

  for (const teacher of teachers) {
    const email = `${teacher.id.toLowerCase()}@uniroom.test`;

    // Проверяем запись преподавателя
    const { data: teacherRow, error: teacherReadError } =
      await supabase
        .from("teachers")
        .select("id, profile_id")
        .eq("id", teacher.id)
        .single();

    if (teacherReadError || !teacherRow) {
      return NextResponse.json(
        {
          error: `Преподаватель ${teacher.id} не найден в таблице teachers`,
        },
        { status: 400 },
      );
    }

    // Уже привязанный аккаунт пропускаем
    if (teacherRow.profile_id) {
      skipped.push({
        name: teacher.full_name,
        reason: "Аккаунт уже привязан",
      });
      continue;
    }

    // Ищем ранее созданный аккаунт
    const { data: usersData, error: usersError } =
      await supabase.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });

    if (usersError) {
      return NextResponse.json(
        { error: usersError.message },
        { status: 500 },
      );
    }

    let existingUser = usersData.users.find(
      (item) => item.email?.toLowerCase() === email,
    );

    let userId: string;
    let password: string | null = null;

    if (existingUser) {
      userId = existingUser.id;
    } else {
      password = `${crypto.randomUUID()}Aa1!`;

      const { data, error } =
        await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: teacher.full_name,
          },
        });

      if (error) {
        return NextResponse.json(
          {
            error: error.message,
            teacher: teacher.id,
          },
          { status: 400 },
        );
      }

      userId = data.user.id;
    }

    // Создаём профиль преподавателя
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert({
        id: userId,
        full_name: teacher.full_name,
        role: "TEACHER",
      });

    if (profileError) {
      return NextResponse.json(
        { error: profileError.message },
        { status: 400 },
      );
    }

    // Привязываем аккаунт к преподавателю
    const { error: linkError } = await supabase
      .from("teachers")
      .update({ profile_id: userId })
      .eq("id", teacher.id)
      .is("profile_id", null);

    if (linkError) {
      return NextResponse.json(
        { error: linkError.message },
        { status: 400 },
      );
    }

    results.push({
      name: teacher.full_name,
      email,
      temporaryPassword: password,
      passwordAvailable: Boolean(password),
    });
  }

  return NextResponse.json({
    success: true,
    created: results,
    skipped,
    message: "Обработка преподавателей завершена",
  });
}