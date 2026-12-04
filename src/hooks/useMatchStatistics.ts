import { useCallback, useEffect, useState } from "react";
import { authFetch } from "@/lib/api-client";
import type { MatchStatisticsDisplay } from "@/types";

/**
 * Hook pour récupérer les statistiques des équipes pour un match
 * Utilise l'endpoint POST /api/matches/[id]/stats
 */
export function useMatchStatistics(eventId: string, teamId: string) {
  const [stats, setStats] = useState<MatchStatisticsDisplay>({
    loading: true,
    error: undefined,
  });

  const load = useCallback(async () => {
    if (!eventId || !teamId) {
      setStats({ loading: false });
      return;
    }

    try {
      setStats((prev) => ({ ...prev, loading: true }));

      const res = await authFetch("/api/matches/" + eventId + "/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, teamId }),
      });

      const data = (await res.json()) as MatchStatisticsDisplay;

      if (!res.ok) {
        setStats({
          loading: false,
          error: data.error ?? "Impossible de charger les statistiques",
        });
      } else {
        setStats({ ...data, loading: false });
      }
    } catch (err) {
      console.error("[useMatchStatistics] error:", err);
      setStats({
        loading: false,
        error: "Erreur lors du chargement des statistiques",
      });
    }
  }, [eventId, teamId]);

  useEffect(() => {
    load();
  }, [load]);

  return { stats, refetch: load };
}
