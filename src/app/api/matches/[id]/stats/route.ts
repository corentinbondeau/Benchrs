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
    const ourTeamStats = await getTeamStats(supabase, eventId, body.teamId);

    // Récupérer les stats de l'adversaire (si disponible)
    let opponentTeamStats: TeamStats | undefined;

    if (event.opponent) {
      console.log("[stats] Event opponent name:", event.opponent);
      opponentTeamStats = await getOpponentStats(supabase, event.opponent, body.teamId);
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
  const homeClNo = row.home_cl_no;
  const homeNumber = row.home_team_number;
  const awayClNo = row.away_cl_no;
  const awayNumber = row.away_team_number;

  if (
    typeof homeClNo !== "number" ||
    typeof homeNumber !== "number" ||
    typeof awayClNo !== "number" ||
    typeof awayNumber !== "number"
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
  try {
    // 1. Récupérer l'équipe, son club et le fff_number du club
    const { data: team } = await supabase
      .from("teams")
      .select("id, name, club_id, clubs(id, fff_number, name)")
      .eq("id", teamId)
      .single();

    if (!team) {
      console.log("[stats] Team not found in DB");
      return undefined;
    }

    const club = (team as any).clubs || null;
    const fff_number = club?.fff_number || null;

    console.log("[stats] Team:", {
      name: team.name,
      club_id: team.club_id,
      club_name: club?.name,
      fff_number,
    });

    // 2. Chercher tous les championships de cette équipe
    const { data: championships } = await supabase
      .from("championships")
      .select("*")
      .eq("team_id", teamId);

    if (!championships || championships.length === 0) {
      console.log("[stats] No championship found for team");
      return undefined;
    }

    console.log("[stats] Found championships:", championships.map((c) => ({ id: c.id, name: c.name })));

    // 3. Pour chaque championship, chercher les standings et essayer de trouver notre équipe
    for (const championship of championships) {
      const { data: standingsData } = await supabase
        .from("championship_standings")
        .select("*")
        .eq("championship_id", championship.id);

      console.log(
        `[stats] Championship "${championship.name}": ${standingsData?.length || 0} standings entries`
      );

      if (!standingsData || standingsData.length === 0) {
        continue;
      }

      // Convertir en DofaMatch et calculer classement
      const matches = (standingsData as Record<string, unknown>[])
        .map((row) => toDofaMatchForStandings(row))
        .filter((m): m is DofaMatch => m !== null);

      const { rows: standings } = resolveStandings(null, matches);

      console.log(
        `[stats] Standings for "${championship.name}":`,
        standings.map((s) => ({ name: s.shortName, played: s.played, points: s.points }))
      );

      // Essayer de trouver notre équipe dans ce classement
      let teamStanding = standings.find(
        (s) => s.shortName.toUpperCase() === team.name.toUpperCase()
      );
      if (teamStanding) {
        console.log("[stats] Team found by exact name match:", team.name, "=>", teamStanding.shortName);
      }

      // Sinon par nom du club si disponible
      if (!teamStanding && club?.name) {
        teamStanding = standings.find(
          (s) => s.shortName.toUpperCase() === club.name.toUpperCase()
        );
        if (teamStanding) {
          console.log("[stats] Team found by club name match:", club.name, "=>", teamStanding.shortName);
        }
      }

      // Sinon par nom partiel
      if (!teamStanding) {
        const teamNameUpper = team.name.toUpperCase();
        teamStanding = standings.find(
          (s) =>
            s.shortName.toUpperCase().includes(teamNameUpper) ||
            teamNameUpper.includes(s.shortName.toUpperCase())
        );
        if (teamStanding) {
          console.log("[stats] Team found by partial name match:", team.name, "=>", teamStanding.shortName);
        }
      }

      if (teamStanding) {
        console.log("[stats] ✓ Team stats found in championship:", championship.name);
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
      }

      console.log("[stats] Team not found in standings of championship:", championship.name);
    }

    console.log("[stats] ✗ Team not found in any championship standings");
    return undefined;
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
