"use client";

import { useState } from "react";

export default function CreateTeachersButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  async function createTeachers() {
    setLoading(true);
    setResult("");

    try {
      const response = await fetch("/api/admin/create-teachers", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ошибка создания");
      }

      setResult(JSON.stringify(data, null, 2));
    } catch (error) {
      setResult(
        error instanceof Error ? error.message : "Неизвестная ошибка",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={createTeachers}
        disabled={loading}
        className="rounded-lg bg-blue-600 px-5 py-3 text-white disabled:opacity-50"
      >
        {loading ? "Создание..." : "Создать преподавателей"}
      </button>

      {result && (
        <pre className="mt-5 whitespace-pre-wrap rounded-lg bg-gray-100 p-4 text-sm">
          {result}
        </pre>
      )}
    </div>
  );
}