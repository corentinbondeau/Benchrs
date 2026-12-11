"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { authFetch } from "@/lib/api-client";
import { fetchTeamActivePlayers } from "@/lib/players";
import { useMatchStatistics } from "@/hooks/useMatchStatistics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ExerciseSchematicDialog,
  ExerciseSchematicView,
} from "@/components/training/ExerciseSchematic";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { PitchField } from "@/components/match/PitchField";
import { PitchSVG } from "@/components/lineup/PitchSVG";
import { LineupNumberEditor } from "@/components/match/LineupNumberEditor";
import { SetPieceTemplatePicker } from "@/components/match/SetPieceTemplatePicker";
import { OpponentComparisonCard, type OpponentComparison } from "@/components/match/OpponentComparisonCard";
import { MatchStatisticsCard } from "@/components/match/MatchStatisticsCard";
import { DofaTeamStatisticsCard } from "@/components/match/DofaTeamStatisticsCard";
import { FileDown, Loader2, Lock, Plus, Save, Shapes, Trash2, X, Trophy, Users, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import type { ExerciseSchematic, MatchPrep, MatchSetPiece, MatchSetPieceType, Profile, Formation, Event } from "@/types";
import { type SetPieceTemplate } from "@/lib/set-pieces/templates";

interface MatchPrepCardProps {
  eventId: string;
  teamId: string;
  isCoach: boolean;
}

interface PrepForm {
  objectives: string[];
  instructions: string;
  instructions_schema: ExerciseSchematic | null;
  opponent_strengths: string;
  opponent_weaknesses: string;
  set_pieces: MatchSetPiece[];
}

const EMPTY_PREP: PrepForm = {
  objectives: [],
  instructions: "",
  instructions_schema: null,
  opponent_strengths: "",
  opponent_weaknesses: "",
  set_pieces: [],
};

const SET_PIECE_TYPES: { value: MatchSetPieceType; label: string }[] = [
  { value: "free_kick_left", label: "Coup franc — côté gauche" },
  { value: "free_kick_right", label: "Coup franc — côté droit" },
  { value: "corner_left", label: "Corner — côté gauche" },
  { value: "corner_right", label: "Corner — côté droit" },
  { value: "penalty_kick", label: "Penalty" },
];

function setPieceLabel(type: MatchSetPieceType): string {
  return SET_PIECE_TYPES.find((t) => t.value === type)?.label ?? type;
}

function toForm(prep: MatchPrep | null): PrepForm {
  if (!prep) return EMPTY_PREP;
  return {
    objectives: Array.isArray(prep.objectives) ? prep.objectives : [],
    instructions: prep.instructions ?? "",
    instructions_schema: prep.instructions_schema ?? null,
    opponent_strengths: prep.opponent_strengths ?? "",
    opponent_weaknesses: prep.opponent_weaknesses ?? "",
    set_pieces: Array.isArray(prep.set_pieces_data) ? prep.set_pieces_data : [],
  };
}

function hasSchema(schema: ExerciseSchematic | null | undefined): boolean {
  return !!schema && Array.isArray(schema.elements) && schema.elements.length > 0;
}

function isEmpty(form: PrepForm): boolean {
  return (
    form.objectives.length === 0 &&
    !form.instructions.trim() &&
    !hasSchema(form.instructions_schema) &&
    !form.opponent_strengths.trim() &&
    !form.opponent_weaknesses.trim() &&
    form.set_pieces.length === 0
  );
}

function ReadBlock({ label, value }: { label: string; value: string }) {
  if (!value.trim()) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm">{value}</p>
    </div>
  );
}

