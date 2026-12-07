"use client";

import { useCallback, useEffect, useState } from "react";
import { useTeam } from "@/lib/team";
import { authFetch } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Plus, Loader2, AlertTriangle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { DofaJournee } from "@/lib/dofa/poule-journees";
import { currentSeasonLabel } from "@/lib/goals";
import PouleResultsCard, { type PouleMatch } from "@/components/championship/PouleResultsCard";
import { FFFImportWizard } from "@/components/championship/FFFImportWizard";

interface Championship {
  id: string;
  name: string;
  season: string;
  level: string | null;
  teams: ChampionshipTeam[];
  matches?: PouleMatch[];
  dofa_cp_no?: number | null;
  dofa_phase?: number | null;
  dofa_poule?: number | null;
  dofa_cl_no?: number | null;
  dofa_team_number?: number | null;
  last_imported_at?: string | null;
  standings_coverage?: "full" | "partial";
  standings_source?: "official" | "computed";
  team_name?: string | null;
  journees?: DofaJournee[] | null;
}

interface ChampionshipTeam {
  id: string;
  cl_no?: number;
  number?: number;
  team_name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  points: number;
}

export default function ChampionshipPage() {
  const { currentTeam, userRole } = useTeam();
  const isCoach = userRole === "coach" || userRole === "owner";
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);

  // Création d'un nouveau championnat (nom/saison/niveau uniquement).
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createSeason, setCreateSeason] = useState(() => currentSeasonLabel());
  const [createLevel, setCreateLevel] = useState("");
  const [creating, setCreating] = useState(false);

  // État pour le dialog de suppression
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const teamId = currentTeam?.id;
  const loadChampionships = useCallback(async (): Promise<Championship[]> => {
    if (!teamId) return [];
    const data = (await authFetch(`/api/championships?team_id=${teamId}`).then((r) => r.json())) as Championship[];
    return data;
  }, [teamId]);

  useEffect(() => {
    let cancelled = false;
    loadChampionships().then((data) => {
      if (cancelled) return;
      setChampionships(data);
      if (data.length > 0) {
        setSelectedId((prev) => (prev && data.some((c) => c.id === prev) ? prev : data[0].id));
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [loadChampionships]);

  if (!currentTeam) return null;

  async function handleCreateChampionship() {
    if (!createName.trim()) {
      toast.error("Entrez un nom de championnat");
      return;
    }
    setCreating(true);
    try {
      const res = await authFetch("/api/championships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: createName.trim(),
          season: createSeason,
          level: createLevel || null,
          team_id: currentTeam!.id,
        }),
      });
      if (!res.ok) {
        toast.error("Erreur lors de la création du championnat");
        return;
      }
      const championship = await res.json();
      toast.success("Championnat créé");
      setCreateOpen(false);
      setCreateName("");
      setCreateSeason(currentSeasonLabel());
      setCreateLevel("");
      const data = await authFetch(`/api/championships?team_id=${currentTeam!.id}`).then((r) => r.json());
      setChampionships(data);
      setSelectedId(championship.id);
    } catch {
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteChampionship(id: string) {
    try {
      const res = await authFetch(`/api/championships?id=${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Erreur lors de la suppression");
      }

      toast.success("Championnat supprimé");
      const data = await authFetch(`/api/championships?team_id=${currentTeam!.id}`).then((r) => r.json());
      setChampionships(data);
      if (selectedId === id) {
        setSelectedId(data.length > 0 ? data[0].id : "");
      }
      setDeleteDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur lors de la suppression");
    }
  }

  const selected = championships.find((c) => c.id === selectedId);
  const sortedTeams = selected
    ? [...selected.teams].sort(
        (a, b) =>
          b.points - a.points ||
          b.goals_for - b.goals_against - (a.goals_for - a.goals_against)
      )
    : [];

  if (loading) {
    return (
      <div className="section-gap">
        <h1 className="text-2xl font-bold">Championnat</h1>
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  return (
    <div className="section-gap">
      {/* En-tête */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold">Championnat</h1>
          <p className="text-sm text-muted-foreground mt-1">Classement et résultats</p>
        </div>
        {isCoach && (
          <div className="flex gap-2 flex-wrap">
            {/* Import FFF — wizard 3 clics */}
            <FFFImportWizard
              teamId={currentTeam.id}
              onImported={() => loadChampionships().then((data) => setChampionships(data))}
              defaultClNo={selected?.dofa_cl_no ?? undefined}
            />

            {/* Dialog Nouveau championnat */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger render={<Button variant="outline" />}>
                <Plus className="h-4 w-4 mr-1" />
                Nouveau championnat
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Nouveau championnat</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Nom du championnat *</Label>
                    <Input
                      value={createName}
                      onChange={(e) => setCreateName(e.target.value)}
                      placeholder="Ex: District D1 Senior"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Saison</Label>
                      <Input value={createSeason} onChange={(e) => setCreateSeason(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Niveau</Label>
                      <Input
                        value={createLevel}
                        onChange={(e) => setCreateLevel(e.target.value)}
                        placeholder="Ex: District"
                      />
                    </div>
                  </div>
                  <Button
                    onClick={handleCreateChampionship}
                    disabled={creating || !createName.trim()}
                    className="w-full bg-[var(--color-primary-blue)] text-white font-semibold"
                  >
                    {creating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Création...
                      </>
                    ) : (
                      "Créer"
                    )}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>

      {/* Liste des championnats */}
      {championships.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Trophy className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg">Aucun championnat</h3>
            <p className="text-muted-foreground text-sm mt-1">
              {isCoach
                ? "Cliquez sur « Importer depuis la FFF » pour commencer, ou créez un championnat manuellement."
                : "Pas encore de championnat."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Sélecteur de championnats */}
          <div className="mb-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-lg font-semibold">Mes championnats</h2>
              {isCoach && (
                <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-[var(--color-primary-blue)] hover:bg-[var(--color-primary-blue)]/90">
                      <Plus className="h-4 w-4 mr-1" />
                      Nouveau championnat
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Créer un championnat</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Nom du championnat</Label>
                        <Input
                          id="name"
                          type="text"
                          placeholder="Ex: Division 2"
                          value={createName}
                          onChange={(e) => setCreateName(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="season">Saison</Label>
                        <Input
                          id="season"
                          type="text"
                          value={createSeason}
                          onChange={(e) => setCreateSeason(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="level">Niveau (optionnel)</Label>
                        <Input
                          id="level"
                          type="text"
                          placeholder="Ex: U18"
                          value={createLevel}
                          onChange={(e) => setCreateLevel(e.target.value)}
                        />
                      </div>
                      <Button
                        onClick={handleCreateChampionship}
                        disabled={creating}
                        className="w-full bg-[var(--color-primary-blue)] hover:bg-[var(--color-primary-blue)]/90"
                      >
                        {creating ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Création...
                          </>
                        ) : (
                          "Créer"
                        )}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {championships.map((c) => (
                <Button
                  key={c.id}
                  variant={c.id === selectedId ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => setSelectedId(c.id)}
                  className="shrink-0"
                >
                  {c.name}
                  <Badge variant="outline" className="ml-2 text-xs">
                    {c.season}
                  </Badge>
                </Button>
              ))}
            </div>
          </div>

          {/* Contenu du championnat sélectionné */}
          {selected && (
            <>
              {/* En-tête du championnat */}
              <div className="mb-6">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3">
                    <Trophy className="h-6 w-6 text-amber-600" />
                    <div>
                      <h1 className="text-2xl font-bold">{selected.name}</h1>
                      <p className="text-sm text-muted-foreground">
                        {selected.level ? `Niveau : ${selected.level}` : "Championnat"}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-sm">
                      {selected.season}
                    </Badge>
                    {isCoach && (
                      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                        <DialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Supprimer le championnat</DialogTitle>
                          </DialogHeader>
                          <p className="text-sm text-muted-foreground">
                            Êtes-vous sûr de vouloir supprimer le championnat <strong>{selected.name}</strong> ?
                          </p>
                          <p className="text-sm text-destructive">
                            Cette action supprimera également tous les matchs et résultats associés. Cette action est irréversible.
                          </p>
                          <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                              Annuler
                            </Button>
                            <Button
                              variant="destructive"
                              onClick={() => handleDeleteChampionship(selected.id)}
                            >
                              Supprimer
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                </div>

                {/* Actions */}
                {isCoach && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    <FFFImportWizard
                      championshipId={selected.id}
                      onSuccess={() => loadChampionships().then((data) => setChampionships(data))}
                    />
                  </div>
                )}
              </div>

              {/* Classement */}
              <Card className="mb-6">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Medal className="h-5 w-5 text-amber-600" />
                      Classement
                    </CardTitle>
                    <div className="flex gap-2">
                      {selected.standings_source === "official" && (
                        <Badge className="text-xs bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200">
                          Officiel FFF
                        </Badge>
                      )}
                      {selected.standings_coverage === "partial" && (
                        <Badge className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                          Partiel
                        </Badge>
                      )}
                      {selected.standings_source !== "official" && selected.standings_coverage !== "partial" && (
                        <Badge className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                          Calculé
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {selected.standings_coverage === "partial" && (
                    <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30 p-4 mb-4">
                      <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                      <div className="text-sm">
                        <p className="font-medium text-amber-800 dark:text-amber-200">Classement incomplet</p>
                        <p className="text-amber-700 dark:text-amber-300 mt-1">
                          Importez tous les matchs de la poule pour un classement fiable.
                        </p>
                      </div>
                    </div>
                  )}
                  {sortedTeams.length === 0 ? (
                    <p className="text-muted-foreground text-sm text-center py-6">
                      Aucune équipe dans le classement
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b bg-muted/50">
                            <th className="p-3 text-left font-semibold text-xs">#</th>
                            <th className="p-3 text-left font-semibold text-xs">Équipe</th>
                            <th className="p-3 text-center font-semibold text-xs">J</th>
                            <th className="p-3 text-center font-semibold text-xs">V</th>
                            <th className="p-3 text-center font-semibold text-xs">N</th>
                            <th className="p-3 text-center font-semibold text-xs">D</th>
                            <th className="p-3 text-center font-semibold text-xs">BP</th>
                            <th className="p-3 text-center font-semibold text-xs">BC</th>
                            <th className="p-3 text-center font-semibold text-xs text-amber-700 dark:text-amber-400">Pts</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {sortedTeams.map((team, idx) => {
                            const isFirstPlace = idx === 0;
                            const goalDiff = team.goals_for - team.goals_against;
                            return (
                              <tr
                                key={team.id}
                                className={`hover:bg-muted/50 transition-colors ${
                                  isFirstPlace ? "bg-amber-50/40 dark:bg-amber-950/20 font-medium" : ""
                                }`}
                              >
                                <td className="p-3 text-left">
                                  {isFirstPlace ? (
                                    <span className="inline-flex items-center justify-center w-6 h-6 bg-amber-600 text-white rounded-full text-xs font-bold">
                                      {idx + 1}
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground">{idx + 1}</span>
                                  )}
                                </td>
                                <td className="p-3 text-left truncate">{team.team_name}</td>
                                <td className="p-3 text-center text-muted-foreground">{team.played}</td>
                                <td className="p-3 text-center text-green-700 dark:text-green-400 font-medium">
                                  {team.won}
                                </td>
                                <td className="p-3 text-center text-blue-700 dark:text-blue-400">{team.drawn}</td>
                                <td className="p-3 text-center text-red-700 dark:text-red-400">{team.lost}</td>
                                <td className="p-3 text-center text-muted-foreground">{team.goals_for}</td>
                                <td className="p-3 text-center text-muted-foreground">{team.goals_against}</td>
                                <td className={`p-3 text-center font-bold ${
                                  isFirstPlace ? "text-amber-700 dark:text-amber-400 text-lg" : ""
                                }`}>
                                  {team.points}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Résultats */}
              <PouleResultsCard
                championshipId={selected.id}
                teams={selected.teams.map((t) => ({
                  cl_no: t.cl_no ?? 0,
                  number: t.number ?? 0,
                  team_name: t.team_name,
                }))}
                matches={selected.matches ?? []}
                journees={selected.journees ?? []}
                isCoach={isCoach}
                onChanged={() => loadChampionships().then((data) => setChampionships(data))}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
