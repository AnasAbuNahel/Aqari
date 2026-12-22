import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "./api";
import type { Agent, City } from "./types";

const CITY_STALE_MS = 600_000;
export const useCities = () => useQuery({ queryKey: ["cities"], queryFn: () => api<City[]>("/cities/"), staleTime: CITY_STALE_MS });

export function useBroker() {
  return useQuery({
    queryKey: ["broker"],
    queryFn: async () => {
      try {
        return await api<Omit<Agent, "id">>("/agent/profile/");
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
  });
}
