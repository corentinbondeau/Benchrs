import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getAuthUser,
  getUserTeamIds,
  forbidden,
  unauthorized,
} from "@/lib/api-auth";
import type { MatchStatisticsDisplay, TeamStats, RecentMatch } from "@/types";
import { fetchPouleStandingsServer, fetchAllPouleMatchesServer } from "@/lib/dofa/server-fetch";
import { computeStandings } from "@/lib/dofa/standings";
import { parseDofaMatches } from "@/lib/dofa/parse-matches";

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
      console.log("[stats] Event opponent name:", event.opponent);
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
 * Récupère les statistiques d'une équipe depuis DOFA (source officielle)
 * Fallback : calcule depuis les matchs du championnat si DOFA indisponible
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
      has_dofa_identifiers: !!(championship.dofa_cp_no && championship.dofa_phase && championship.dofa_poule),
      dofa_cp_no: championship.dofa_cp_no,
      dofa_phase: championship.dofa_phase,
      dofa_poule: championship.dofa_poule,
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

    // 3. Essayer de récupérer les stats depuis DOFA si les identifiants existent
    if (championship.dofa_cp_no && championship.dofa_phase && championship.dofa_poule) {
      try {
        console.log("[stats] Fetching DOFA standings for", {
          cpNo: championship.dofa_cp_no,
          phase: championship.dofa_phase,
          poule: championship.dofa_poule,
          teamName: team.name,
        });

        // Récupérer tous les matchs DOFA
        const dofaMatches = await fetchAllPouleMatchesServer(
          championship.dofa_cp_no,
          championship.dofa_phase,
          championship.dofa_poule
        );

        console.log("[stats] DOFA matches fetched:", dofaMatches.length);

        // Parser les matchs
        const parsedMatches = parseDofaMatches(dofaMatches);

        console.log("[stats] Parsed matches:", parsedMatches.length);

        // Calculer le classement
        const standings = computeStandings(parsedMatches);

        console.log("[stats] Standings computed:", standings.map(s => ({ name: s.shortName, played: s.played, points: s.points })));

        // Chercher notre équipe dans le classement
        const ourStanding = standings.find(
          (s) => s.shortName.toUpperCase() === team.name.toUpperCase()
        );

        if (ourStanding) {
          console.log("[stats] Found team in DOFA standings:", ourStanding);
          return {
            rank: undefined, // DOFA n'a pas de rank, juste le classement calculé
            points: ourStanding.points,
            played: ourStanding.played,
            won: ourStanding.won,
            drawn: ourStanding.drawn,
            lost: ourStanding.lost,
            goals_for: ourStanding.goalsFor,
            goals_against: ourStanding.goalsAgainst,
          };
        }

        console.log("[stats] Team not found in DOFA standings, falling back to local matches");
      } catch (dofa_error) {
        console.warn("[stats] Error fetching DOFA standings:", dofa_error);
        // Continuer avec le fallback
      }
    } else {
      console.log("[stats] No DOFA identifiers found, skipping DOFA lookup");
    }

    // 4. Fallback : calculer depuis les matchs du championnat si DOFA indisponible
    const { data: allMatches } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id);

    if (!allMatches || allMatches.length === 0) {
      console.log("[stats] No matches in championship_standings, returning undefined");
      return undefined;
    }

    // Filtrer que les matchs où notre équipe a joué (home_team OU away_team)
    const ourMatches = allMatches.filter(
      (m) =>
        (m.home_team?.toUpperCase() === team.name.toUpperCase()) ||
        (m.away_team?.toUpperCase() === team.name.toUpperCase())
    );

    if (ourMatches.length === 0) {
      console.log("[stats] Team not found in any matches");
      return undefined;
    }

    let won = 0,
      drawn = 0,
      lost = 0,
      goalsFor = 0,
      goalsAgainst = 0;

    ourMatches.forEach((match) => {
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
/**
 * Récupère les 5 derniers matchs d'une équipe depuis DOFA
 * Fallback : depuis le championnat si DOFA indisponible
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

    console.log("[stats] getRecentMatches - Championship:", {
      name: championship.name,
      dofa_cp_no: championship.dofa_cp_no,
      dofa_phase: championship.dofa_phase,
      dofa_poule: championship.dofa_poule,
    });

    // 3. Essayer de récupérer depuis DOFA si identifiants disponibles
    if (championship.dofa_cp_no && championship.dofa_phase && championship.dofa_poule) {
      try {
        const dofaMatches = await fetchAllPouleMatchesServer(
          championship.dofa_cp_no,
          championship.dofa_phase,
          championship.dofa_poule
        );

        const parsedMatches = parseDofaMatches(dofaMatches);

        // Filtrer les matchs de notre équipe
        const ourMatches = parsedMatches.filter(
          (m) =>
            m.homeTeam.shortName.toUpperCase() === team.name.toUpperCase() ||
            m.awayTeam.shortName.toUpperCase() === team.name.toUpperCase()
        );

        // Prendre les 5 derniers (triés par index inversé pour les plus récents)
        const lastFive = ourMatches.slice(-5);

        return lastFive.map((m) => {
          const isHome = m.homeTeam.shortName.toUpperCase() === team.name.toUpperCase();
          const scoreUs = isHome ? m.homeScore : m.awayScore;
          const scoreThem = isHome ? m.awayScore : m.homeScore;
          const opponent = isHome ? m.awayTeam.shortName : m.homeTeam.shortName;

          let result: "win" | "draw" | "loss" = "draw";
          if (scoreUs !== null && scoreThem !== null) {
            if (scoreUs > scoreThem) result = "win";
            else if (scoreUs < scoreThem) result = "loss";
          }

          return {
            date: m.date || new Date().toISOString(),
            opponent,
            our_score: scoreUs ?? 0,
            their_score: scoreThem ?? 0,
            result,
          };
        });
      } catch (dofa_error) {
        console.warn("[stats] Error fetching DOFA recent matches:", dofa_error);
        // Continuer avec fallback
      }
    }

    // 4. Fallback : depuis championship_standings
    const { data: ourMatches } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id)
      .order("matchday_number", { ascending: false })
      .limit(10); // Prendre plus pour filtrer correctement

    if (!ourMatches || ourMatches.length === 0) {
      return [];
    }

    // Filtrer que les matchs où notre équipe a joué (home_team OU away_team)
    const teamMatches = ourMatches.filter(
      (m) =>
        (m.home_team?.toUpperCase() === team.name.toUpperCase()) ||
        (m.away_team?.toUpperCase() === team.name.toUpperCase())
    );

    // Prendre les 5 derniers
    return teamMatches
      .slice(0, 5)
      .map((m) => {
        const isHome = m.home_team?.toUpperCase() === team.name.toUpperCase();
        const scoreUs = isHome ? m.homeScore ?? 0 : m.awayScore ?? 0;
        const scoreThem = isHome ? m.awayScore ?? 0 : m.homeScore ?? 0;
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
 * Récupère les statistiques d'une équipe adversaire depuis DOFA (source officielle)
 * + les 5 derniers matchs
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

    console.log("[stats] getOpponentStats - Championship found:", {
      id: championship.id,
      name: championship.name,
      team_id: championship.team_id,
      opponentName,
      has_dofa_identifiers: !!(championship.dofa_cp_no && championship.dofa_phase && championship.dofa_poule),
      dofa_cp_no: championship.dofa_cp_no,
      dofa_phase: championship.dofa_phase,
      dofa_poule: championship.dofa_poule,
    });

    // 2. Essayer de récupérer les stats depuis DOFA si les identifiants existent
    let opponentTeamStats: TeamStats | undefined;
    let recentMatches: RecentMatch[] = [];

    if (championship.dofa_cp_no && championship.dofa_phase && championship.dofa_poule) {
      try {
        console.log("[stats] Fetching DOFA standings for opponent", {
          cpNo: championship.dofa_cp_no,
          phase: championship.dofa_phase,
          poule: championship.dofa_poule,
          opponentName,
        });

        // Récupérer tous les matchs DOFA
        const dofaMatches = await fetchAllPouleMatchesServer(
          championship.dofa_cp_no,
          championship.dofa_phase,
          championship.dofa_poule
        );

        console.log("[stats] DOFA matches fetched:", dofaMatches.length);

        // Parser les matchs
        const parsedMatches = parseDofaMatches(dofaMatches);

        console.log("[stats] Parsed matches:", parsedMatches.length);

        // Calculer le classement
        const standings = computeStandings(parsedMatches);

        console.log("[stats] Standings computed for opponent:", standings.map(s => ({ name: s.shortName, played: s.played, points: s.points })));

        // Chercher l'adversaire avec matching strict
        // 1. D'abord exact (===)
        let opponentStanding = standings.find(
          (s) => s.shortName.toUpperCase() === opponentName.toUpperCase()
        );

        // 2. Si pas trouvé, essayer avec includes (mais moins idéal)
        if (!opponentStanding) {
          opponentStanding = standings.find(
            (s) => s.shortName.toUpperCase().includes(opponentName.toUpperCase())
          );
          if (opponentStanding) {
            console.log("[stats] Found opponent with fuzzy match (includes):", opponentStanding.shortName);
          }
        }

        if (opponentStanding) {
          console.log("[stats] Found opponent in DOFA standings:", opponentStanding);
          opponentTeamStats = {
            rank: undefined,
            points: opponentStanding.points,
            played: opponentStanding.played,
            won: opponentStanding.won,
            drawn: opponentStanding.drawn,
            lost: opponentStanding.lost,
            goals_for: opponentStanding.goalsFor,
            goals_against: opponentStanding.goalsAgainst,
          };
        } else {
          console.log("[stats] Opponent not found in DOFA standings. Looking for:", opponentName, "Available teams:", standings.map(s => s.shortName));
        }

        // Récupérer les 5 derniers matchs de l'adversaire depuis DOFA
        const opponentMatches = parsedMatches.filter(
          (m) =>
            m.homeTeam.shortName.toUpperCase() === opponentName.toUpperCase() ||
            m.awayTeam.shortName.toUpperCase() === opponentName.toUpperCase()
        );

        const lastFive = opponentMatches.slice(-5);

        recentMatches = lastFive.map((m) => {
          const isHome = m.homeTeam.shortName.toUpperCase() === opponentName.toUpperCase();
          const scoreFor = isHome ? m.homeScore : m.awayScore;
          const scoreAgainst = isHome ? m.awayScore : m.homeScore;
          const opponent = isHome ? m.awayTeam.shortName : m.homeTeam.shortName;

          let result: "win" | "draw" | "loss" = "draw";
          if (scoreFor !== null && scoreAgainst !== null) {
            if (scoreFor > scoreAgainst) result = "win";
            else if (scoreFor < scoreAgainst) result = "loss";
          }

          return {
            date: m.date || new Date().toISOString(),
            opponent,
            our_score: scoreFor ?? 0,
            their_score: scoreAgainst ?? 0,
            result,
          };
        });
      } catch (dofa_error) {
        console.warn("[stats] Error fetching DOFA standings for opponent:", dofa_error);
        // Continuer avec le fallback
      }
    } else {
      console.log("[stats] No DOFA identifiers found, skipping DOFA lookup for opponent");
    }

    // 3. Si DOFA a réussi, retourner directement
    if (opponentTeamStats) {
      return {
        stats: opponentTeamStats,
        recentMatches: recentMatches.length > 0 ? recentMatches : undefined,
      };
    }

    // 4. Fallback : récupérer TOUS les matchs du championnat pour l'historique
    const { data: allMatches } = await supabase
      .from("championship_standings")
      .select("*")
      .eq("championship_id", championship.id);

    if (!allMatches || allMatches.length === 0) {
      return { stats: opponentTeamStats };
    }

    // 5. Filtrer les matchs de l'adversaire avec comparaison exacte
    const opponentMatchesDb = allMatches.filter(
      (match) =>
        (match.home_team?.toUpperCase() === opponentName.toUpperCase()) ||
        (match.away_team?.toUpperCase() === opponentName.toUpperCase())
    );

    // Dédupliquer les matchs (garder le plus récent si plusieurs versions existent)
    const uniqueMatches = Array.from(
      new Map(
        opponentMatchesDb.map((m) => [
          `${m.home_team}|${m.away_team}|${m.matchday_number}`,
          m,
        ])
      ).values()
    ).sort((a, b) => (b.matchday_number || 0) - (a.matchday_number || 0));

    // 6. Calculer les stats depuis les matchs du championnat si DOFA vide ou absent
    if (uniqueMatches.length > 0) {
      let won = 0,
        drawn = 0,
        lost = 0,
        goalsFor = 0,
        goalsAgainst = 0;

      uniqueMatches.forEach((match) => {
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
        played: uniqueMatches.length,
        won,
        drawn,
        lost,
        goals_for: goalsFor,
        goals_against: goalsAgainst,
      };
    }

    // 7. Prendre les 5 derniers matchs pour l'historique
    const lastFiveDb = uniqueMatches
      .slice(0, 5)
      .sort((a, b) => (a.matchday_number || 0) - (b.matchday_number || 0)); // Du plus ancien au plus récent

    const recentMatchesFb: RecentMatch[] = [];
    lastFiveDb.forEach((match) => {
      const isHome = match.home_team?.toUpperCase() === opponentName.toUpperCase();
      const scoreFor = isHome ? match.home_score ?? 0 : match.away_score ?? 0;
      const scoreAgainst = isHome ? match.away_score ?? 0 : match.home_score ?? 0;
      const opponent = isHome ? match.away_team : match.home_team;

      let result: "win" | "draw" | "loss" = "draw";
      if (scoreFor > scoreAgainst) result = "win";
      else if (scoreFor < scoreAgainst) result = "loss";

      recentMatchesFb.push({
        date: match.created_at,
        opponent: opponent ?? "Adversaire inconnu",
        our_score: scoreFor,
        their_score: scoreAgainst,
        result,
      });
    });

    return {
      stats: opponentTeamStats,
      recentMatches: recentMatchesFb.length > 0 ? recentMatchesFb : undefined,
    };
  } catch (error) {
    console.error("[stats] getOpponentStats error:", error);
    return {};
  }
}
