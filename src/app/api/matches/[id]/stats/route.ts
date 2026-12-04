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
 * Récupère les statistiques d'une équipe depuis le classement officiel du championnat
 * Fallback : calcule depuis les matchs du championnat si official_standings n'existe pas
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

    // DEBUG: Log ce qu'on récupère
    console.log("[stats] getTeamStats - Championship found:", {
      id: championship.id,
      name: championship.name,
      team_id: championship.team_id,
      has_official_standings: !!championship.official_standings,
      official_standings_type: typeof championship.official_standings,
      official_standings_length: Array.isArray(championship.official_standings) ? championship.official_standings.length : 'N/A',
      official_standings_first_item: Array.isArray(championship.official_standings) ? championship.official_standings[0] : null,
    });

    // 2. Récupérer le nom de notre équipe
    const { data: team } = await supabase
      .from("teams")
      .select("name")
      .eq("id", teamId)
      .single();

    if (!team) {
      return undefined;
    }

    // 3. Chercher notre équipe dans le classement officiel
    const officialStandings = championship.official_standings as any;
    if (officialStandings && Array.isArray(officialStandings)) {
      const ourStanding = officialStandings.find(
        (s: any) =>
          s.team_name?.toUpperCase().includes(team.name.toUpperCase()) ||
          s.nom_equipe?.toUpperCase().includes(team.name.toUpperCase()) ||
          s.equipe?.toUpperCase().includes(team.name.toUpperCase())
      );

      if (ourStanding) {
        // Extraire les stats du classement officiel
        return {
          rank: ourStanding.rank || ourStanding.classement || ourStanding.position || ourStanding['#'],
          points: ourStanding.points || ourStanding.pts || ourStanding.Pts || 0,
          played: ourStanding.played || ourStanding.matchs_joues || ourStanding.j || ourStanding.J || 0,
          won: ourStanding.won || ourStanding.victoires || ourStanding.v || ourStanding.V || 0,
          drawn: ourStanding.drawn || ourStanding.nuls || ourStanding.n || ourStanding.N || 0,
          lost: ourStanding.lost || ourStanding.defaites || ourStanding.d || ourStanding.D || 0,
          goals_for: ourStanding.goals_for || ourStanding.buts_pour || ourStanding.bp || ourStanding.BP || 0,
          goals_against: ourStanding.goals_against || ourStanding.buts_contre || ourStanding.bc || ourStanding.BC || 0,
        };
      }
    }

    // 4. Fallback : calculer depuis les matchs du championnat si official_standings vide
    const { data: ourMatches } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id)
      .eq("team_id", teamId);

    if (!ourMatches || ourMatches.length === 0) {
      return undefined;
    }

    let won = 0,
      drawn = 0,
      lost = 0,
      goalsFor = 0,
      goalsAgainst = 0;

    ourMatches.forEach((match) => {
      // Déterminer si on est à domicile ou à l'extérieur en regardant le nom
      const isHome = match.home_team?.toUpperCase() === team.name.toUpperCase();
      
      const scoreUs = isHome ? match.home_score ?? 0 : match.away_score ?? 0;
      const scoreThem = isHome ? match.away_score ?? 0 : match.home_score ?? 0;

      goalsFor += scoreUs;
      goalsAgainst += scoreThem;

      if (scoreUs > scoreThem) won++;
      else if (scoreUs === scoreThem) drawn++;
      else lost++;
    });

    const played = ourMatches.length;
    const points = won * 3 + drawn * 1;

    return {
      rank: undefined,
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
 * Récupère les 5 derniers matchs d'une équipe depuis le championnat
 * (depuis les 5 dernières journées complétées)
 */
async function getRecentMatches(
  supabase: ReturnType<typeof createAdminClient>,
  teamId: string
): Promise<RecentMatch[]> {
  try {
    // 1. Chercher le championnat actif de l'équipe
    const { data: championships } = await supabase
      .from("championships")
      .select("*")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (!championships || championships.length === 0) {
      return [];
    }

    const championship = championships[0];

    // 2. Récupérer le nom de notre équipe
    const { data: team } = await supabase
      .from("teams")
      .select("name")
      .eq("id", teamId)
      .single();

    if (!team) {
      return [];
    }

    // 3. Récupérer SEULEMENT les matchs de notre équipe dans ce championnat
    const { data: ourMatches } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id)
      .eq("team_id", teamId)
      .order("matchday_number", { ascending: false })
      .limit(5);

    if (!ourMatches || ourMatches.length === 0) {
      return [];
    }

    // 4. Transformer en RecentMatch
    return ourMatches
      .map((m) => {
        const isHome = m.home_team?.toUpperCase() === team.name.toUpperCase();
        const scoreUs = isHome ? m.home_score ?? 0 : m.away_score ?? 0;
        const scoreThem = isHome ? m.away_score ?? 0 : m.home_score ?? 0;
        const opponent = isHome ? m.away_team : m.home_team;

        let result: "win" | "draw" | "loss" = "draw";
        if (scoreUs > scoreThem) result = "win";
        else if (scoreUs < scoreThem) result = "loss";

        return {
          date: m.created_at,
          opponent: opponent ?? "Adversaire inconnu",
          our_score: scoreUs,
          their_score: scoreThem,
          result,
        };
      })
      .reverse(); // Du plus ancien au plus récent
  } catch (error) {
    console.error("[stats] getRecentMatches error:", error);
    return [];
  }
}

