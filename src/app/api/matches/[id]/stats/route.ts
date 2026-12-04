import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getAuthUser,
  getUserTeamIds,
  forbidden,
  unauthorized,
} from "@/lib/api-auth";
import type { MatchStatisticsDisplay, TeamStats, RecentMatch } from "@/types";

interface StatsRequest {
  eventId: string;
  teamId: string;
}

/**
 * GET /api/matches/[id]/stats
 *
 * Récupère les statistiques des deux équipes (classement + dynamique récente)
 * pour l'affichage de préparation d'avant-match.
 *
 * Authentification : Équipe membre
 * Sortie : MatchStatisticsDisplay (stats classement + derniers matchs)
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Vérification authentification
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return unauthorized();
    }

    const { id: eventId } = await params;
    const body = (await req.json()) as Partial<StatsRequest>;

    if (!eventId || !body.teamId) {
      return NextResponse.json(
        { error: "eventId et teamId requis" },
        { status: 400 }
      );
    }

    // Vérifier que l'utilisateur est membre de l'équipe
    const userTeamIds = await getUserTeamIds(authUser.id);
    if (!userTeamIds.includes(body.teamId)) {
      return forbidden();
    }

    const supabase = createAdminClient();

    // Récupérer l'événement (pour trouver l'adversaire)
    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("*")
      .eq("id", eventId)
      .maybeSingle();

    if (eventError || !event) {
      return NextResponse.json(
        { error: "Événement non trouvé" },
        { status: 404 }
      );
    }

    // Récupérer les stats de notre équipe
    const ourTeamStats = await getTeamStats(supabase, body.teamId);
    const ourRecentMatches = await getRecentMatches(supabase, body.teamId);

    // Récupérer les stats de l'adversaire (si disponible)
    let opponentTeamStats: TeamStats | undefined;
    let opponentRecentMatches: RecentMatch[] | undefined;

    if (event.opponent) {
      const opponentData = await getOpponentStats(
        supabase,
        event.opponent,
        body.teamId
      );
      opponentTeamStats = opponentData.stats;
      opponentRecentMatches = opponentData.recentMatches;
    }

    const result: MatchStatisticsDisplay = {
      our_team: ourTeamStats,
      opponent: opponentTeamStats,
      our_recent_matches: ourRecentMatches,
      opponent_recent_matches: opponentRecentMatches,
      loading: false,
      error: !event.opponent ? "Adversaire non défini" : undefined,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("[stats] route error:", error);
    return NextResponse.json(
      { error: "Erreur interne" },
      { status: 500 }
    );
  }
}

/**
 * Récupère les statistiques d'une équipe en calculant à partir de ses matchs passés
 */
async function getTeamStats(
  supabase: ReturnType<typeof createAdminClient>,
  teamId: string
): Promise<TeamStats | undefined> {
  try {
    const { data: matches } = await supabase
      .from("events")
      .select("*")
      .eq("team_id", teamId)
      .eq("type", "match")
      .in("status", ["completed", "ongoing"]);

    if (!matches || matches.length === 0) {
      return undefined;
    }

    let won = 0,
      drawn = 0,
      lost = 0,
      goalsFor = 0,
      goalsAgainst = 0;

    matches.forEach((m) => {
      const scoreUs = m.score_us ?? 0;
      const scoreThem = m.score_them ?? 0;
      goalsFor += scoreUs;
      goalsAgainst += scoreThem;
      if (scoreUs > scoreThem) won++;
      else if (scoreUs === scoreThem) drawn++;
      else lost++;
    });

    const played = matches.length;
    const points = won * 3 + drawn * 1;

    return {
      rank: undefined, // Pas de classement disponible sans table dedicated
      points,
      played,
      won,
      drawn,
      lost,
      goals_for: goalsFor,
      goals_against: goalsAgainst,
    };
  } catch {
    return undefined;
  }
}

/**
 * Récupère l'historique des 5 derniers matchs d'une équipe
 */
