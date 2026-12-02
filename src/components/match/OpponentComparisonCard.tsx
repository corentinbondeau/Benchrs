"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Shield, Zap, TrendingUp } from "lucide-react";
import { useMemo } from "react";

export interface OpponentComparison {
  name: string;
  formation?: string;
  recentForm?: "excellent" | "good" | "average" | "poor";
  keyStrengths?: string[];
  keyWeaknesses?: string[];
  topScorer?: string;
  topScorerGoals?: number;
  lastMatchResult?: "win" | "draw" | "loss";
  lastMatchScore?: string;
}

interface OpponentComparisonCardProps {
  opponent?: OpponentComparison | null;
  ourFormation?: string;
  loading?: boolean;
}

const formationBadgeColor = (formation?: string) => {
  if (!formation) return "secondary";
  if (formation.includes("4-3-3")) return "default";
  if (formation.includes("3-5-2")) return "outline";
  if (formation.includes("5-3-2")) return "outline";
  return "secondary";
};

const formBadgeColor = (form?: string) => {
  if (form === "excellent") return "default";
  if (form === "good") return "secondary";
  if (form === "average") return "outline";
  return "destructive";
};

const resultBadgeColor = (result?: string) => {
  if (result === "win") return "default";
  if (result === "draw") return "secondary";
  if (result === "loss") return "destructive";
  return "outline";
};

export function OpponentComparisonCard({
  opponent,
  ourFormation,
  loading,
}: OpponentComparisonCardProps) {
  const matchupInsight = useMemo(() => {
    if (!opponent?.formation || !ourFormation) return null;
    
    // Simplified matchup analysis
    const our = ourFormation.split("-").map(Number);
    const opp = opponent.formation.split("-").map(Number);
    
    // Count midfielders
    const ourMid = our[1] ?? 0;
    const oppMid = opp[1] ?? 0;
    
    if (ourMid > oppMid) return "Avantage milieu pour nous";
    if (ourMid < oppMid) return "Adversaire dominant au milieu";
    return "Équilibre au milieu";
  }, [opponent?.formation, ourFormation]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Adversaire</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-muted rounded w-3/4" />
            <div className="h-4 bg-muted rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!opponent) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Adversaire</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">Pas de données d'adversaire disponibles</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm">{opponent.name}</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {opponent.formation ? `Formation: ${opponent.formation}` : "Formation inconnue"}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Formation Comparison */}
        {ourFormation && opponent.formation && (
          <div className="flex items-center justify-between p-2 rounded-lg bg-muted text-sm">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-blue-500" />
              <span>{ourFormation}</span>
            </div>
            <span className="text-xs text-muted-foreground">vs</span>
            <div className="flex items-center gap-2">
              <span>{opponent.formation}</span>
              <Shield className="h-4 w-4 text-red-500" />
            </div>
          </div>
        )}

        {/* Matchup Insight */}
        {matchupInsight && (
          <p className="text-xs bg-blue-50 text-blue-900 p-2 rounded">
            💡 {matchupInsight}
          </p>
        )}

        {/* Recent Form */}
        {opponent.recentForm && (
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            <span className="text-xs">Forme récente:</span>
            <Badge variant={formBadgeColor(opponent.recentForm)} className="text-xs">
              {opponent.recentForm === "excellent"
                ? "Excellente"
                : opponent.recentForm === "good"
                  ? "Bonne"
                  : opponent.recentForm === "average"
                    ? "Moyenne"
                    : "Faible"}
            </Badge>
          </div>
        )}

        {/* Last Match */}
        {opponent.lastMatchResult && opponent.lastMatchScore && (
          <div className="text-xs">
            <p className="text-muted-foreground mb-1">Dernier match:</p>
            <div className="flex items-center gap-2">
              <span className="font-medium">{opponent.lastMatchScore}</span>
              <Badge variant={resultBadgeColor(opponent.lastMatchResult)} className="text-xs">
                {opponent.lastMatchResult === "win"
                  ? "Victoire"
                  : opponent.lastMatchResult === "draw"
                    ? "Nul"
                    : "Défaite"}
              </Badge>
            </div>
          </div>
        )}

        {/* Key Players */}
        {opponent.topScorer && (
          <div className="text-xs">
            <p className="text-muted-foreground mb-1">Buteur clé:</p>
            <p className="font-medium">
              {opponent.topScorer}
              {opponent.topScorerGoals && ` (${opponent.topScorerGoals} buts)`}
            </p>
          </div>
        )}

        {/* Strengths */}
        {opponent.keyStrengths && opponent.keyStrengths.length > 0 && (
          <div className="text-xs">
            <p className="text-muted-foreground mb-1">Points forts:</p>
            <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
              {opponent.keyStrengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Weaknesses */}
        {opponent.keyWeaknesses && opponent.keyWeaknesses.length > 0 && (
          <div className="text-xs">
            <p className="text-muted-foreground mb-1">Points faibles:</p>
            <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
              {opponent.keyWeaknesses.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
