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
 * Cherche d'abord dans le classement officiel du championnat actif,
 * puis dans l'historique des matchs contre cet adversaire
 */
async function getOpponentStats(
  supabase: ReturnType<typeof createAdminClient>,
  opponentName: string,
  ourTeamId: string
): Promise<{ stats?: TeamStats; recentMatches?: RecentMatch[] }> {
  try {
    // 1. Chercher le championnat actif de notre équipe
    const { data: championships } = await supabase
      .from("championships")
      .select("*")
      .eq("team_id", ourTeamId)
      .order("created_at", { ascending: false })
      .limit(1);

    let opponentTeamStats: TeamStats | undefined;

    // 2. Si un championnat existe avec classement officiel, chercher l'adversaire dedans
    if (championships && championships.length > 0) {
      const championship = championships[0];
      const officialStandings = championship.official_standings as any;

      if (officialStandings && Array.isArray(officialStandings)) {
        // Chercher l'équipe adversaire dans le classement
        const opponentStanding = officialStandings.find(
          (s: any) =>
            s.team_name?.toLowerCase().includes(opponentName.toLowerCase()) ||
            s.nom_equipe?.toLowerCase().includes(opponentName.toLowerCase())
        );

        if (opponentStanding) {
          opponentTeamStats = {
            rank: opponentStanding.rank || opponentStanding.classement,
            points: opponentStanding.points || opponentStanding.pts || 0,
            played: opponentStanding.played || opponentStanding.matchs_joues || 0,
            won: opponentStanding.won || opponentStanding.victoires,
            drawn: opponentStanding.drawn || opponentStanding.nuls,
            lost: opponentStanding.lost || opponentStanding.defaites,
            goals_for: opponentStanding.goals_for || opponentStanding.buts_pour || 0,
            goals_against: opponentStanding.goals_against || opponentStanding.buts_contre || 0,
          };
        }
      }
    }

    // 3. Chercher les 5 derniers matchs contre cet adversaire pour la dynamique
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
    if (matches && matches.length > 0) {
      recentMatches.push(
        ...matches
          .map((m) => {
            const scoreUs = m.score_us ?? 0;
            const scoreThem = m.score_them ?? 0;

            // Résultat du point de vue de l'adversaire
            let result: "win" | "draw" | "loss" = "draw";
            if (scoreThem > scoreUs) result = "win";
            else if (scoreThem < scoreUs) result = "loss";

            return {
              date: m.event_date,
              opponent: m.opponent ?? "Adversaire inconnu",
              our_score: scoreThem, // Score de l'adversaire (du point de vue de l'adversaire)
              their_score: scoreUs, // Notre score (du point de vue de l'adversaire)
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
  } catch (error) {
    console.error("[stats] getOpponentStats error:", error);
    return {};
  }
}
