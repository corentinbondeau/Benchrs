"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Shield, AlertCircle } from "lucide-react";
import type { MatchStatisticsDisplay, TeamStats, RecentMatch } from "@/types";

interface MatchStatisticsCardProps {
  stats: MatchStatisticsDisplay;
  compact?: boolean;
}

function getGoalDifference(stats: TeamStats): number {
  return stats.goals_for - stats.goals_against;
}

function getResultBadgeColor(result: "win" | "draw" | "loss") {
  if (result === "win") return "bg-green-100 text-green-700 border-green-200";
  if (result === "draw") return "bg-amber-100 text-amber-700 border-amber-200";
  return "bg-red-100 text-red-700 border-red-200";
}

function getResultLabel(result: "win" | "draw" | "loss") {
  if (result === "win") return "✅";
  if (result === "draw") return "⚽";
  return "❌";
}

function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", { month: "short", day: "numeric" });
  } catch {
    return dateString;
  }
}

/**
 * Affiche les statistiques d'une équipe (classement)
 */
function TeamStatsBlock({
  stats,
  label,
  isOurTeam = false,
}: {
  stats?: TeamStats;
  label: string;
  isOurTeam?: boolean;
}) {
  if (!stats) {
    return (
      <div
        className="space-y-1.5 p-3 rounded-lg"
        style={{
          backgroundColor: isOurTeam
            ? "var(--color-royal-light, rgba(30, 64, 175, 0.1))"
            : "rgba(239, 68, 68, 0.1)",
        }}
      >
        <p
          className="text-xs font-semibold"
          style={{
            color: isOurTeam ? "var(--color-royal, #1E40AF)" : "#dc2626",
          }}
        >
          {label}
        </p>
        <p className="text-xs text-muted-foreground">Classement non disponible</p>
      </div>
    );
  }

  const goalDiff = getGoalDifference(stats);
  const goalDiffColor =
    goalDiff > 0 ? "text-green-600" : goalDiff < 0 ? "text-red-600" : "text-muted-foreground";

  return (
    <div
      className="space-y-2 p-3 rounded-lg"
      style={{
        backgroundColor: isOurTeam
          ? "var(--color-royal-light, rgba(30, 64, 175, 0.1))"
          : "rgba(239, 68, 68, 0.1)",
      }}
    >
      <div>
        <p
          className="text-xs font-semibold"
          style={{
            color: isOurTeam ? "var(--color-royal, #1E40AF)" : "#dc2626",
          }}
        >
          {label}
        </p>
        {stats.rank && (
          <p className="text-xs text-muted-foreground">
            Rang : <span className="font-semibold">{stats.rank}</span>
          </p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <p className="text-muted-foreground">Points</p>
          <p className="font-bold text-sm">{stats.points}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Matchs</p>
          <p className="font-bold text-sm">{stats.played}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Buts</p>
          <p className={`font-bold text-sm ${goalDiffColor}`}>
            {stats.goals_for}-{stats.goals_against}
            <span className="text-xs"> ({goalDiff > 0 ? "+" : ""}{goalDiff})</span>
          </p>
        </div>
      </div>

      {stats.won !== undefined && stats.drawn !== undefined && stats.lost !== undefined && (
        <div className="text-xs text-muted-foreground pt-1 border-t border-current border-opacity-10">
          <span className="text-green-600">V:{stats.won}</span>
          {" • "}
          <span className="text-amber-600">N:{stats.drawn}</span>
          {" • "}
          <span className="text-red-600">D:{stats.lost}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Affiche l'historique des 5 derniers matchs d'une équipe
 */
function RecentMatchesBlock({
  matches,
  label,
}: {
  matches?: RecentMatch[];
  label: string;
}) {
  if (!matches || matches.length === 0) {
    return (
      <div className="space-y-1.5 p-3 rounded-lg bg-muted/50">
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">Pas d'historique disponible</p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 p-3 rounded-lg bg-muted/50">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <div className="space-y-1">
        {matches.map((match, idx) => (
          <div key={idx} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1 flex-1">
              <span className={`${getResultBadgeColor(match.result)} px-1.5 py-0.5 rounded`}>
                {getResultLabel(match.result)} {match.our_score}-{match.their_score}
              </span>
              <span className="text-muted-foreground truncate">
                vs {match.opponent.length > 15 ? `${match.opponent.substring(0, 12)}…` : match.opponent}
              </span>
            </div>
            <span className="text-muted-foreground text-xs whitespace-nowrap">
              {formatDate(match.date)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MatchStatisticsCard({ stats, compact = false }: MatchStatisticsCardProps) {
  if (stats.loading) {
    return (
      <Card>
        <CardContent className="py-6 flex items-center justify-center text-muted-foreground">
          <div className="animate-pulse">Chargement statistiques...</div>
        </CardContent>
      </Card>
    );
  }

  if (!stats.our_team && !stats.opponent) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-500" />
            Statistiques
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Statistiques non disponibles</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Shield className="h-4 w-4" />
          Statistiques des équipes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Classement */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Classement
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <TeamStatsBlock stats={stats.our_team} label="🔵 Notre équipe" isOurTeam />
            <TeamStatsBlock stats={stats.opponent} label="🔴 Adversaire" isOurTeam={false} />
          </div>
        </div>

        {/* Dynamique */}
        {!compact && (stats.our_recent_matches || stats.opponent_recent_matches) && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Dynamique - Derniers matchs
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <RecentMatchesBlock
                matches={stats.our_recent_matches}
                label="Notre équipe"
              />
              <RecentMatchesBlock
                matches={stats.opponent_recent_matches}
                label="Adversaire"
              />
            </div>
          </div>
        )}

        {/* Erreur ou info */}
        {stats.error && (
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
            <p className="text-xs text-amber-700">⚠️ {stats.error}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
