"use client";

import { useState, useEffect, useRef } from "react";
import { authFetch } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDofaKickoff } from "@/lib/dofa/format";
import { toast } from "sonner";
import { Plus, Loader2, Check, Trash2, CalendarDays, Flag, RotateCcw } from "lucide-react";
import type { DofaJournee } from "@/lib/dofa/poule-journees";

export interface PoolTeam {
  cl_no: number;
  number: number;
  team_name: string;
}

export interface PouleMatch {
  id: string;
  matchday: number | null;
  home_team: string;
  away_team: string;
  home_cl_no: number | null;
  home_team_number: number | null;
  away_cl_no: number | null;
  away_team_number: number | null;
  home_score: number | null;
  away_score: number | null;
  kickoff: string | null;
  location: string | null;
  postponed: boolean;
  home_is_forfeit: boolean;
  away_is_forfeit: boolean;
  source: string;
  dofa_ma_no: number | null;
  /** Le score provient de la page Match (événement lié) : lecture seule ici. */
  from_agenda?: boolean;
}

interface PouleResultsCardProps {
  championshipId: string;
  teams: PoolTeam[];
  matches: PouleMatch[];
  isCoach: boolean;
  /** Liste officielle des journées collée depuis le site (`poule_journees`).
   *  Quand elle est fournie, les résultats sont groupés/étiquetés par
   *  journée réelle du site au lieu du numéro brut des matchs. */
  journees?: DofaJournee[];
  /** Recharge les championnats (classement recalculé côté serveur). */
  onChanged: () => Promise<void> | void;
}

/**
 * Affichage d'un coup d'envoi importé de la FFF.
 *
 * ⚠️ Le `kickoff` stocké est un INSTANT UTC ("2026-09-06T13:00:00.000Z" =
 * 15h00 à Paris en septembre) : il ne faut JAMAIS le découper à la main,
 * sous peine d'afficher l'heure UTC au coach (2 h de décalage en été). Le
 * formatage applique le fuseau du lecteur, comme le reste de l'application
 * pour `events.event_date`.
 */
const fmtKickoff = formatDofaKickoff;

function teamKey(t: PoolTeam): string {
  return `${t.cl_no}/${t.number}`;
}

interface ScoreDraft {
  h: string;
  a: string;
  forfeit: "none" | "home" | "away";
}

const EMPTY_DRAFT: ScoreDraft = { h: "", a: "", forfeit: "none" };