async function getRecentMatches(
  supabase: ReturnType<typeof createAdminClient>,
  teamId: string
): Promise<RecentMatch[]> {
  try {
    const { data: matches } = await supabase
      .from("events")
      .select("*")
      .eq("team_id", teamId)
      .eq("type", "match")
      .in("status", ["completed", "ongoing"])
      .order("event_date", { ascending: false })
      .limit(5);

    if (!matches) {
      return [];
    }

    // Calculer stats cumulées
    let won = 0,
      drawn = 0,
      lost = 0;
    matches.forEach((m) => {
      const scoreUs = m.score_us ?? 0;
      const scoreThem = m.score_them ?? 0;
      if (scoreUs > scoreThem) won++;
      else if (scoreUs === scoreThem) drawn++;
      else lost++;
    });

    return matches
      .map((m) => {
        const scoreUs = m.score_us ?? 0;
        const scoreThem = m.score_them ?? 0;

        let result: "win" | "draw" | "loss" = "draw";
        if (scoreUs > scoreThem) result = "win";
        else if (scoreUs < scoreThem) result = "loss";

        return {
          date: m.event_date,
          opponent: m.opponent ?? "Adversaire inconnu",
          our_score: scoreUs,
          their_score: scoreThem,
          result,
        };
      })
      .reverse(); // Du plus ancien au plus récent
  } catch {
    return [];
  }
}

/**
 * Récupère les statistiques d'une équipe adversaire
 * Cherche les matchs passés contre cet adversaire et calcule les stats
 */
async function getOpponentStats(
  supabase: ReturnType<typeof createAdminClient>,
  opponentName: string,
  ourTeamId: string
): Promise<{ stats?: TeamStats; recentMatches?: RecentMatch[] }> {
  try {
    // Chercher les 5 derniers matchs contre cet adversaire
    const { data: matches } = await supabase
      .from("events")
      .select("*")
      .eq("team_id", ourTeamId)
      .ilike("opponent", `%${opponentName}%`)
      .eq("type", "match")
      .in("status", ["completed", "ongoing"])
      .order("event_date", { ascending: false })
      .limit(10); // On prend plus pour calculer les stats

    if (!matches || matches.length === 0) {
      return {};
    }

    // Calculer les stats adverses (du point de vue de l'adversaire, donc les scores sont inversés)
    let won = 0,
      drawn = 0,
      lost = 0,
      goalsFor = 0,
      goalsAgainst = 0;

    matches.forEach((m) => {
      const scoreUs = m.score_us ?? 0;
      const scoreThem = m.score_them ?? 0;
      goalsFor += scoreThem; // Leurs buts marqués
      goalsAgainst += scoreUs; // Leurs buts encaissés
      if (scoreThem > scoreUs) won++;
      else if (scoreThem === scoreUs) drawn++;
      else lost++;
    });

    const opponentTeamStats: TeamStats = {
      rank: undefined,
      points: won * 3 + drawn * 1,
      played: matches.length,
      won,
      drawn,
      lost,
      goals_for: goalsFor,
      goals_against: goalsAgainst,
    };

    // Prendre les 5 derniers pour l'historique (inverse chronologique déjà fait)
    const recentMatches: RecentMatch[] = matches
      .slice(0, 5)
      .map((m) => {
        const scoreUs = m.score_us ?? 0;
        const scoreThem = m.score_them ?? 0;

        let result: "win" | "draw" | "loss" = "draw";
        if (scoreThem > scoreUs) result = "win";
        else if (scoreThem < scoreUs) result = "loss";

        return {
          date: m.event_date,
          opponent: m.opponent ?? "Adversaire inconnu",
          our_score: scoreThem, // Score de l'adversaire
          their_score: scoreUs, // Notre score (du point de vue de l'adversaire)
          result,
        };
      })
      .reverse();

    return {
      stats: opponentTeamStats,
      recentMatches: recentMatches.length > 0 ? recentMatches : undefined,
    };
  } catch {
    return {};
  }
}
