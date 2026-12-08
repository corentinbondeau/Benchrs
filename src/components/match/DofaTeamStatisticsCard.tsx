"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Shield, AlertCircle, Trophy, Target } from "lucide-react";
import type { TeamStats, RecentMatch } from "@/types";

interface DofaTeamStatisticsCardProps {
  teamName: string;
  stats?: TeamStats;
  recentMatches?: RecentMatch[];
  isOurTeam?: boolean;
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

export function DofaTeamStatisticsCard({
  teamName,
  stats,
  recentMatches,
  isOurTeam = false,
}: DofaTeamStatisticsCardProps) {
  if (!stats) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            {teamName}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">Aucune statistique disponible</p>
        </CardContent>
      </Card>
    );
  }

  const goalDiff = getGoalDifference(stats);
  const goalDiffColor =
    goalDiff > 0 ? "text-green-600 font-semibold" : goalDiff < 0 ? "text-red-600 font-semibold" : "text-muted-foreground";

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            {teamName}
          </CardTitle>
          {isOurTeam && <Badge variant="default">Notre équipe</Badge>}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Classement principal */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <p className="text-xs text-muted-foreground">Points</p>
            <p className="font-bold text-lg">{stats.points}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Matchs</p>
            <p className="font-bold text-lg">{stats.played}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Buts+/-</p>
            <p className={`font-bold text-lg ${goalDiffColor}`}>
              {goalDiff > 0 ? "+" : ""}{goalDiff}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Différence</p>
            <p className="text-xs text-muted-foreground">
              {stats.goals_for}-{stats.goals_against}
            </p>
          </div>
        </div>

        {/* V/N/D et buts */}
        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-muted/50">
          <div className="text-center">
            <p className="text-xs font-semibold text-green-600">Victoires</p>
            <p className="text-lg font-bold text-green-600">{stats.won}</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-semibold text-amber-600">Nuls</p>
            <p className="text-lg font-bold text-amber-600">{stats.drawn}</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-semibold text-red-600">Défaites</p>
            <p className="text-lg font-bold text-red-600">{stats.lost}</p>
          </div>
        </div>

        {/* Buts mis et pris */}
        <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700">
          <div>
            <div className="flex items-center gap-1 mb-1">
              <Target className="h-3.5 w-3.5 text-blue-600" />
              <p className="text-xs font-semibold text-blue-600">Buts mis</p>
            </div>
            <p className="text-xl font-bold text-blue-600">{stats.goals_for}</p>
          </div>
          <div>
            <div className="flex items-center gap-1 mb-1">
              <Shield className="h-3.5 w-3.5 text-orange-600" />
              <p className="text-xs font-semibold text-orange-600">Buts pris</p>
            </div>
            <p className="text-xl font-bold text-orange-600">{stats.goals_against}</p>
          </div>
        </div>

        {/* Dynamique - Derniers matchs */}
        {recentMatches && recentMatches.length > 0 && (
          <div className="space-y-2 pt-2 border-t">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <TrendingUp className="h-3.5 w-3.5 inline mr-1" />
              Dynamique — Derniers matchs
            </p>
            <div className="space-y-1">
              {recentMatches.map((match, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 text-xs p-2 rounded bg-muted/50 hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <span className={`${getResultBadgeColor(match.result)} px-1.5 py-0.5 rounded text-xs font-medium flex-shrink-0`}>
                      {getResultLabel(match.result)}
                    </span>
                    <span className="font-semibold flex-shrink-0">
                      {match.our_score}-{match.their_score}
                    </span>
                    <span className="text-muted-foreground truncate">
                      vs {match.opponent.length > 20 ? `${match.opponent.substring(0, 17)}…` : match.opponent}
                    </span>
                  </div>
                  <span className="text-muted-foreground text-xs whitespace-nowrap flex-shrink-0">
                    {formatDate(match.date)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
