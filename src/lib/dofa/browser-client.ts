"use client";

/**
 * browser-client.ts — Client DOFA côté navigateur.
 *
 * L'API DOFA (api-dofa.fff.fr) bloque toutes les IP cloud.
 * Le navigateur appelle le proxy Vercel (/api/dofa-proxy) qui relaye
 * vers un VPS Scaleway (IP non bloquée) qui appelle l'API DOFA.
 *
 * Navigateur → Vercel → Scaleway VPS → api-dofa.fff.fr
 */

import { authFetch } from "@/lib/api-client";

async function dofaFetch(path: string): Promise<unknown> {
  const MAX_RETRIES = 3;
  let lastError = "";

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      // Attendre avant le retry (2s, puis 4s)
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }

    const proxyUrl = `/api/dofa-proxy?path=${encodeURIComponent(path)}`;
    const res = await authFetch(proxyUrl);
    if (res.ok) return await res.json();

    const body = await res.json().catch(() => ({}));
    lastError = body?.error || `Erreur ${res.status}`;

    // 401/403 = erreur auth, pas de retry
    if (res.status === 401 || res.status === 403) break;

    // 502 (DOFA 404/503) = API instable, retry
    if (res.status === 502) continue;

    // Autre erreur, pas de retry
    break;
  }

  throw new Error(lastError);
}

/** Normalise les réponses Hydra ou tableau nu en tableau. */
function normalize(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const m = (data as Record<string, unknown>)["hydra:member"];
    if (Array.isArray(m)) return m;
  }
  return [];
}

/** Extrait le chemin relatif de la page suivante depuis hydra:view.next */
function getNextPage(data: unknown): string | null {
  if (data && typeof data === "object") {
    const view = (data as Record<string, unknown>)["hydra:view"];
    if (view && typeof view === "object") {
      const next = (view as Record<string, unknown>)["hydra:next"];
      if (typeof next === "string") return next;
    }
  }
  return null;
}

// ─── Interfaces publiques ──────────────────────────────────────────────────

export interface ClubEngagement {
  cpNo: number;
  competitionName: string;
  /** "ch" = championnat, "co" = coupe, autre = compétition spéciale */
  competitionType: string;
  phase: number;
  poule: number;
  pouleName?: string;
}

export interface ClubTeam {
  number: number;
  categoryCode: string;
  categoryLabel: string;
  season: number;
  engagements: ClubEngagement[];
}

// ─── API publique ──────────────────────────────────────────────────────────

export interface ClubInfo {
  clNo: number;
  name: string;
  shortName: string;
}

/**
 * Résout un numéro de club : accepte le cl_no DOFA OU le numéro d'affiliation FFF.
 *
 * - Si < 100 000 → probablement un cl_no DOFA, on l'utilise directement
 * - Si >= 100 000 → probablement un numéro d'affiliation, on cherche via /api/clubs?cl_cod=
 *
 * Retourne le cl_no DOFA et le nom du club.
 */
export async function resolveClubNumber(input: number): Promise<ClubInfo> {
  // Les cl_no DOFA sont typiquement < 100 000, les numéros d'affiliation >= 100 000
  if (input >= 100_000) {
    // Recherche par numéro d'affiliation
    const data = await dofaFetch(`/api/clubs?cl_cod=${input}`);
    const items = normalize(data);
    if (items.length === 0) {
      throw new Error(`Aucun club trouvé avec le numéro d'affiliation ${input}`);
    }
    const club = items[0] as Record<string, unknown>;
    const clNo = typeof club.cl_no === "number" ? club.cl_no : 0;
    if (!clNo) throw new Error(`Club trouvé mais sans identifiant interne`);
    return {
      clNo,
      name: typeof club.name === "string" ? club.name : "Club",
      shortName: typeof club.short_name === "string" ? club.short_name : "Club",
    };
  }

  // cl_no DOFA direct — vérifier qu'il existe
  try {
    const data = await dofaFetch(`/api/clubs/${input}`);
    const club = data as Record<string, unknown>;
    return {
      clNo: input,
      name: typeof club.name === "string" ? club.name : "Club",
      shortName: typeof club.short_name === "string" ? club.short_name : "Club",
    };
  } catch {
    throw new Error(`Aucun club trouvé avec le numéro ${input}`);
  }
}

/**
 * Recherche un club par nom.
 * L'API DOFA retourne TOUS les clubs avec ce nom, peu importe la région.
 * Pour filtrer par région, l'utilisateur doit chercher un nom spécifique + région.
 * Endpoint : GET /api/clubs?name={query}
 */
