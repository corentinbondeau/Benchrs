import "server-only";

import { extractDofaPagination } from "@/lib/dofa/pagination";

/**
 * Client DOFA côté serveur.
 *
 * L'API DOFA bloque toutes les IP cloud (Vercel, AWS, GCP…). Le seul chemin
 * autorisé est le micro-proxy Scaleway (IP hébergeur classique non bloquée) :
 * `DOFA_PROXY_URL`, défaut `http://51.15.108.73:3456`.
 *
 * Utilisé par le cron hebdomadaire de rafraîchissement des poules. Le
 * navigateur passe, lui, par `/api/dofa-proxy` (même proxy).
 */

const PROXY_BASE = (process.env.DOFA_PROXY_URL || "http://51.15.108.73:3456").replace(/\/$/, "");

const ALLOWED_PREFIXES = ["/api/compets/"];

const MAX_PAGES = 30;
const REQUEST_TIMEOUT_MS = 20_000;

export class DofaServerFetchError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "DofaServerFetchError";
  }
}

function assertAllowed(path: string): void {
  if (!ALLOWED_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    throw new DofaServerFetchError(`Chemin DOFA non autorisé : ${path}`);
  }
}

/** Convertit une URL hydra (parfois absolue vers api-dofa) en chemin proxy. */
function toProxyPath(url: string): string {
  if (url.startsWith("/api/")) return url;
  try {
    const parsed = new URL(url);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    throw new DofaServerFetchError(`URL de pagination invalide : ${url}`);
  }
}

async function fetchProxyJson(path: string): Promise<unknown> {
  assertAllowed(path);

  const url = `${PROXY_BASE}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || contentType.includes("text/html")) {
      const body = await res.text().catch(() => "");
      console.error(`[dofa-server] ${path} → HTTP ${res.status}: ${body.slice(0, 200)}`);
      throw new DofaServerFetchError(`L'API FFF a répondu HTTP ${res.status}.`, res.status);
    }

    return await res.json();
  } catch (err) {
    if (err instanceof DofaServerFetchError) throw err;
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("abort")) {
      throw new DofaServerFetchError("L'API FFF n'a pas répondu à temps.");
    }
    throw new DofaServerFetchError(`Impossible de contacter l'API FFF : ${msg}`);
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeMembers(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const member = (data as Record<string, unknown>)["hydra:member"];
    if (Array.isArray(member)) return member;
  }
  return [];
}

/**
 * Charge TOUS les matchs d'une poule (pagination automatique).
 * Retourne le tableau brut DOFA, prêt pour `validateIngestPayload`.
 */
export async function fetchAllPouleMatchesServer(
  cpNo: number,
  phase: number,
  poule: number
): Promise<unknown[]> {
  let path: string | null = `/api/compets/${cpNo}/phases/${phase}/poules/${poule}/matchs`;
  const all: unknown[] = [];
  let pages = 0;

  while (path) {
    const data = await fetchProxyJson(path);
    all.push(...normalizeMembers(data));
    pages += 1;
    if (pages >= MAX_PAGES) break;
    const next = extractDofaPagination(data).nextUrl;
    path = next ? toProxyPath(next) : null;
  }

  return all;
}

/** Charge le classement officiel d'une poule (optionnel, non bloquant). */
export async function fetchPouleStandingsServer(
  cpNo: number,
  phase: number,
  poule: number
): Promise<unknown[]> {
  const data = await fetchProxyJson(
    `/api/compets/${cpNo}/phases/${phase}/poules/${poule}/classement_journees`
  );
  return normalizeMembers(data);
}
