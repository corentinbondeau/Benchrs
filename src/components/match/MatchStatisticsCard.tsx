"use client";

import type { MatchStatisticsDisplay } from "@/types";

interface MatchStatisticsCardProps {
  stats: MatchStatisticsDisplay;
  compact?: boolean;
}

export function MatchStatisticsCard({ stats, compact = false }: MatchStatisticsCardProps) {
  // Section retirée : Statistiques des équipes, Classement et Dynamique - Derniers matchs
  return null;
}
