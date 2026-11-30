"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { authFetch } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileDown, Loader2, Lock, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import type { MatchPrep } from "@/types";

interface MatchPrepCardProps {
  eventId: string;
  teamId: string;
  isCoach: boolean;
}

const EMPTY_PREP = {
  objectives: [] as string[],
  instructions: "",
  opponent_strengths: "",
  opponent_weaknesses: "",
  key_players: "",
  set_pieces: "",
};

function toForm(prep: MatchPrep | null) {
  if (!prep) return EMPTY_PREP;
  return {
    objectives: Array.isArray(prep.objectives) ? prep.objectives : [],
    instructions: prep.instructions ?? "",
    opponent_strengths: prep.opponent_strengths ?? "",
    opponent_weaknesses: prep.opponent_weaknesses ?? "",
    key_players: prep.key_players ?? "",
    set_pieces: prep.set_pieces ?? "",
  };
}

function isEmpty(form: typeof EMPTY_PREP) {
  return (
    form.objectives.length === 0 &&
    !form.instructions.trim() &&
    !form.opponent_strengths.trim() &&
    !form.opponent_weaknesses.trim() &&
    !form.key_players.trim() &&
    !form.set_pieces.trim()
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
  const [form, setForm] = useState(EMPTY_PREP);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [objectiveInput, setObjectiveInput] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("match_prep")
      .select("*")
      .eq("event_id", eventId)
      .maybeSingle();
    return (data as MatchPrep | null) ?? null;
  }, [eventId]);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((prep) => {
        if (!cancelled) {
          setForm(toForm(prep));
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  function setField<K extends keyof typeof EMPTY_PREP>(key: K, value: (typeof EMPTY_PREP)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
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
          opponent_strengths: form.opponent_strengths.trim() || null,
          opponent_weaknesses: form.opponent_weaknesses.trim() || null,
          key_players: form.key_players.trim() || null,
          set_pieces: form.set_pieces.trim() || null,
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
        body: JSON.stringify({ teamId, eventId }),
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

        {/* Consignes */}
        {readOnly ? (
          <ReadBlock label="Consignes tactiques" value={form.instructions} />
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="prep-instructions">Consignes tactiques</Label>
            <Textarea
              id="prep-instructions"
              value={form.instructions}
              onChange={(e) => setField("instructions", e.target.value)}
              placeholder="Plan de jeu, animation, relances, placement…"
              rows={3}
            />
          </div>
        )}

        {/* Analyse adversaire */}
        <div className="grid gap-3 sm:grid-cols-2">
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

        {/* Joueurs clés + coups de pied arrêtés */}
        {readOnly ? (
          <>
            <ReadBlock label="Joueurs clés adverses" value={form.key_players} />
            <ReadBlock label="Coups de pied arrêtés" value={form.set_pieces} />
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="prep-key-players">Joueurs clés adverses</Label>
              <Textarea
                id="prep-key-players"
                value={form.key_players}
                onChange={(e) => setField("key_players", e.target.value)}
                rows={2}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prep-set-pieces">Coups de pied arrêtés</Label>
              <Textarea
                id="prep-set-pieces"
                value={form.set_pieces}
                onChange={(e) => setField("set_pieces", e.target.value)}
                placeholder="Corners, coups francs, touches longues…"
                rows={2}
              />
            </div>
          </>
        )}

        {isCoach && (
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving} className="bg-[var(--color-royal)] text-white">
              {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
              Enregistrer
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
