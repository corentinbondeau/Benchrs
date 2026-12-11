import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getAuthUser,
  getUserTeamIds,
  forbidden,
  unauthorized,
} from "@/lib/api-auth";
import type { MatchStatisticsDisplay, TeamStats, RecentMatch } from "@/types";
import { resolveStandings } from "@/lib/dofa";
import type { DofaMatch } from "@/lib/dofa/parse-matches";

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

    console.log("[stats] POST - eventId:", eventId, "teamId:", body.teamId);

    // Récupérer l'événement (pour trouver l'adversaire)
    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("*")
      .eq("id", eventId)
      .maybeSingle();

    if (eventError || !event) {
      console.log("[stats] Event not found", { eventError });
      return NextResponse.json(
        { error: "Événement non trouvé" },
        { status: 404 }
      );
    }

    console.log("[stats] Event found:", { id: event.id, opponent: event.opponent, team_id: event.team_id });

    // Récupérer les stats de notre équipe
    console.log("[stats] Getting team stats for teamId:", body.teamId);
    let ourTeamStats: TeamStats | undefined;
    try {
      ourTeamStats = await getTeamStats(supabase, eventId, body.teamId);
      console.log("[stats] Team stats retrieved:", ourTeamStats ? "✓" : "✗");
    } catch (teamStatsError) {
      console.error("[stats] Error getting team stats:", teamStatsError);
      ourTeamStats = undefined;
    }

    // Récupérer les stats de l'adversaire (si disponible)
    let opponentTeamStats: TeamStats | undefined;

    if (event.opponent) {
      console.log("[stats] Event opponent name:", event.opponent);
      try {
        opponentTeamStats = await getOpponentStats(supabase, event.opponent, body.teamId);
        console.log("[stats] Opponent stats retrieved:", opponentTeamStats ? "✓" : "✗");
      } catch (opponentStatsError) {
        console.error("[stats] Error getting opponent stats:", opponentStatsError);
        opponentTeamStats = undefined;
      }
    }

    const result: MatchStatisticsDisplay = {
      our_team: ourTeamStats,
      opponent: opponentTeamStats,
      our_recent_matches: [],
      opponent_recent_matches: [],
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
 * Récupère les statistiques d'une équipe depuis DOFA (source officielle)
 * Fallback : calcule depuis les matchs du championnat si DOFA indisponible
 */
/**
 * Convertit une ligne `championship_standings` en `DofaMatch` pour calcul du classement.
 * Même logique que dans /api/championships/route.ts
 */
function toDofaMatchForStandings(row: Record<string, unknown>): DofaMatch | null {
  // Accepter les matchs même sans identifiants DOFA (générer des IDs de remplacement)
  const homeClNo = typeof row.home_cl_no === "number" ? row.home_cl_no : 0;
  const homeNumber = typeof row.home_team_number === "number" ? row.home_team_number : 0;
  const awayClNo = typeof row.away_cl_no === "number" ? row.away_cl_no : 0;
  const awayNumber = typeof row.away_team_number === "number" ? row.away_team_number : 0;

  // Si aucun identifiant du tout, on peut pas créer un match valide
  if (
    homeClNo === 0 && homeNumber === 0 &&
    awayClNo === 0 && awayNumber === 0
  ) {
    return null;
  }

  return {
    maNo: typeof row.dofa_ma_no === "number" ? row.dofa_ma_no : 0,
    matchday: typeof row.matchday_number === "number" ? row.matchday_number : null,
    kickoff: typeof row.kickoff === "string" ? row.kickoff : null,
    date: typeof row.kickoff === "string" ? row.kickoff : "",
    homeTeam: {
      clNo: homeClNo,
      number: homeNumber,
      shortName: typeof row.home_team === "string" ? row.home_team : "",
    },
    awayTeam: {
      clNo: awayClNo,
      number: awayNumber,
      shortName: typeof row.away_team === "string" ? row.away_team : "",
    },
    homeScore: typeof row.home_score === "number" ? row.home_score : null,
    awayScore: typeof row.away_score === "number" ? row.away_score : null,
    homeIsForfeit: row.home_is_forfeit === true,
    awayIsForfeit: row.away_is_forfeit === true,
    location: null,
    seemsPostponed: row.postponed === true,
    status: null,
  };
}

async function getTeamStats(
  supabase: ReturnType<typeof createAdminClient>,
  eventId: string,
  teamId: string
): Promise<TeamStats | undefined> {
  console.log("[getTeamStats] Starting with teamId:", teamId);
  try {
    // 1. Récupérer le championship de notre équipe avec l'identité DOFA
    console.log("[getTeamStats] Fetching championship...");
    const { data: championships } = await supabase
      .from("championships")
      .select("*")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (!championships || championships.length === 0) {
      console.log("[getTeamStats] No championship found for team");
      return undefined;
    }

    const championship = championships[0] as any;
    console.log("[getTeamStats] Championship found:", {
      id: championship.id,
      name: championship.name,
      dofa_cl_no: championship.dofa_cl_no,
      dofa_team_number: championship.dofa_team_number,
    });

    // 2. Récupérer TOUS les matchs du championnat
    console.log("[getTeamStats] Fetching standings...");
    const { data: standingsData } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id);

    if (!standingsData || standingsData.length === 0) {
      console.log("[getTeamStats] No standings found");
      return undefined;
    }

    console.log("[getTeamStats] Championship standings count:", standingsData.length);

    // 3. Chercher le nom exact de notre équipe en regardant tous les matchs
    // Notre équipe est soit en home soit en away
    let ourTeamName: string | undefined;

    for (const row of standingsData) {
      if (
        row.home_cl_no === championship.dofa_cl_no &&
        row.home_team_number === championship.dofa_team_number
      ) {
        ourTeamName = row.home_team as string;
        console.log("[stats] Found our team as HOME:", ourTeamName);
        break;
      }
      if (
        row.away_cl_no === championship.dofa_cl_no &&
        row.away_team_number === championship.dofa_team_number
      ) {
        ourTeamName = row.away_team as string;
        console.log("[stats] Found our team as AWAY:", ourTeamName);
        break;
      }
    }

    if (!ourTeamName) {
      console.log("[stats] Team name not found in standings", {
        dofa_cl_no: championship.dofa_cl_no,
        dofa_team_number: championship.dofa_team_number,
        sample_home_teams: standingsData.slice(0, 3).map((s) => ({
          home_team: s.home_team,
          home_cl_no: s.home_cl_no,
          home_team_number: s.home_team_number,
        })),
      });
      return undefined;
    }

    // 4. Calculer le classement depuis tous les matchs
    const allMatches = (standingsData as Record<string, unknown>[])
      .map((row) => toDofaMatchForStandings(row));

    const matches = allMatches.filter((m): m is DofaMatch => m !== null);

    console.log("[stats] Matches conversion:", {
      total_standings_rows: standingsData.length,
      converted_to_matches: matches.length,
      filtered_out: standingsData.length - matches.length,
    });

    // Log quelques matchs filtrés pour voir pourquoi
    const filteredMatches = allMatches
      .map((m, idx) => ({ match: m, row: standingsData[idx] }))
      .filter(({ match }) => match === null)
      .slice(0, 3);

    if (filteredMatches.length > 0) {
      console.log("[stats] Sample of filtered matches:", filteredMatches.map(({ row }) => ({
        home_team: row.home_team,
        home_cl_no: row.home_cl_no,
        home_team_number: row.home_team_number,
        away_team: row.away_team,
        away_cl_no: row.away_cl_no,
        away_team_number: row.away_team_number,
      })));
    }

    const { rows: standings } = resolveStandings(null, matches);

    console.log(
      "[stats] Standings computed:",
      standings.map((s) => ({ name: s.shortName, played: s.played, points: s.points }))
    );

    // 5. Chercher notre équipe par le nom exact trouvé
    const teamStanding = standings.find(
      (s) => s.shortName === ourTeamName
    );

    if (!teamStanding) {
      console.log("[stats] Team not found in standings:", {
        ourTeamName,
        availableTeams: standings.map((s) => ({ name: s.shortName, clNo: s.clNo, number: s.number })),
      });
      return undefined;
    }

    console.log("[stats] ✓ Team stats found:", teamStanding.shortName);
    return {
      rank: undefined,
      points: teamStanding.points,
      played: teamStanding.played,
      won: teamStanding.won,
      drawn: teamStanding.drawn,
      lost: teamStanding.lost,
      goals_for: teamStanding.goalsFor,
      goals_against: teamStanding.goalsAgainst,
    };
  } catch (error) {
    console.error("[stats] Error in getTeamStats:", error);
    return undefined;
  }
}