export async function searchClubByName(query: string, liqueId?: number): Promise<ClubInfo[]> {
  try {
    // L'API DOFA ignore le paramètre 'ligue', donc on le retire
    // Les résultats incluent clubs de toute la France
    const params = new URLSearchParams();
    params.append("name", query);

    const path = `/api/clubs?${params.toString()}`;
    console.log("[searchClubByName] Calling API with path:", path, "liqueId:", liqueId);
    const data = await dofaFetch(path);
    console.log("[searchClubByName] API response count:", Array.isArray(data) ? data.length : (data && typeof data === "object" && "hydra:member" in data) ? (data as Record<string, unknown[]>)["hydra:member"]?.length : 0);

    const items = normalize(data);

    // Si l'utilisateur a sélectionné une région, essayer de filtrer côté client
    // (mais c'est une recherche approximative car on n'a pas le champ ligue dans tous les cas)
    const results = items
      .filter((item): item is Record<string, unknown> => item !== null && typeof item === "object")
      .map((club) => ({
        clNo: typeof club.cl_no === "number" ? club.cl_no : 0,
        name: typeof club.name === "string" ? club.name : "Club",
        shortName: typeof club.short_name === "string" ? club.short_name : "Club",
        liqueId: typeof club.ligue_id === "number" ? club.ligue_id
                 : typeof club.ligue === "number" ? club.ligue : undefined,
      }))
      .filter((c) => c.clNo > 0)
      // Filtrer par région côté client si on a l'info
      .filter((c) => !liqueId || c.liqueId === liqueId || !c.liqueId)
      .slice(0, 20);

    if (results.length === 0) {
      throw new Error("Aucun résultat");
    }
    return results;
  } catch (err) {
    // La recherche a échoué
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[searchClubByName] Failed:", msg);
    throw new Error(
      liqueId
        ? "Aucun club trouvé dans cette région avec ce nom."
        : "La recherche par nom de club n'est pas disponible. Utilisez le numéro d'affiliation (à 5-6 chiffres) à la place."
    );
  }
}

/**
 * Liste les équipes et leurs engagements (championnats, coupes) d'un club FFF.
 *
 * Accepte un cl_no DOFA OU un numéro d'affiliation FFF (résolution automatique).
 */
export async function fetchClubTeams(clNo: number): Promise<{ clubInfo: ClubInfo; teams: ClubTeam[] }> {
  // Résoudre le numéro si c'est un numéro d'affiliation
  const clubInfo = await resolveClubNumber(clNo);
  const data = await dofaFetch(`/api/clubs/${clubInfo.clNo}/equipes`);
  const items = normalize(data);

  const teams: ClubTeam[] = items
    .filter((item): item is Record<string, unknown> => item !== null && typeof item === "object")
    .map((item) => {
      const rawEngagements = Array.isArray(item.engagements) ? item.engagements : [];
      const engagements: ClubEngagement[] = rawEngagements
        .filter((eng): eng is Record<string, unknown> => eng !== null && typeof eng === "object")
        .map((eng) => {
          const competition = eng.competition && typeof eng.competition === "object"
            ? (eng.competition as Record<string, unknown>)
            : {};
          const poule = eng.poule && typeof eng.poule === "object"
            ? (eng.poule as Record<string, unknown>)
            : {};
          const phase = eng.phase && typeof eng.phase === "object"
            ? (eng.phase as Record<string, unknown>)
            : {};

          return {
            cpNo: typeof competition.cp_no === "number" ? competition.cp_no : 0,
            competitionName: typeof competition.name === "string" ? competition.name : "Compétition",
            competitionType: typeof competition.type === "string" ? competition.type : "ch",
            phase: typeof phase.number === "number" ? phase.number : 1,
            poule: typeof poule.stage_number === "number" ? poule.stage_number : 1,
            pouleName: typeof poule.name === "string" ? poule.name : undefined,
          };
        })
        .filter((e) => e.cpNo > 0);

      return {
        number: typeof item.number === "number" ? item.number : 0,
        categoryCode: typeof item.category_code === "string" ? item.category_code : "",
        categoryLabel:
          typeof item.category_label === "string"
            ? item.category_label
            : typeof item.category_code === "string"
            ? item.category_code
            : "",
        season: typeof item.season === "number" ? item.season : 0,
        engagements,
      };
    });

  return { clubInfo, teams };
}

/**
 * Charge TOUS les matchs d'une poule avec pagination automatique.
 *
 * Endpoint : GET /api/compets/{cpNo}/phases/{phase}/poules/{poule}/matchs.json?filter=
 * Pagination via hydra:view.next dans la réponse.
 *
 * @param onProgress Callback optionnel appelé à chaque page chargée (pageIndex, totalSoFar)
 */
export async function fetchAllPouleMatches(
  cpNo: number,
  phase: number,
  poule: number,
  onProgress?: (pageIndex: number, totalSoFar: number) => void
): Promise<unknown[]> {
  let allItems: unknown[] = [];
  let path: string | null =
    `/api/compets/${cpNo}/phases/${phase}/poules/${poule}/matchs`;
  let pageIndex = 0;

  while (path) {
    const data = await dofaFetch(path);
    const items = normalize(data);
    allItems = allItems.concat(items);
    pageIndex++;
    onProgress?.(pageIndex, allItems.length);
    path = getNextPage(data);
  }

  return allItems;
}

/**
 * Charge le classement officiel d'une poule.
 *
 * Endpoint : GET /api/compets/{cpNo}/phases/{phase}/poules/{poule}/classement_journees.json?filter=
 */
export async function fetchPouleStandings(
  cpNo: number,
  phase: number,
  poule: number
): Promise<unknown[]> {
  const data = await dofaFetch(
    `/api/compets/${cpNo}/phases/${phase}/poules/${poule}/classement_journees`
  );
  return normalize(data);
}