export default function PouleResultsCard({
  championshipId,
  teams,
  matches,
  isCoach,
  journees = [],
  onChanged,
}: PouleResultsCardProps) {
  const [drafts, setDrafts] = useState<Record<string, ScoreDraft>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Génération de la poule complète (aller/retour, équipes déjà connues).
  const [generating, setGenerating] = useState(false);

  // Dialog d'ajout manuel.
  const [addOpen, setAddOpen] = useState(false);
  const [addHomeKey, setAddHomeKey] = useState("");
  const [addAwayKey, setAddAwayKey] = useState("");
  const [addH, setAddH] = useState("");
  const [addA, setAddA] = useState("");
  const [addNp, setAddNp] = useState(false);
  const [addMatchday, setAddMatchday] = useState("");
  const [addSaving, setAddSaving] = useState(false);

  // Track pour détecter les changements de forfait (pour auto-save)
  const prevForfeitRef = useRef<Record<string, "none" | "home" | "away">>({});

  // Détecte les changements de forfait et déclenche l'enregistrement
  useEffect(() => {
    // Parcourir tous les matchs et voir si le forfait a changé
    matches.forEach((m) => {
      const draft = draftOf(m);
      const prevForfeit = prevForfeitRef.current[m.id] ?? "none";
      
      if (draft.forfeit !== "none" && draft.forfeit !== prevForfeit) {
        // Forfait a changé → enregistrer
        console.log(`[useEffect] Forfait changé pour ${m.id}: ${prevForfeit} → ${draft.forfeit}`);
        saveMatch(m);
        prevForfeitRef.current[m.id] = draft.forfeit;
      } else if (draft.forfeit === "none") {
        // Réinitialiser le tracking
        prevForfeitRef.current[m.id] = "none";
      }
    });
  }, [drafts, matches]);

  const draftOf = (m: PouleMatch): ScoreDraft =>
    drafts[m.id] ?? {
      h: m.home_score != null ? String(m.home_score) : "",
      a: m.away_score != null ? String(m.away_score) : "",
      forfeit: m.home_is_forfeit ? "home" : m.away_is_forfeit ? "away" : "none",
    };

  const clearDraft = (id: string) =>
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

  const updateDraft = (id: string, patch: Partial<ScoreDraft>) =>
    setDrafts((prev) => ({ ...prev, [id]: { ...draftOf2(prev, id), ...patch } }));

  // `draftOf` lit les props (matches), introuvable depuis le setter précédent :
  // on reconstruit le brouillon courant depuis l'état ET le match correspondant.
  function draftOf2(prev: Record<string, ScoreDraft>, id: string): ScoreDraft {
    if (prev[id]) return prev[id];
    const m = matches.find((x) => x.id === id);
    if (!m) return EMPTY_DRAFT;
    return {
      h: m.home_score != null ? String(m.home_score) : "",
      a: m.away_score != null ? String(m.away_score) : "",
      forfeit: m.home_is_forfeit ? "home" : m.away_is_forfeit ? "away" : "none",
    };
  }

  function parseScore(prev: ScoreDraft, side: "h" | "a"): number | null {
    if (prev.forfeit !== "none") return null;
    const raw = prev[side === "h" ? "h" : "a"];
    const value = Number(raw);
    if (raw === "" || !Number.isInteger(value) || value < 0) return null;
    return value;
  }

  async function saveMatch(m: PouleMatch) {
    const draft = draftOf(m);
    console.log(`[saveMatch] id=${m.id}, forfeit=${draft.forfeit}, h=${draft.h}, a=${draft.a}`);
    const homeScore = parseScore(draft, "h");
    const awayScore = parseScore(draft, "a");

    // Si forfait, appliquer 3-0 ou 0-3
    let finalHomeScore: number | null = null;
    let finalAwayScore: number | null = null;
    let homeIsForfeit = false;
    let awayIsForfeit = false;

    if (draft.forfeit === "home") {
      finalHomeScore = 0;
      finalAwayScore = 3;
      homeIsForfeit = true;
    } else if (draft.forfeit === "away") {
      finalHomeScore = 3;
      finalAwayScore = 0;
      awayIsForfeit = true;
    } else if (homeScore !== null && awayScore !== null) {
      finalHomeScore = homeScore;
      finalAwayScore = awayScore;
    } else {
      console.log(`[saveMatch ERROR] Pas assez d'infos: forfeit=${draft.forfeit}, homeScore=${homeScore}, awayScore=${awayScore}`);
      toast.error("Saisissez deux scores entiers.");
      return;
    }

    setBusyId(m.id);
    try {
      const res = await authFetch("/api/championships/standings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: m.id,
          championship_id: championshipId,
          home_score: finalHomeScore,
          away_score: finalAwayScore,
          home_is_forfeit: homeIsForfeit,
          away_is_forfeit: awayIsForfeit,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erreur lors de l'enregistrement du score.");
        return;
      }
      clearDraft(m.id);
      toast.success("Score enregistré.");
      await onChanged();
    } catch {
      toast.error("Impossible de contacter le serveur. Réessayez.");
    } finally {
      setBusyId(null);
    }
  }

  async function clearScore(m: PouleMatch) {
    // Effacer les scores ET le forfait sans supprimer le match
    setBusyId(m.id);
    try {
      const res = await authFetch("/api/championships/standings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: m.id,
          championship_id: championshipId,
          home_score: null,
          away_score: null,
          home_is_forfeit: false,
          away_is_forfeit: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erreur lors de l'effacement du score.");
        return;
      }
      clearDraft(m.id);
      toast.success("Score effacé.");
      await onChanged();
    } catch {
      toast.error("Impossible de contacter le serveur. Réessayez.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeMatch(m: PouleMatch) {
    if (!window.confirm(`Supprimer le match ${m.home_team} - ${m.away_team} ?`)) return;
    setBusyId(m.id);
    try {
      const res = await authFetch("/api/championships/standings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: m.id, championship_id: championshipId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erreur lors de la suppression.");
        return;
      }
      clearDraft(m.id);
      toast.success("Match supprimé.");
      await onChanged();
    } catch {
      toast.error("Impossible de contacter le serveur. Réessayez.");
    } finally {
      setBusyId(null);
    }
  }

  function resetAdd() {
    setAddHomeKey("");
    setAddAwayKey("");
    setAddH("");
    setAddA("");
    setAddNp(false);
    setAddMatchday("");
    setAddSaving(false);
  }

  function teamByKey(key: string): PoolTeam | undefined {
    return teams.find((t) => teamKey(t) === key);
  }

  async function submitAdd() {
    if (!addHomeKey || !addAwayKey) {
      toast.error("Choisissez les deux équipes.");
      return;
    }
    if (addHomeKey === addAwayKey) {
      toast.error("Les deux équipes doivent être différentes.");
      return;
    }
    const home = teamByKey(addHomeKey);
    const away = teamByKey(addAwayKey);
    if (!home || !away) return;

    let hScore: number | null = null;
    let aScore: number | null = null;
    if (!addNp) {
      hScore = Number(addH);
      aScore = Number(addA);
      if (
        !Number.isInteger(hScore) ||
        !Number.isInteger(aScore) ||
        hScore < 0 ||
        aScore < 0
      ) {
        toast.error("Saisissez deux scores entiers (ou cochez « Non joué »).");
        return;
      }
    }

    setAddSaving(true);
    try {
      const res = await authFetch("/api/championships/standings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          championship_id: championshipId,
          home_team: home.team_name,
          away_team: away.team_name,
          home_cl_no: home.cl_no,
          home_team_number: home.number,
          away_cl_no: away.cl_no,
          away_team_number: away.number,
          home_score: hScore,
          away_score: aScore,
          matchday_number: addMatchday.trim() ? Number(addMatchday) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erreur lors de l'ajout du résultat.");
        return;
      }
      toast.success("Résultat ajouté.");
      setAddOpen(false);
      resetAdd();
      await onChanged();
    } catch {
      toast.error("Impossible de contacter le serveur. Réessayez.");
    } finally {
      setAddSaving(false);
    }
  }

  async function generatePool() {
    setGenerating(true);
    try {
      const res = await authFetch("/api/championships/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ championship_id: championshipId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erreur lors de la génération de la poule.");
        return;
      }
      if (data.generated > 0) {
        toast.success(`${data.generated} match(s) de poule généré(s).`);
      } else if (data.message) {
        toast.info(data.message);
      } else {
        toast.info("La poule est déjà complète.");
      }
      await onChanged();
    } catch {
      toast.error("Impossible de contacter le serveur. Réessayez.");
    } finally {
      setGenerating(false);
    }
  }

  // ── Groupement par journée réelle du site ─────────────────────────────
  // Quand la liste officielle des journées (`journees`, collée depuis la
  // page `/poule_journees`) est fournie, les résultats sont présentés par
  // journée réelle : chaque groupe porte l'étiquette officielle (nom + date
  // du site) au lieu du numéro brute des matchs. Toujours conservé hors
  // groupe pour les matchs sans journée ou hors liste.
  const journeeByNumber = new Map(journees.map((j) => [j.number, j]));

  interface MatchGroup {
    matchday: number | null;
    matches: PouleMatch[];
  }

  function buildGroups(list: PouleMatch[]): MatchGroup[] {
    const groups: MatchGroup[] = [];
    for (const m of list) {
      const last = groups[groups.length - 1];
      if (last && last.matchday === m.matchday) {
        last.matches.push(m);
      } else {
        groups.push({ matchday: m.matchday, matches: [m] });
      }
    }
    return groups;
  }

  function groupTitle(g: MatchGroup): { title: string; date: string | null } {
    if (g.matchday == null) {
      return { title: "Matchs sans journée", date: null };
    }
    const journee = journeeByNumber.get(g.matchday);
    if (journee) {
      const name = journee.name && journee.name !== String(journee.number) ? journee.name : null;
      return {
        title: name ?? `Journée ${journee.number}`,
        date: journee.date ? fmtKickoff(journee.date) : null,
      };
    }
    return { title: `Journée ${g.matchday}`, date: null };
  }

  const groupMatches = (g: MatchGroup) =>
    g.matches.map((m) => {
      const draft = draftOf(m);
      const busy = busyId === m.id;
      return (
        <div key={m.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
          <div className="w-16 shrink-0 text-xs text-muted-foreground leading-tight">
            {fmtKickoff(m.kickoff) && <div>{fmtKickoff(m.kickoff)}</div>}
          </div>
          <div className="flex-1 min-w-0 leading-tight">
            <div className="flex items-center gap-2 font-medium">
              <span className="truncate">{m.home_team}</span>
              {m.from_agenda && m.home_score != null && m.away_score != null && !isCoach ? (
                <>
                  <span className="font-semibold whitespace-nowrap">{m.home_score}</span>
                  <span className="text-muted-foreground">-</span>
                  <span className="font-semibold whitespace-nowrap">{m.away_score}</span>
                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                </>
                ) : isCoach ? (
                 <div className="flex items-center gap-1.5">
                   {draft.forfeit !== "none" ? (
                     <>
                       <span className="text-xs font-semibold text-red-600">Forfait</span>
                       <span className="text-muted-foreground">-</span>
                       <span className="text-xs font-semibold">
                         {draft.forfeit === "home" ? "0 - 3" : "3 - 0"}
                       </span>
                     </>
                   ) : (
                     <>
                       <Input
                         className="w-10 h-7 text-center text-sm p-0"
                         type="number"
                         min={0}
                         inputMode="numeric"
                         disabled={busy}
                         value={draft.h}
                         onChange={(e) => updateDraft(m.id, { h: e.target.value })}
                         onBlur={() => {
                           if (draft.h !== "" && draft.a !== "" && !busy) {
                             saveMatch(m);
                           }
                         }}
                       />
                       <span className="text-muted-foreground">-</span>
                       <Input
                         className="w-10 h-7 text-center text-sm p-0"
                         type="number"
                         min={0}
                         inputMode="numeric"
                         disabled={busy}
                         value={draft.a}
                         onChange={(e) => updateDraft(m.id, { a: e.target.value })}
                         onBlur={() => {
                           if (draft.h !== "" && draft.a !== "" && !busy) {
                             saveMatch(m);
                           }
                         }}
                       />
                     </>
                   )}
                 </div>
               ) : (
                <>
                  {m.home_score != null && m.away_score != null ? (
                    <>
                      <span className="font-semibold whitespace-nowrap">{m.home_score}</span>
                      <span className="text-muted-foreground">-</span>
                      <span className="font-semibold whitespace-nowrap">{m.away_score}</span>
                    </>
                  ) : (
                    <Badge variant="outline" className="text-xs">
                      {m.postponed
                        ? "Reporté"
                        : m.home_is_forfeit || m.away_is_forfeit
                          ? "Forfait"
                          : "Non joué"}
                    </Badge>
                  )}
                </>
              )}
              <span className="truncate text-muted-foreground">{m.away_team}</span>
            </div>
          </div>
          {isCoach && (
            <div className="flex items-center gap-1.5 shrink-0">
              <Select value={draft.forfeit} onValueChange={(v) => {
                updateDraft(m.id, { forfeit: v as "none" | "home" | "away" });
                // Auto-save sera déclenché par le useEffect qui détecte les changements de forfait
              }} disabled={busy}>
                <SelectTrigger className="w-20 h-7 text-xs p-0.5">
                  <SelectValue placeholder="Normal" />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="none">Normal</SelectItem>
                  <SelectItem value="home">
                    <span className="text-red-600">{m.home_team} forfait</span>
                  </SelectItem>
                  <SelectItem value="away">
                    <span className="text-red-600">{m.away_team} forfait</span>
                  </SelectItem>
                </SelectContent>
              </Select>
              {(m.home_score != null || m.away_score != null || draft.forfeit !== "none") && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Effacer le score"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => clearScore(m)}
                  disabled={busy}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              )}
              {m.source === "manual" && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Supprimer"
                  className="text-destructive"
                  onClick={() => removeMatch(m)}
                  disabled={busy}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}
        </div>
      );
    });

  const grouped = journees.length > 0 ? buildGroups(matches) : null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base flex items-center gap-2">
            Résultats de la poule
            <Badge variant="outline" className="text-xs">
              {matches.length}
            </Badge>
          </CardTitle>
          {isCoach && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={generatePool}
                disabled={generating}
                title="Génère le calendrier aller/retour complet de la poule à partir des équipes déjà connues"
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-1" />
                )}
                Générer la poule
              </Button>
              <Dialog
                open={addOpen}
                onOpenChange={(open) => {
                  setAddOpen(open);
                  if (!open) resetAdd();
                }}
              >
                <DialogTrigger render={<Button variant="primary" size="sm" />}>
                  <Plus className="h-4 w-4 mr-1" />
                  Ajouter un résultat
                </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Ajouter un résultat de poule</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <p className="text-xs text-muted-foreground">
                    Renseignez le score des matchs des autres équipes de la poule : le
                    classement ci-dessus est recalculé automatiquement.
                  </p>
                  <div className="space-y-2">
                    <Label>Équipe domicile</Label>
                    <Select value={addHomeKey} onValueChange={(v) => setAddHomeKey(v ?? "")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir une équipe" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map((t) => (
                          <SelectItem key={teamKey(t)} value={teamKey(t)}>
                            {t.team_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Équipe extérieure</Label>
                    <Select value={addAwayKey} onValueChange={(v) => setAddAwayKey(v ?? "")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir une équipe" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams
                          .filter((t) => teamKey(t) !== addHomeKey)
                          .map((t) => (
                            <SelectItem key={teamKey(t)} value={teamKey(t)}>
                              {t.team_name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Score domicile</Label>
                      <Input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        disabled={addNp}
                        value={addH}
                        onChange={(e) => setAddH(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Score extérieur</Label>
                      <Input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        disabled={addNp}
                        value={addA}
                        onChange={(e) => setAddA(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="add-np"
                      checked={addNp}
                      onCheckedChange={(v) => setAddNp(v === true)}
                    />
                    <Label htmlFor="add-np" className="font-normal text-sm">
                      Match non joué (reporté / à venir)
                    </Label>
                  </div>
                  <div className="space-y-2">
                    <Label>Journée (optionnel)</Label>
                    <Input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      placeholder="Ex : 7"
                      value={addMatchday}
                      onChange={(e) => setAddMatchday(e.target.value)}
                    />
                  </div>
                  <Button
                    onClick={submitAdd}
                    disabled={addSaving}
                    className="w-full bg-[var(--color-primary-blue)] text-white hover:bg-[var(--color-primary-blue)]/90 font-semibold"
                  >
                    {addSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Enregistrement...
                      </>
                    ) : (
                      "Ajouter"
                    )}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {matches.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground text-center">
            {isCoach
              ? "Aucun résultat en base. Ajoutez les scores des autres matchs de la poule pour tenir le classement à jour."
              : "Aucun résultat enregistré pour le moment."}
          </p>
        ) : (
          <div className="divide-y">
            {grouped ? (
              grouped.map((g) => {
                const header = groupTitle(g);
                return (
                  <div key={g.matchday ?? "null"}>
                    <div className="flex items-baseline justify-between px-4 py-1.5 bg-muted/40 border-b">
                      <span className="text-xs font-semibold text-foreground">{header.title}</span>
                      {header.date && (
                        <span className="text-xs text-muted-foreground">{header.date}</span>
                      )}
                    </div>
                    <div className="divide-y">{groupMatches(g)}</div>
                  </div>
                );
              })
            ) : (
              matches.map((m) => {
                const draft = draftOf(m);
                const busy = busyId === m.id;
                return (
                  <div key={m.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <div className="w-16 shrink-0 text-xs text-muted-foreground leading-tight">
                      {m.matchday != null && <div>J{m.matchday}</div>}
                      {fmtKickoff(m.kickoff) && <div>{fmtKickoff(m.kickoff)}</div>}
                    </div>
                    <div className="flex-1 min-w-0 leading-tight">
                      <div className="flex items-center gap-2 font-medium">
                        <span className="truncate">{m.home_team}</span>
                        {m.from_agenda && m.home_score != null && m.away_score != null && !isCoach ? (
                          <>
                            <span className="font-semibold whitespace-nowrap">{m.home_score}</span>
                            <span className="text-muted-foreground">-</span>
                            <span className="font-semibold whitespace-nowrap">{m.away_score}</span>
                            <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                          </>
                        ) : isCoach ? (
                          <div className="flex items-center gap-1.5">
                            {draft.forfeit !== "none" ? (
                              <>
                                <span className="text-xs font-semibold text-red-600">Forfait</span>
                                <span className="text-muted-foreground">-</span>
                                <span className="text-xs font-semibold">
                                  {draft.forfeit === "home" ? "0 - 3" : "3 - 0"}
                                </span>
                              </>
                            ) : (
                              <>
                                <Input
                                  className="w-10 h-7 text-center text-sm p-0"
                                  type="number"
                                  min={0}
                                  inputMode="numeric"
                                  disabled={busy}
                                  value={draft.h}
                                  onChange={(e) => updateDraft(m.id, { h: e.target.value })}
                                  onBlur={() => {
                                    if (draft.h !== "" && draft.a !== "" && !busy) {
                                      saveMatch(m);
                                    }
                                  }}
                                />
                                <span className="text-muted-foreground">-</span>
                                <Input
                                  className="w-10 h-7 text-center text-sm p-0"
                                  type="number"
                                  min={0}
                                  inputMode="numeric"
                                  disabled={busy}
                                  value={draft.a}
                                  onChange={(e) => updateDraft(m.id, { a: e.target.value })}
                                  onBlur={() => {
                                    if (draft.h !== "" && draft.a !== "" && !busy) {
                                      saveMatch(m);
                                    }
                                  }}
                                />
                              </>
                            )}
                          </div>
                        ) : (
                          <>
                            {m.home_score != null && m.away_score != null ? (
                              <>
                                <span className="font-semibold whitespace-nowrap">{m.home_score}</span>
                                <span className="text-muted-foreground">-</span>
                                <span className="font-semibold whitespace-nowrap">{m.away_score}</span>
                              </>
                            ) : (
                              <Badge variant="outline" className="text-xs">
                                {m.postponed
                                  ? "Reporté"
                                  : m.home_is_forfeit || m.away_is_forfeit
                                    ? "Forfait"
                                    : "Non joué"}
                              </Badge>
                            )}
                          </>
                        )}
                        <span className="truncate text-muted-foreground">{m.away_team}</span>
                      </div>
                    </div>
                    {isCoach && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Select value={draft.forfeit} onValueChange={(v) => {
                          updateDraft(m.id, { forfeit: v as "none" | "home" | "away" });
                          // Auto-save sera déclenché par le useEffect qui détecte les changements de forfait
                        }} disabled={busy}>
                          <SelectTrigger className="w-20 h-7 text-xs p-0.5">
                            <SelectValue placeholder="Normal" />
                          </SelectTrigger>
                          <SelectContent align="end">
                            <SelectItem value="none">Normal</SelectItem>
                            <SelectItem value="home">
                              <span className="text-red-600">{m.home_team} forfait</span>
                            </SelectItem>
                            <SelectItem value="away">
                              <span className="text-red-600">{m.away_team} forfait</span>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        {(m.home_score != null || m.away_score != null || draft.forfeit !== "none") && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Effacer le score"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => clearScore(m)}
                            disabled={busy}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {m.source === "manual" && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Supprimer"
                            className="text-destructive"
                            onClick={() => removeMatch(m)}
                            disabled={busy}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}