"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Building, Classroom } from "@/lib/types";

export function useSupabaseCatalog() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [rooms, setRooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCatalog() {
      setLoading(true);
      setError("");

      const [buildingsResult, roomsResult] = await Promise.all([
        supabase.from("buildings").select("*").order("name"),
        supabase.from("classrooms").select("*").order("number"),
      ]);

      if (buildingsResult.error || roomsResult.error) {
        setError(
          buildingsResult.error?.message ||
            roomsResult.error?.message ||
            "Не удалось загрузить каталог",
        );
        setLoading(false);
        return;
      }

      setBuildings(
        (buildingsResult.data ?? []).map((item) => ({
          id: item.id,
          name: item.name,
          floors: item.floors,
          address: item.address ?? "",
        })),
      );

      setRooms(
        (roomsResult.data ?? []).map((item) => ({
          id: item.id,
          number: item.number,
          name: item.name,
          capacity: item.capacity,
          type: item.type ?? "",
          equipment: item.equipment ?? [],
          active: item.active,
          buildingId: item.building_id,
          floor: item.floor,
          computerCount: item.computer_count,
        })),
      );

      setLoading(false);
    }

    loadCatalog();
  }, []);

  return { buildings, rooms, loading, error };
}