export function MatchPrepCard({ eventId, teamId, isCoach }: MatchPrepCardProps) {
  const [form, setForm] = useState<PrepForm>(EMPTY_PREP);
  const [players, setPlayers] = useState<Profile[]>([]);
  const [formation, setFormation] = useState<Formation | null>(null);
  const [event, setEvent] = useState<Event | null>(null);
  const [opponent, setOpponent] = useState<OpponentComparison | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [objectiveInput, setObjectiveInput] = useState("");
  const [newSetPieceType, setNewSetPieceType] = useState<MatchSetPieceType>("free_kick_left");
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [schematicEdit, setSchematicEdit] = useState<{
    target: "instructions" | string;
    schema: ExerciseSchematic;
  } | null>(null);
  const [temporaryShirtNumbers, setTemporaryShirtNumbers] = useState<{ [playerId: string]: string }>({});
  const [presentPlayers, setPresentPlayers] = useState<string[]>([]);
  const [editingBench, setEditingBench] = useState<{ playerId: string; number: string } | null>(null);

  // Charger les statistiques des équipes
  const { stats: matchStats } = useMatchStatistics(eventId, teamId);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [prepRes, activePlayers, formationRes, eventRes, attendancesRes] = await Promise.all([
      supabase.from("match_prep").select("*").eq("event_id", eventId).maybeSingle(),
      fetchTeamActivePlayers(teamId),
      supabase
        .from("formations")
        .select("*")
        .eq("event_id", eventId)
        .eq("team_id", teamId)
        .eq("is_default", true)
        .maybeSingle(),
      supabase.from("events").select("*").eq("id", eventId).maybeSingle(),
      supabase
        .from("attendances")
        .select("user_id")
        .eq("event_id", eventId)
        .eq("status", "present"),
    ]);

    const presentPlayerIds = (attendancesRes.data || []).map((a: { user_id: string }) => a.user_id);

    return {
      prep: (prepRes.data as MatchPrep | null) ?? null,
      players: activePlayers.sort(
        (a, b) => (a.shirt_number ?? 999) - (b.shirt_number ?? 999)
      ),
      formation: (formationRes.data as Formation | null) ?? null,
      event: (eventRes.data as Event | null) ?? null,
      presentPlayers: presentPlayerIds,
    };
  }, [eventId, teamId]);

  useEffect(() => {
    let cancelled = false;
    load()
      .then(({ prep, players: loadedPlayers, formation: loadedFormation, event: loadedEvent, presentPlayers: loadedPresentPlayers }) => {
        if (cancelled) return;
        setForm(toForm(prep));
        setPlayers(loadedPlayers);
        setFormation(loadedFormation);
        setEvent(loadedEvent);
        setPresentPlayers(loadedPresentPlayers);

        // Parse opponent data from event
        if (loadedEvent && loadedEvent.opponent) {
          setOpponent({
            name: loadedEvent.opponent,
            formation: undefined, // Formation data not available on Event type
          });
        }

        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  function setField<K extends keyof PrepForm>(key: K, value: PrepForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function playerName(id: string | null): string {
    if (!id) return "";
    const p = players.find((pl) => pl.id === id);
    if (!p) return "Joueur";
    return p.shirt_number != null ? `${p.first_name} ${p.last_name} (#${p.shirt_number})` : `${p.first_name} ${p.last_name}`;
  }

  function addObjective() {
    const val = objectiveInput.trim();
    if (!val) return;
    if (form.objectives.includes(val)) {
      setObjectiveInput("");
      return;
    }
    setField("objectives", [...form.objectives, val]);
    setObjectiveInput("");
  }

  function removeObjective(obj: string) {
    setField(
      "objectives",
      form.objectives.filter((o) => o !== obj)
    );
  }

  function addSetPiece() {
    setField("set_pieces", [
      ...form.set_pieces,
      {
        id: crypto.randomUUID(),
        type: newSetPieceType,
        taker_ids: [],
        note: "",
        schema: null,
      },
    ]);
    setShowTemplatePicker(false);
  }

  function applySetPieceTemplate(template: SetPieceTemplate) {
    setField("set_pieces", [
      ...form.set_pieces,
      {
        id: crypto.randomUUID(),
        type: template.type as MatchSetPieceType,
        taker_ids: [],
        note: template.notes.join("\n"),
        schema: {
          view: "third",
          elements: template.elements,
        },
      },
    ]);
    setShowTemplatePicker(false);
    toast.success(`Template "${template.name}" appliqué`);
  }

  function updateSetPiece(id: string, patch: Partial<MatchSetPiece>) {
    setField(
      "set_pieces",
      form.set_pieces.map((sp) => (sp.id === id ? { ...sp, ...patch } : sp))
    );
  }

  function removeSetPiece(id: string) {
    setField(
      "set_pieces",
      form.set_pieces.filter((sp) => sp.id !== id)
    );
  }

  function openInstructionsSchema() {
    setSchematicEdit({ target: "instructions", schema: form.instructions_schema ?? { elements: [] } });
  }

  function openSetPieceSchema(id: string) {
    const sp = form.set_pieces.find((s) => s.id === id);
    setSchematicEdit({ target: id, schema: sp?.schema ?? { elements: [] } });
  }

  function saveSchematic() {
    if (!schematicEdit) return;
    const { target, schema } = schematicEdit;
    if (target === "instructions") {
      setForm((prev) => ({ ...prev, instructions_schema: schema }));
    } else {
      setForm((prev) => ({
        ...prev,
        set_pieces: prev.set_pieces.map((sp) => (sp.id === target ? { ...sp, schema } : sp)),
      }));
    }
    setSchematicEdit(null);
  }

  async function save() {
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("match_prep").upsert(
        {
          event_id: eventId,
          team_id: teamId,
          objectives: form.objectives,
          instructions: form.instructions.trim() || null,
          instructions_schema: form.instructions_schema,
          opponent_strengths: form.opponent_strengths.trim() || null,
          opponent_weaknesses: form.opponent_weaknesses.trim() || null,
          set_pieces_data: form.set_pieces,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "event_id" }
      );
      if (error) throw error;
      toast.success("Préparation enregistrée");
    } catch (e) {
      console.error("[match-prep] save error:", e);
      toast.error("Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  }

  async function exportPdf() {
    setExporting(true);
    try {
      const res = await authFetch("/api/matches/prep-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId, eventId, temporaryShirtNumbers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Export impossible");
      const byteString = atob((data.pdf as string).split(",")[1]);
      const bytes = new Uint8Array(byteString.length);
      for (let i = 0; i < byteString.length; i++) bytes[i] = byteString.charCodeAt(i);
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "dossier-avant-match.pdf";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Dossier PDF généré");
    } catch (e) {
      console.error("[match-prep] export error:", e);
      toast.error(e instanceof Error ? e.message : "Export impossible");
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="py-6 flex items-center justify-center text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const readOnly = !isCoach;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Lock className="h-4 w-4 text-[var(--color-gold)]" />
            Préparation d&apos;avant-match
          </CardTitle>
          {isCoach && (
            <Button size="sm" variant="outline" onClick={exportPdf} disabled={exporting}>
              {exporting ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <FileDown className="h-3.5 w-3.5 mr-1" />}
              Dossier PDF
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Informations du match */}
        {event && (
          <div
            className="space-y-2 p-3 rounded-lg border"
            style={{
              backgroundColor: "var(--color-royal-light, rgba(30, 64, 175, 0.1))",
              borderColor: "var(--color-royal, #1E40AF)",
            }}
          >
            <p
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: "var(--color-royal, #1E40AF)" }}
            >
              ℹ️ Informations du match
            </p>
            <div className="grid gap-2 sm:grid-cols-2 text-xs">
              <div>
                <p className="text-muted-foreground">Adversaire</p>
                <p className="font-semibold">
                  {event.opponent ? event.opponent : <span className="text-amber-600">Non défini</span>}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Date & Heure</p>
                <p className="font-semibold">
                  {event.event_date
                    ? new Date(event.event_date).toLocaleDateString("fr-FR", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : <span className="text-amber-600">Non défini</span>}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-muted-foreground">Lieu</p>
                <p className="font-semibold">
                  {event.location ? event.location : <span className="text-amber-600">Non défini</span>}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Statistiques des équipes — DOFA */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[var(--color-royal)]" />
            <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Statistiques DOFA
            </p>
          </div>
          
          {matchStats.loading ? (
            <div className="flex items-center justify-center py-6 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Chargement statistiques...
            </div>
          ) : matchStats.error ? (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
              <p className="text-sm text-amber-700">⚠️ {matchStats.error}</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {/* Notre équipe */}
              {matchStats.our_team || matchStats.our_recent_matches ? (
                <DofaTeamStatisticsCard
                  teamName="Notre équipe"
                  stats={matchStats.our_team}
                  recentMatches={matchStats.our_recent_matches}
                  isOurTeam
                />
              ) : (
                <Card>
                  <CardContent className="py-4 text-sm text-muted-foreground">
                    Aucune statistique pour notre équipe
                  </CardContent>
                </Card>
              )}
              
              {/* Adversaire */}
              {matchStats.opponent || matchStats.opponent_recent_matches ? (
                <DofaTeamStatisticsCard
                  teamName={event?.opponent || "Adversaire"}
                  stats={matchStats.opponent}
                  recentMatches={matchStats.opponent_recent_matches}
                  isOurTeam={false}
                />
              ) : (
                <Card>
                  <CardContent className="py-4 text-sm text-muted-foreground">
                    Aucune statistique pour l'adversaire
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>

        {readOnly && isEmpty(form) && (
          <p className="text-sm text-muted-foreground">
            Le coach n&apos;a pas encore renseigné la préparation de ce match.
          </p>
        )}

        {/* Objectifs */}
        <div className="space-y-2">
          <Label>Objectifs du match</Label>
          {readOnly ? (
            form.objectives.length > 0 ? (
              <ul className="list-disc pl-5 text-sm space-y-0.5">
                {form.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            ) : null
          ) : (
            <>
              {form.objectives.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.objectives.map((o) => (
                    <span
                      key={o}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--color-royal)]/10 px-2.5 py-1 text-xs font-medium text-[var(--color-royal)]"
                    >
                      {o}
                      <button type="button" onClick={() => removeObjective(o)} aria-label={`Retirer ${o}`}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  value={objectiveInput}
                  onChange={(e) => setObjectiveInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addObjective();
                    }
                  }}
                  placeholder="Ex : presser haut dès la perte du ballon"
                />
                <Button type="button" size="icon" variant="outline" onClick={addObjective} aria-label="Ajouter un objectif">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </div>

        {/* Formation & Composition */}
        {formation && formation.formation_data && (
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Composition : {formation.name}
            </Label>
            {(() => {
              const positions = formation.formation_data?.positions ?? [];
              const bench = formation.formation_data?.bench ?? [];
              const captainId = formation.formation_data?.captain_id;
              
              return positions.length > 0 ? (
                <div className="space-y-3">
                  {/* Terrain avec joueurs */}
                  <div className="relative aspect-[2/3] rounded-lg shadow-lg overflow-hidden bg-green-700 max-w-xs mx-auto">
                    {/* Affiche les joueurs sur le terrain */}
                    <div className="absolute inset-0 w-full h-full">
                      <svg className="w-full h-full" viewBox="0 0 300 450" preserveAspectRatio="xMidYMid slice">
                        {positions.map((pos, idx) => {
                          const player = players.find((p) => p.id === pos.player_id);
                          const x = (pos.x / 100) * 300;
                          const y = (pos.y / 100) * 450;
                          const isCaption = pos.player_id === captainId;
                          const displayName = player
                            ? `${player.first_name}${player.last_name ? ' ' + player.last_name.charAt(0) : ''}`
                            : '?';
                          return (
                            <g key={idx}>
                              {/* Circle for player */}
                              <circle
                                cx={x}
                                cy={y}
                                r="14"
                                fill="#3b82f6"
                                stroke={isCaption ? "#fbbf24" : "white"}
                                strokeWidth="1.5"
                              />
                              {/* Shirt number */}
                              <text
                                x={x}
                                y={y}
                                textAnchor="middle"
                                dy="0.3em"
                                className="font-bold fill-white"
                                fontSize="10"
                              >
                                {player?.shirt_number ?? "?"}
                              </text>
                              {/* Player name label below */}
                              <text
                                x={x}
                                y={y + 24}
                                textAnchor="middle"
                                className="fill-white"
                                fontSize="7"
                              >
                                {displayName}
                              </text>
                              {/* Captain badge */}
                              {isCaption && (
                                <circle cx={x + 10} cy={y - 10} r="6" fill="#fbbf24" />
                              )}
                              {/* Tooltip on hover */}
                              <title>{`${player?.first_name} ${player?.last_name || ''} (#${player?.shirt_number ?? '?'})`}</title>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                    {/* SVG markings (identical to LineupEditor) */}
                    <PitchSVG />
                    {/* Overlay for editable shirt numbers */}
                    {!readOnly && (
                      <LineupNumberEditor
                        positions={positions}
                        players={players}
                        temporaryShirtNumbers={temporaryShirtNumbers}
                        onUpdateNumber={(playerId, number) => {
                          setTemporaryShirtNumbers((prev) => ({
                            ...prev,
                            [playerId]: number,
                          }));
                        }}
                        readOnly={readOnly}
                        svgWidth={300}
                        svgHeight={450}
                      />
                    )}
                  </div>

                  {/* Remplaçants (banc) */}
                  {bench && bench.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground">Remplaçants</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {bench.map((playerId, idx) => {
                          if (!playerId) return null;
                          const player = players.find((p) => p.id === playerId);
                          if (!player) return null;
                          return (
                            <div key={idx} className="relative">
                               <button
                                 onClick={() => {
                                   setEditingBench({
                                     playerId,
                                     number: temporaryShirtNumbers[playerId] || player.shirt_number?.toString() || "",
                                   });
                                 }}
                                 className="w-full flex items-center gap-2 p-3 rounded-lg border-2 border-[#2563EB] bg-blue-50/50 hover:bg-blue-100/50 transition-colors group text-left"
                               >
                                 <div className="flex-1 min-w-0">
                                   <p className="text-sm font-semibold text-foreground truncate">
                                     {player.first_name} {player.last_name}
                                   </p>
                                   <p className="text-xs font-bold text-[#2563EB]">
                                     #{temporaryShirtNumbers[playerId] || player.shirt_number || "?"}
                                   </p>
                                 </div>
                                 {!readOnly && (
                                   <div className="text-lg text-[#2563EB] opacity-70 group-hover:opacity-100 transition-opacity">
                                     ✏️
                                   </div>
                                 )}
                               </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Formation enregistrée mais sans joueurs assignés</p>
              );
            })()}
            {!readOnly && (
              <p className="text-xs text-muted-foreground">ℹ️ Modifiez la composition dans l'onglet Feuille de match</p>
            )}
          </div>
        )}

        {/* Consignes */}
        {readOnly ? (
          <>
            <ReadBlock label="Consignes tactiques" value={form.instructions} />
            {hasSchema(form.instructions_schema) && (
              <ExerciseSchematicView schema={form.instructions_schema} />
            )}
          </>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="prep-instructions">Consignes tactiques</Label>
            <Textarea
              id="prep-instructions"
              value={form.instructions}
              onChange={(e) => setField("instructions", e.target.value)}
              placeholder="Plan de jeu, animation, relances, placement…"
              rows={3}
            />
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={openInstructionsSchema}>
                <Shapes className="h-3.5 w-3.5 mr-1" />
                {hasSchema(form.instructions_schema) ? "Modifier le schéma" : "Ajouter un schéma"}
              </Button>
              {hasSchema(form.instructions_schema) && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setField("instructions_schema", null)}
                >
                  Retirer
                </Button>
              )}
            </div>
            {hasSchema(form.instructions_schema) && (
              <ExerciseSchematicView schema={form.instructions_schema} />
            )}
          </div>
        )}

        {/* Analyse adversaire */}
        <div className="grid gap-3 sm:grid-cols-2">
          {/* Opponent Comparison Card */}
          <OpponentComparisonCard
            opponent={opponent}
            ourFormation={formation?.name}
            loading={loading}
          />

          {/* Text analysis */}
          <div className="space-y-1.5">
            {readOnly ? (
              <>
                <ReadBlock label="Points forts adverse" value={form.opponent_strengths} />
                <ReadBlock label="Points faibles adverse" value={form.opponent_weaknesses} />
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="prep-strengths">Points forts adverse</Label>
                  <Textarea
                    id="prep-strengths"
                    value={form.opponent_strengths}
                    onChange={(e) => setField("opponent_strengths", e.target.value)}
                    rows={2}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prep-weaknesses">Points faibles adverse</Label>
                  <Textarea
                    id="prep-weaknesses"
                    value={form.opponent_weaknesses}
                    onChange={(e) => setField("opponent_weaknesses", e.target.value)}
                    rows={2}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Coups de pied arrêtés */}
        <div className="space-y-2">
          <Label>Coups de pied arrêtés</Label>

          {form.set_pieces.length === 0 && readOnly && (
            <p className="text-sm text-muted-foreground">Aucun coup de pied arrêté préparé.</p>
          )}

          <div className="space-y-3">
            {form.set_pieces.map((sp) => (
              <div key={sp.id} className="rounded-lg border border-border p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--color-royal)]">{setPieceLabel(sp.type)}</p>
                  {!readOnly && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => removeSetPiece(sp.id)}
                      aria-label="Supprimer ce coup de pied arrêté"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  )}
                </div>

                {readOnly ? (
                  <>
                    <p className="text-sm">
                      <span className="text-muted-foreground">Tireur : </span>
                      {sp.taker_ids.length > 0 ? sp.taker_ids.map(id => playerName(id)).join(", ") : "Non défini"}
                    </p>
                    <ReadBlock label="Consigne" value={sp.note} />
                    {hasSchema(sp.schema) && <ExerciseSchematicView schema={sp.schema} />}
                  </>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Tireurs</Label>
                       <div className="border border-input rounded-md p-2 space-y-2 max-h-48 overflow-y-auto">
                         {presentPlayers.length === 0 ? (
                           <p className="text-sm text-muted-foreground">Aucun joueur présent</p>
                         ) : (
                           players
                             .filter((p) => presentPlayers.includes(p.id))
                             .map((p) => (
                               <div key={p.id} className="flex items-center gap-2">
                                 <input
                                   type="checkbox"
                                   id={`sp-taker-${sp.id}-${p.id}`}
                                   checked={sp.taker_ids.includes(p.id)}
                                   onChange={(e) => {
                                     if (e.target.checked) {
                                       updateSetPiece(sp.id, { taker_ids: [...sp.taker_ids, p.id] });
                                     } else {
                                       updateSetPiece(sp.id, { taker_ids: sp.taker_ids.filter(id => id !== p.id) });
                                     }
                                   }}
                                   className="rounded"
                                 />
                                 <label htmlFor={`sp-taker-${sp.id}-${p.id}`} className="text-sm cursor-pointer">
                                   {p.shirt_number != null ? `#${p.shirt_number} ` : ""}
                                   {p.first_name} {p.last_name}
                                 </label>
                               </div>
                             ))
                         )}
                       </div>
                    </div>
                    <Input
                      value={sp.note}
                      onChange={(e) => updateSetPiece(sp.id, { note: e.target.value })}
                      placeholder="Consigne / déclenchement (ex : premier poteau)"
                    />
                    <div className="flex items-center gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => openSetPieceSchema(sp.id)}>
                        <Shapes className="h-3.5 w-3.5 mr-1" />
                        {hasSchema(sp.schema) ? "Modifier le schéma" : "Ajouter un schéma"}
                      </Button>
                      {hasSchema(sp.schema) && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => updateSetPiece(sp.id, { schema: null })}
                        >
                          Retirer
                        </Button>
                      )}
                    </div>
                    {hasSchema(sp.schema) && <ExerciseSchematicView schema={sp.schema} />}
                  </>
                )}
              </div>
            ))}
          </div>

          {!readOnly && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="sp-type" className="text-xs">Type</Label>
                <select
                  id="sp-type"
                  value={newSetPieceType}
                  onChange={(e) => setNewSetPieceType(e.target.value as MatchSetPieceType)}
                  className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                >
                  {SET_PIECE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowTemplatePicker(!showTemplatePicker)}
              >
                <Shapes className="h-3.5 w-3.5 mr-1" />
                Template
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={addSetPiece}>
                <Plus className="h-3.5 w-3.5 mr-1" />
                Ajouter
              </Button>
            </div>
          )}

          {/* Template picker dialog */}
          {!readOnly && showTemplatePicker && (
            <div className="mt-3 rounded-lg border bg-muted/50 p-3">
              <SetPieceTemplatePicker
                type={newSetPieceType}
                onSelect={applySetPieceTemplate}
                disabled={false}
              />
            </div>
          )}
        </div>

        {isCoach && (
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving} className="bg-[var(--color-royal)] text-white">
              {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
              Enregistrer
            </Button>
          </div>
        )}
      </CardContent>

      <ExerciseSchematicDialog
        open={!!schematicEdit}
        onOpenChange={(v) => {
          if (!v) setSchematicEdit(null);
        }}
        value={schematicEdit?.schema ?? { elements: [] }}
        onChange={(s) => setSchematicEdit((prev) => (prev ? { ...prev, schema: s } : prev))}
        onSave={saveSchematic}
      />

      {/* Dialog d'édition du numéro des remplaçants */}
      <Dialog open={!!editingBench} onOpenChange={(open) => !open && setEditingBench(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Modifier le numéro</DialogTitle>
          </DialogHeader>
          {editingBench && (
            <div className="space-y-4">
              <div className="rounded-lg border-2 border-[#2563EB] bg-blue-50/50 p-4">
                {(() => {
                  const player = players.find((p) => p.id === editingBench.playerId);
                  return player ? (
                    <div>
                      <p className="text-sm font-semibold text-[#2563EB]">
                        {player.first_name} {player.last_name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">Numéro actuel : #{player.shirt_number || "?"}</p>
                    </div>
                  ) : null;
                })()}
              </div>
              <div className="space-y-2">
                <Label htmlFor="bench-number" className="text-sm font-semibold">Numéro pour ce match</Label>
                <Input
                  id="bench-number"
                  type="text"
                  value={editingBench.number}
                  onChange={(e) =>
                    setEditingBench((prev) =>
                      prev ? { ...prev, number: e.target.value } : null
                    )
                  }
                  placeholder="Ex: 15"
                  className="text-center text-lg font-bold border-[#2563EB] focus-visible:ring-[#2563EB]"
                />
              </div>
            </div>
          )}
          <DialogFooter className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingBench(null)}
            >
              Annuler
            </Button>
            <Button
              type="button"
              className="bg-[#2563EB] hover:bg-[#1d4ed8] text-white"
              onClick={() => {
                if (editingBench) {
                  setTemporaryShirtNumbers((prev) => ({
                    ...prev,
                    [editingBench.playerId]: editingBench.number,
                  }));
                  setEditingBench(null);
                }
              }}
            >
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
