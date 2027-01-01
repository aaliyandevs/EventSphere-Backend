import { useEffect, useState } from "react";
import api from "@/services/api";

export const selectStyle = "rounded-md border bg-background px-3 py-2 text-sm";

export default function useExhibitorBooths(id, expoId) {
  const [result, setResult] = useState(null);
  const [version, setVersion] = useState(0);
  const ownerId = id.toLowerCase();

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooths() {
      try {
        const { data } = await api.get(`/exhibitors/${id}/booths`, { signal: controller.signal });
        const { expos, booths, approvedExpoIds } = data.data;
        const options = expos.map(({ _id, title, status, floorPlan }) => ({ id: _id, title, status, floorPlan }));
        const rows = booths.map(({ _id, expo, boothNumber, size, status, assignedExhibitor, products, staff, position }) => {
          const owner = assignedExhibitor || {};
          return {
            id: _id, expo, boothNumber, size, status, position,
            zone: boothNumber.includes("-") ? boothNumber.split("-")[0] : "",
            ownerId: owner._id, ownerName: owner.companyName || owner.name || "",
            mine: owner._id === ownerId, products: products || [], staff: staff || [],
          };
        });
        setResult({ id, options, rows, approvedExpoIds });
      } catch (error) {
        if (controller.signal.aborted) return;
        const { data = {} } = error.response || {};
        setResult({ id, error: data.message || "Could not load booths." });
      }
    }

    loadBooths();
    return () => controller.abort();
  }, [id, ownerId, version]);

  const current = result && result.id === id ? result : {};
  const { options = [], rows = [], approvedExpoIds = [], error } = current;
  const expo = options.find((item) => item.id === expoId)
    || options.find((item) => rows.some((booth) => booth.mine && booth.expo === item.id))
    || options.find((item) => approvedExpoIds.includes(item.id))
    || options[0];

  return {
    expos: options, expo, error, loading: !current.options && !error,
    booths: expo ? rows.filter((booth) => booth.expo === expo.id) : [],
    canReserve: Boolean(expo && ["upcoming", "ongoing"].includes(expo.status) && approvedExpoIds.includes(expo.id)),
    refresh: () => setVersion((value) => value + 1),
  };
}
