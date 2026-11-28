"use client";

import { useState } from "react";

export default function ResetTeacherPasswordsButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  async function resetPasswords() {
    const confirmed = window.confirm(
      "Установить новые пароли всем преподавателям? Старые пароли перестанут работать.",
    );

    if (!confirmed) return;

    setLoading(true);
    setResult("");

    try {
      const response = await fetch(
        "/api/admin/reset-teacher-passwords",
        { method: "POST" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ошибка");
      }

      setResult(JSON.stringify(data, null, 2));
    } catch (error) {
      setResult(
        error instanceof Error
          ? error.message
          : "Неизвестная ошибка",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6">
      <button
        onClick={resetPasswords}
        disabled={loading}
        className="rounded-lg bg-green-600 px-5 py-3 text-white disabled:opacity-50"
      >
        {loading
          ? "Обновление паролей..."
          : "Сгенерировать пароли преподавателей"}
      </button>

      {result && (
        <pre className="mt-5 whitespace-pre-wrap rounded-lg bg-gray-100 p-4 text-sm text-black">
          {result}
        </pre>
      )}
    </div>
  );
}