/**
 * Récupère les 5 derniers matchs d'une équipe depuis le championnat
 */
/**
 * Récupère les statistiques d'une équipe adversaire depuis le classement
 * du championnat actif. Cherche l'équipe par nom.
 */
async function getOpponentStats(
  supabase: ReturnType<typeof createAdminClient>,
  opponentName: string,
  ourTeamId: string
): Promise<TeamStats | undefined> {
  try {
    // 1. Chercher le championnat actif de notre équipe
    const { data: championships } = await supabase
      .from("championships")
      .select("*")
      .eq("team_id", ourTeamId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (!championships || championships.length === 0) {
      console.log("[stats] No championship found for opponent lookup");
      return undefined;
    }

    const championship = championships[0];

    // 2. Récupérer tous les matchs du championnat
    const { data: standingsData } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id);

    if (!standingsData || standingsData.length === 0) {
      console.log("[stats] No standings found for opponent lookup");
      return undefined;
    }

    // 3. Convertir en DofaMatch et calculer classement
    const matches = (standingsData as Record<string, unknown>[])
      .map((row) => toDofaMatchForStandings(row))
      .filter((m): m is DofaMatch => m !== null);

    const { rows: standings } = resolveStandings(null, matches);

    // 4. Trouver l'adversaire dans le classement par son nom
    const opponentStanding = standings.find(
      (s) => s.shortName.toUpperCase() === opponentName.toUpperCase()
    );

    if (!opponentStanding) {
      console.log("[stats] Opponent not found in standings:", opponentName);
      return undefined;
    }

    return {
      rank: undefined,
      points: opponentStanding.points,
      played: opponentStanding.played,
      won: opponentStanding.won,
      drawn: opponentStanding.drawn,
      lost: opponentStanding.lost,
      goals_for: opponentStanding.goalsFor,
      goals_against: opponentStanding.goalsAgainst,
    };
  } catch (error) {
    console.error("[stats] getOpponentStats error:", error);
    return undefined;
  }
}