/**
 * Récupère les statistiques d'une équipe adversaire depuis le classement officiel UNIQUEMENT
 * Les matchs du championnat ne servent que pour l'historique des 5 derniers matchs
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

    // DEBUG: Log ce qu'on récupère
    console.log("[stats] getOpponentStats - Championship found:", {
      id: championship.id,
      name: championship.name,
      team_id: championship.team_id,
      opponentName,
      has_official_standings: !!championship.official_standings,
      official_standings_type: typeof championship.official_standings,
      official_standings_length: Array.isArray(championship.official_standings) ? championship.official_standings.length : 'N/A',
      official_standings_first_item: Array.isArray(championship.official_standings) ? championship.official_standings[0] : null,
    });

    // 2. Récupérer les stats officielles de l'adversaire depuis official_standings
    let opponentTeamStats: TeamStats | undefined;
    const officialStandings = championship.official_standings as any;
    if (officialStandings && Array.isArray(officialStandings)) {
      const opponentStanding = officialStandings.find(
        (s: any) =>
          s.team_name?.toUpperCase().includes(opponentName.toUpperCase()) ||
          s.nom_equipe?.toUpperCase().includes(opponentName.toUpperCase()) ||
          s.equipe?.toUpperCase().includes(opponentName.toUpperCase())
      );

      if (opponentStanding) {
        // Prendre les stats DIRECTEMENT du classement officiel
        opponentTeamStats = {
          rank: opponentStanding.rank || opponentStanding.classement || opponentStanding.position || opponentStanding['#'],
          points: opponentStanding.points || opponentStanding.pts || opponentStanding.Pts || 0,
          played: opponentStanding.played || opponentStanding.matchs_joues || opponentStanding.j || opponentStanding.J || 0,
          won: opponentStanding.won || opponentStanding.victoires || opponentStanding.v || opponentStanding.V || 0,
          drawn: opponentStanding.drawn || opponentStanding.nuls || opponentStanding.n || opponentStanding.N || 0,
          lost: opponentStanding.lost || opponentStanding.defaites || opponentStanding.d || opponentStanding.D || 0,
          goals_for: opponentStanding.goals_for || opponentStanding.buts_pour || opponentStanding.bp || opponentStanding.BP || 0,
          goals_against: opponentStanding.goals_against || opponentStanding.buts_contre || opponentStanding.bc || opponentStanding.BC || 0,
        };
      }
    }

    // 3. Récupérer TOUS les matchs du championnat pour l'historique
    const { data: allMatches } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id);

    if (!allMatches || allMatches.length === 0) {
      return { stats: opponentTeamStats };
    }

    // 4. Filtrer les matchs de l'adversaire avec comparaison exacte
    const opponentMatches = allMatches.filter(
      (match) =>
        (match.home_team?.toUpperCase() === opponentName.toUpperCase()) ||
        (match.away_team?.toUpperCase() === opponentName.toUpperCase())
    );

    // 5. Fallback : calculer depuis les matchs du championnat si official_standings vide ou absent
    if (!opponentTeamStats && opponentMatches.length > 0) {
      let won = 0,
        drawn = 0,
        lost = 0,
        goalsFor = 0,
        goalsAgainst = 0;

      opponentMatches.forEach((match) => {
        const isHome = match.home_team?.toUpperCase() === opponentName.toUpperCase();
        
        const scoreFor = isHome ? match.home_score ?? 0 : match.away_score ?? 0;
        const scoreAgainst = isHome ? match.away_score ?? 0 : match.home_score ?? 0;

        goalsFor += scoreFor;
        goalsAgainst += scoreAgainst;

        if (scoreFor > scoreAgainst) won++;
        else if (scoreFor === scoreAgainst) drawn++;
        else lost++;
      });

      opponentTeamStats = {
        rank: undefined,
        points: won * 3 + drawn * 1,
        played: opponentMatches.length,
        won,
        drawn,
        lost,
        goals_for: goalsFor,
        goals_against: goalsAgainst,
      };
    }

    // 6. Prendre les 5 derniers matchs pour l'historique (par matchday_number)
    const recentMatches: RecentMatch[] = [];
    const lastFiveMatches = opponentMatches
      .sort((a, b) => (b.matchday_number || 0) - (a.matchday_number || 0))
      .slice(0, 5)
      .sort((a, b) => (a.matchday_number || 0) - (b.matchday_number || 0)); // Trier du plus ancien au plus récent

    if (lastFiveMatches.length > 0) {
      lastFiveMatches.forEach((match) => {
        const isHome = match.home_team?.toUpperCase() === opponentName.toUpperCase();
        const scoreFor = isHome ? match.home_score ?? 0 : match.away_score ?? 0;
        const scoreAgainst = isHome ? match.away_score ?? 0 : match.home_score ?? 0;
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
      });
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
