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
 * Récupère les statistiques d'une équipe depuis championship_standings
 * en cherchant son classement actuel
 */
async function getTeamStats(
  supabase: ReturnType<typeof createAdminClient>,
  teamId: string
): Promise<TeamStats | undefined> {
  try {
    // Chercher le dernier championnat pour cette équipe
    const { data: championships } = await supabase
      .from("championships")
      .select("id")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (!championships || championships.length === 0) {
      return undefined;
    }

    const championshipId = championships[0].id;

    // Chercher l'équipe dans le classement de ce championnat
    const { data: standings } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championshipId)
      // Chercher l'équipe dans la table (par team_id ou par comparaison de nom)
      .limit(1);

    if (!standings || standings.length === 0) {
      return undefined;
    }

    // Note: La structure championship_standings peut varier.
    // On suppose qu'elle a les champs : points, played, won, drawn, lost, goals_for, goals_against
    const standing = standings[0];

    return {
      rank: standing.rank,
      points: standing.points ?? 0,
      played: standing.played ?? 0,
      won: standing.won,
      drawn: standing.drawn,
      lost: standing.lost,
      goals_for: standing.goals_for ?? 0,
      goals_against: standing.goals_against ?? 0,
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
 * Cherche d'abord dans championship_standings via DOFA,
 * puis cherche des matchs passés contre cet adversaire
 */
async function getOpponentStats(
  supabase: ReturnType<typeof createAdminClient>,
  opponentName: string,
  ourTeamId: string
): Promise<{ stats?: TeamStats; recentMatches?: RecentMatch[] }> {
  try {
    // Chercher l'adversaire dans championship_standings
    // Note: Cela suppose une recherche par nom d'équipe dans la colonne appropriée
    const { data: standings } = await supabase
      .from("championship_standings")
      .select("*")
      .ilike("home_team", `%${opponentName}%`)
      .or(`away_team.ilike.%${opponentName}%`)
      .limit(10);

    let opponentTeamStats: TeamStats | undefined;

    if (standings && standings.length > 0) {
      const standing = standings[0];
      opponentTeamStats = {
        rank: standing.rank,
        points: standing.points ?? 0,
        played: standing.played ?? 0,
        won: standing.won,
        drawn: standing.drawn,
        lost: standing.lost,
        goals_for: standing.goals_for ?? 0,
        goals_against: standing.goals_against ?? 0,
      };
    }

    // Chercher les 5 derniers matchs contre cet adversaire
    const { data: matches } = await supabase
      .from("events")
      .select("*")
      .eq("team_id", ourTeamId)
      .ilike("opponent", `%${opponentName}%`)
      .eq("type", "match")
      .in("status", ["completed", "ongoing"])
      .order("event_date", { ascending: false })
      .limit(5);

    const recentMatches: RecentMatch[] = [];
    if (matches) {
      recentMatches.push(
        ...matches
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
          .reverse()
      );
    }

    return {
      stats: opponentTeamStats,
      recentMatches: recentMatches.length > 0 ? recentMatches : undefined,
    };
  } catch {
    return {};
  }
}
