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
 * Récupère les statistiques d'une équipe en calculant à partir de ses matchs du championnat
 * (exclut les amicaux et autres compétitions)
 */
async function getTeamStats(
  supabase: ReturnType<typeof createAdminClient>,
  teamId: string
): Promise<TeamStats | undefined> {
  try {
    // 1. Chercher le championnat actif de notre équipe
    const { data: championships } = await supabase
      .from("championships")
      .select("*")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (!championships || championships.length === 0) {
      return undefined;
    }

    const championship = championships[0];

    // 2. Chercher tous les matchs du championnat pour notre équipe
    const { data: matches } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id)
      .or(
        `and(home_team.eq.${championshipId},team_id.eq.${teamId}),and(away_team.eq.${championshipId},team_id.eq.${teamId})`
      );

    // Alternative plus simple : récupérer tous les matchs du championnat et filtrer en JS
    const { data: allMatches } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id);

    if (!allMatches || allMatches.length === 0) {
      return undefined;
    }

    // 3. Récupérer le nom de notre équipe
    const { data: team } = await supabase
      .from("teams")
      .select("name")
      .eq("id", teamId)
      .single();

    if (!team) {
      return undefined;
    }

    // 4. Calculer les stats pour notre équipe uniquement
    let won = 0,
      drawn = 0,
      lost = 0,
      goalsFor = 0,
      goalsAgainst = 0;

    allMatches.forEach((match) => {
      const isHome = match.home_team?.toLowerCase() === team.name.toLowerCase();
      const isAway = match.away_team?.toLowerCase() === team.name.toLowerCase();

      if (isHome) {
        const scoreUs = match.home_score ?? 0;
        const scoreThem = match.away_score ?? 0;
        goalsFor += scoreUs;
        goalsAgainst += scoreThem;
        if (scoreUs > scoreThem) won++;
        else if (scoreUs === scoreThem) drawn++;
        else lost++;
      } else if (isAway) {
        const scoreUs = match.away_score ?? 0;
        const scoreThem = match.home_score ?? 0;
        goalsFor += scoreUs;
        goalsAgainst += scoreThem;
        if (scoreUs > scoreThem) won++;
        else if (scoreUs === scoreThem) drawn++;
        else lost++;
      }
    });

    const played = won + drawn + lost;
    const points = won * 3 + drawn * 1;

    // 5. Chercher le rang dans le classement officiel
    let rank: number | undefined;
    const officialStandings = championship.official_standings as any;
    if (officialStandings && Array.isArray(officialStandings)) {
      const ourStanding = officialStandings.find(
        (s: any) =>
          s.team_name?.toLowerCase() === team.name.toLowerCase() ||
          s.nom_equipe?.toLowerCase() === team.name.toLowerCase()
      );
      if (ourStanding) {
        rank =
          ourStanding.rank ||
          ourStanding.classement ||
          ourStanding.position;
      }
    }

    return {
      rank,
      points,
      played,
      won,
      drawn,
      lost,
      goals_for: goalsFor,
      goals_against: goalsAgainst,
    };
  } catch (error) {
    console.error("[stats] getTeamStats error:", error);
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
 * Cherche les matchs du championnat où l'adversaire a joué (home_team ou away_team)
 * pour calculer ses stats officielles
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

    if (!championships || championships.length === 0) {
      return {};
    }

    const championship = championships[0];

    // 2. Chercher TOUS les matchs du championnat
    const { data: allMatches } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id);

    if (!allMatches || allMatches.length === 0) {
      return {};
    }

    // 3. Filtrer en JS pour obtenir SEULEMENT les matchs de l'adversaire
    const opponentMatches = allMatches.filter(
      (match) =>
        match.home_team?.toLowerCase() === opponentName.toLowerCase() ||
        match.away_team?.toLowerCase() === opponentName.toLowerCase()
    );

    if (opponentMatches.length === 0) {
      return {};
    }

    // 4. Calculer les stats de l'adversaire
    let won = 0,
      drawn = 0,
      lost = 0,
      goalsFor = 0,
      goalsAgainst = 0;
    let rank: number | undefined;

    // Prendre les 5 derniers matchs pour l'historique
    const recentMatches: RecentMatch[] = [];

    opponentMatches.forEach((match, idx) => {
      const isHome = match.home_team
        ?.toLowerCase()
        === opponentName.toLowerCase();
      const scoreFor = isHome ? match.home_score ?? 0 : match.away_score ?? 0;
      const scoreAgainst = isHome
        ? match.away_score ?? 0
        : match.home_score ?? 0;

      goalsFor += scoreFor;
      goalsAgainst += scoreAgainst;

      if (scoreFor > scoreAgainst) won++;
      else if (scoreFor === scoreAgainst) drawn++;
      else lost++;

      // Prendre les 5 derniers pour l'historique
      if (idx >= opponentMatches.length - 5) {
        const opponent = isHome ? match.away_team : match.home_team;
        let result: "win" | "draw" | "loss" = "draw";
        if (scoreFor > scoreAgainst) result = "win";
        else if (scoreFor < scoreAgainst) result = "loss";

        recentMatches.push({
          date: match.created_at,
          opponent: opponent ?? "Adversaire inconnu",
          our_score: scoreFor,
          their_score: scoreAgainst,
          result,
        });
      }
    });

    // 5. Essayer de récupérer le rang depuis le classement officiel
    const officialStandings = championship.official_standings as any;
    if (officialStandings && Array.isArray(officialStandings)) {
      const opponentStanding = officialStandings.find(
        (s: any) =>
          s.team_name?.toLowerCase() === opponentName.toLowerCase() ||
          s.nom_equipe?.toLowerCase() === opponentName.toLowerCase()
      );
      if (opponentStanding) {
        rank =
          opponentStanding.rank ||
          opponentStanding.classement ||
          opponentStanding.position;
      }
    }

    const opponentTeamStats: TeamStats = {
      rank,
      points: won * 3 + drawn * 1,
      played: opponentMatches.length, // ✅ FIXÉ : compte SEULEMENT les matchs de l'adversaire
      won,
      drawn,
      lost,
      goals_for: goalsFor,
      goals_against: goalsAgainst,
    };

    return {
      stats: opponentTeamStats,
      recentMatches: recentMatches.length > 0 ? recentMatches.reverse() : undefined,
    };
  } catch (error) {
    console.error("[stats] getOpponentStats error:", error);
    return {};
  }
}
