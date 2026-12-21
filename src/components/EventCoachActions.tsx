"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { authFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CalendarClock, Info, Pencil, RotateCcw, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { clearQueryCache } from "@/lib/queryCache";
import { LocationPicker } from "@/components/calendar/LocationPicker";
import { isEventLocked, shiftEndDate, applyDurationToStart, getEventDurationMinutes, shiftDeadlineToOccurrence } from "@/lib/event-lock";
import type { Event } from "@/types";

export type EventWithMeeting = Event & { meeting_time: string | null };

type Scope = "single" | "all";

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toDatetimeLocalValueOrEmpty(iso: string | null | undefined): string {
  if (!iso) return "";
  return toDatetimeLocalValue(iso);
}

/**
 * Recalcule la valeur d'un champ "heure de fin" (datetime-local) quand le
 * champ "début" change, en conservant la durée d'origine. Ne fabrique
 * jamais de fin si aucune n'était renseignée.
 */
function shiftEndDateLocalValue(
  previousStartLocal: string,
  previousEndLocal: string,
  newStartLocal: string
): string {
  if (!previousEndLocal) return previousEndLocal;
  const previousStartIso = previousStartLocal ? new Date(previousStartLocal).toISOString() : null;
  const previousEndIso = new Date(previousEndLocal).toISOString();
  const newStartIso = newStartLocal ? new Date(newStartLocal).toISOString() : null;
  const shifted = shiftEndDate(previousStartIso, previousEndIso, newStartIso);
  return shifted ? toDatetimeLocalValue(shifted) : previousEndLocal;
}

async function notifyPlayers(
  eventId: string,
  teamId: string,
  isMatch: boolean,
  title: string,
  body: string,
  type: "event_cancelled" | "event_rescheduled"
) {
  const supabase = createClient();
  const { data: atts } = await supabase
    .from("attendances")
    .select("user_id")
    .eq("event_id", eventId)
    .eq("team_id", teamId);
  const userIds = (atts || []).map((a) => a.user_id);
  if (userIds.length === 0) return;
  await authFetch("/api/notifications/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_ids: userIds,
      title,
      body,
      type,
      reference_id: eventId,
      team_id: teamId,
      url: isMatch ? `/matches/${eventId}` : `/trainings/${eventId}`,
    }),
  });
}

function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR");
}

function ScopeToggle({
  scope,
  onChange,
  groupCount,
  show,
}: {
  scope: Scope;
  onChange: (s: Scope) => void;
  groupCount: number;
  show: boolean;
}) {
  if (!show) return null;
  return (
    <div className="flex gap-1 rounded-lg border p-0.5 bg-muted/30">
      <button
        type="button"
        className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${scope === "single" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
        onClick={() => onChange("single")}
      >
        Cet événement
      </button>
      <button
        type="button"
        className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${scope === "all" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
        onClick={() => onChange("all")}
      >
        Toutes les occurrences ({groupCount})
      </button>
    </div>
  );
}

export function EventCoachActions({
  event,
  isMatch,
  onSaved,
}: {
  event: EventWithMeeting;
  isMatch: boolean;
  onSaved: (updated: EventWithMeeting) => void;
}) {
  const router = useRouter();
  const [reportOpen, setReportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [resetPollOpen, setResetPollOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scope, setScope] = useState<Scope>("single");
  const [groupCount, setGroupCount] = useState(1);

  const [reportDate, setReportDate] = useState(() => toDatetimeLocalValue(event.event_date));
  const [reportEndDate, setReportEndDate] = useState(() => toDatetimeLocalValueOrEmpty(event.end_date));
  const [reportMeeting, setReportMeeting] = useState(event.meeting_time?.slice(0, 5) || "");
  const [reportLocation, setReportLocation] = useState(event.location || "");

  const [editTitle, setEditTitle] = useState(event.title);
  const [editDate, setEditDate] = useState(() => toDatetimeLocalValue(event.event_date));
  const [editEndDate, setEditEndDate] = useState(() => toDatetimeLocalValueOrEmpty(event.end_date));
  const [editMeeting, setEditMeeting] = useState(event.meeting_time?.slice(0, 5) || "");
  const [editLocation, setEditLocation] = useState(event.location || "");
  const [editOpponent, setEditOpponent] = useState(event.opponent || "");
  const [editIsHome, setEditIsHome] = useState(event.is_home !== false);
  const [editResponseDeadline, setEditResponseDeadline] = useState(() =>
    toDatetimeLocalValueOrEmpty(event.response_deadline)
  );
  const [editAutoConvocationDelayDays, setEditAutoConvocationDelayDays] = useState<string>("");
  const [editAutoConvocationPlayerIds, setEditAutoConvocationPlayerIds] = useState<string[]>([]);
  const [availablePlayers, setAvailablePlayers] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (!event.recurrence_group_id) return;
    const supabase = createClient();
    supabase
      .from("events")
      .select("id")
      .eq("recurrence_group_id", event.recurrence_group_id)
      .eq("team_id", event.team_id)
      .then(({ data }) => {
        setGroupCount((data || []).length);
      });
  }, [event.recurrence_group_id, event.team_id]);

  const hasRecurrences = groupCount > 1;

  async function openEdit() {
    setScope("single");
    setEditTitle(event.title);
    setEditDate(toDatetimeLocalValue(event.event_date));
    setEditEndDate(toDatetimeLocalValueOrEmpty(event.end_date));
    setEditMeeting(event.meeting_time?.slice(0, 5) || "");
    setEditLocation(event.location || "");
    setEditOpponent(event.opponent || "");
    setEditIsHome(event.is_home !== false);
    setEditResponseDeadline(toDatetimeLocalValueOrEmpty(event.response_deadline));
    setEditAutoConvocationDelayDays(String(event.auto_convocation_delay_days || 0));
    setEditAutoConvocationPlayerIds(event.auto_convocation_player_ids || []);

    // Load available players for this team (only players, not coaches)
    const supabase = createClient();
    const { data: teamMembers } = await supabase
      .from("team_members")
      .select("user_id")
      .eq("team_id", event.team_id)
      .eq("role", "player");
    
    const playerIds = (teamMembers || []).map((m: { user_id: string }) => m.user_id);
    
    if (playerIds.length > 0) {
      const { data: players } = await supabase
        .from("profiles")
        .select("id, first_name, last_name")
        .in("id", playerIds);
      
      if (players) {
        setAvailablePlayers(
          players.map((p: { id: string; first_name: string | null; last_name: string | null }) => ({
            id: p.id,
            name: `${p.first_name || ""} ${p.last_name || ""}`.trim(),
          }))
        );
      }
    }

    setEditOpen(true);
  }

  function openReport() {
    setReportDate(toDatetimeLocalValue(event.event_date));
    setReportEndDate(toDatetimeLocalValueOrEmpty(event.end_date));
    setReportMeeting(event.meeting_time?.slice(0, 5) || "");
    setReportLocation(event.location || "");
    setReportOpen(true);
  }

  async function saveReport() {
    if (!reportDate) return;
    if (reportEndDate && new Date(reportEndDate).getTime() <= new Date(reportDate).getTime()) {
      toast.error("L'heure de fin doit être postérieure à l'heure de début.");
      return;
    }
    setSaving(true);
    try {
      const supabase = createClient();
      
      // Créer un nouvel événement avec la nouvelle date
      const { data: newEvent, error: insertError } = await supabase
        .from("events")
        .insert({
          type: event.type,
          title: event.title,
          description: event.description ?? null,
          event_date: new Date(reportDate).toISOString(),
          end_date: reportEndDate ? new Date(reportEndDate).toISOString() : null,
          location: reportLocation.trim() || event.location || null,
          map_url: event.map_url ?? null,
          status: "upcoming",
          opponent: event.opponent ?? null,
          meeting_time: reportMeeting || null,
          team_id: event.team_id,
        })
        .select("id")
        .single();

      if (insertError) throw insertError;

      // Supprimer l'ancien événement
      const { error: deleteError } = await supabase
        .from("events")
        .delete()
        .eq("id", event.id);

      if (deleteError) throw deleteError;

      // Envoyer une convocation pour le nouvel événement
      const recipients = await (async () => {
        const supabase = createClient();
        const { data: activeList } = await supabase.from("active_team_contacts").select("user_id").eq("team_id", event.team_id);
        return (activeList || []).map((r) => r.user_id).filter(Boolean) as string[];
      })();

      if (recipients.length > 0) {
        await authFetch("/api/notifications/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_ids: recipients,
            title: `${isMatch ? "Match" : "Entraînement"} reporté : ${event.title}`,
            body: `L'événement a été reporté au ${new Date(reportDate).toLocaleDateString("fr-FR")} à ${new Date(reportDate).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}. Merci de confirmer votre présence.`,
            type: "convocation",
            reference_id: newEvent.id,
            team_id: event.team_id,
            url: isMatch ? `/matches/${newEvent.id}` : `/trainings/${newEvent.id}`,
          }),
        });
      }

      toast.success("Événement reporté et familles convoquées");
      clearQueryCache();
      setSaving(false);
      setReportOpen(false);
      
      // Rediriger vers le nouvel événement
      router.push(isMatch ? `/matches/${newEvent.id}` : `/trainings/${newEvent.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur lors du report");
      setSaving(false);
    }
  }

  async function saveEdit() {
    if (!editTitle.trim() || !editDate) return;
    if (editEndDate && new Date(editEndDate).getTime() <= new Date(editDate).getTime()) {
      toast.error("L'heure de fin doit être postérieure à l'heure de début.");
      return;
    }
    setSaving(true);
    const supabase = createClient();

    const patch: Record<string, unknown> = {
      title: editTitle.trim(),
      meeting_time: editMeeting || null,
      location: editLocation.trim() || null,
      opponent: isMatch && editOpponent.trim() ? editOpponent.trim() : null,
      is_home: isMatch ? editIsHome : null,
    };

    // Add auto-convocation settings only for recurrence edits
    if (scope === "all" && hasRecurrences) {
      patch.auto_convocation_delay_days = parseInt(editAutoConvocationDelayDays || "0") || 0;
      patch.auto_convocation_player_ids = editAutoConvocationPlayerIds;
    }

    // Chaque occurrence garde SA propre date limite (seule l'heure de la
    // journée est identique). `shiftDeadlineToOccurrence` recale l'échéance de
    // la référence sur la date de chaque autre occurrence.
    const rowDeadline = (occurrenceDate: string) =>
      editResponseDeadline
        ? shiftDeadlineToOccurrence(editDate, editResponseDeadline, occurrenceDate)
        : null;

    let updatedCount = 0;
    let skippedLocked = 0;

    if (scope === "all" && event.recurrence_group_id) {
      const deltaMs = new Date(editDate).getTime() - new Date(event.event_date).getTime();
      if (deltaMs !== 0) {
        const { data: groupRows } = await supabase
          .from("events")
          .select("id, event_date, end_date")
          .eq("recurrence_group_id", event.recurrence_group_id)
          .eq("team_id", event.team_id);
        if (groupRows) {
          for (const row of groupRows) {
            const shifted = new Date(new Date(row.event_date).getTime() + deltaMs).toISOString();
            // Une occurrence passée garde son historique figé : on ne la
            // décale pas (le trigger 080/081/105 refuserait le changement
            // d'event_date et d'end_date et annulerait toute la série).
            if (isEventLocked(row.event_date, row.end_date)) {
              skippedLocked++;
              continue;
            }
            const shiftedEnd = row.end_date
              ? new Date(new Date(row.end_date).getTime() + deltaMs).toISOString()
              : null;
            const { error } = await supabase
              .from("events")
              .update({ ...patch, event_date: shifted, end_date: shiftedEnd, response_deadline: rowDeadline(shifted) })
              .eq("id", row.id)
              .eq("team_id", event.team_id);
            if (error) {
              toast.error(`Erreur lors de la modification : ${error.message}`);
              setSaving(false);
              return;
            }
            updatedCount++;
          }
        }
      } else {
        const durationMinutes = getEventDurationMinutes(editDate, editEndDate || null);
        const { data: groupRows } = await supabase
          .from("events")
          .select("id, event_date, end_date")
          .eq("recurrence_group_id", event.recurrence_group_id)
          .eq("team_id", event.team_id);
        if (groupRows) {
          for (const row of groupRows) {
            if (isEventLocked(row.event_date, row.end_date)) {
              const { error: deadlineError } = await supabase
                .from("events")
                .update({ response_deadline: rowDeadline(row.event_date) })
                .eq("id", row.id)
                .eq("team_id", event.team_id);
              if (deadlineError) {
                toast.error(`Erreur lors de la modification : ${deadlineError.message}`);
                setSaving(false);
                return;
              }
              updatedCount++;
              continue;
            }
            const rowEndDate = editEndDate
              ? applyDurationToStart(row.event_date, durationMinutes)
              : null;
            const { error } = await supabase
              .from("events")
              .update({ ...patch, end_date: rowEndDate, response_deadline: rowDeadline(row.event_date) })
              .eq("id", row.id)
              .eq("team_id", event.team_id);
            if (error) {
              toast.error(`Erreur lors de la modification : ${error.message}`);
              setSaving(false);
              return;
            }
            updatedCount++;
          }
        }
      }

      if (updatedCount === 0) {
        toast.error("Aucune occurrence modifiable : toutes sont passées.");
        setSaving(false);
        return;
      }
      if (skippedLocked > 0) {
        toast.warning(
          `${skippedLocked} occurrence${skippedLocked > 1 ? "s" : ""} passée${skippedLocked > 1 ? "s" : ""} laissée${skippedLocked > 1 ? "s" : ""} intacte${skippedLocked > 1 ? "s" : ""} (planification verrouillée)`
        );
      }
    } else {
      patch.event_date = new Date(editDate).toISOString();
      patch.end_date = editEndDate ? new Date(editEndDate).toISOString() : null;
      patch.response_deadline = editResponseDeadline
        ? new Date(editResponseDeadline).toISOString()
        : null;
      const { error } = await supabase
        .from("events")
        .update(patch)
        .eq("id", event.id)
        .eq("team_id", event.team_id);
      if (error) {
        toast.error(`Erreur lors de la modification : ${error.message}`);
        setSaving(false);
        return;
      }
    }

    onSaved({
      ...event,
      title: editTitle.trim(),
      event_date: new Date(editDate).toISOString(),
      end_date: editEndDate ? new Date(editEndDate).toISOString() : null,
      meeting_time: editMeeting || null,
      location: editLocation.trim() || null,
      opponent: isMatch && editOpponent.trim() ? editOpponent.trim() : null,
      is_home: isMatch ? editIsHome : null,
      response_deadline: editResponseDeadline
        ? new Date(editResponseDeadline).toISOString()
        : null,
    });
    setSaving(false);
    setEditOpen(false);
    toast.success(
      scope === "all"
        ? `Toutes les occurrences modifiées (${updatedCount})`
        : "Événement modifié"
    );
    clearQueryCache();
  }

  async function saveCancel() {
    setSaving(true);
    const supabase = createClient();
    const nextStatus = event.status === "cancelled" ? "upcoming" : "cancelled";

    const q = supabase
      .from("events")
      .update({ status: nextStatus })
      .eq("team_id", event.team_id)
      .select("id, event_date");
    if (scope === "all" && event.recurrence_group_id) {
      q.eq("recurrence_group_id", event.recurrence_group_id);
    } else {
      q.eq("id", event.id);
    }
    const { data: rows, error } = await q;

    if (error) {
      toast.error(`Erreur : ${error.message}`);
      setSaving(false);
      return;
    }

    onSaved({ ...event, status: nextStatus });
    setSaving(false);
    setCancelOpen(false);
    if (nextStatus === "cancelled") {
      toast.success(
        scope === "all" ? `Toutes les occurrences annulées (${groupCount})` : "Événement annulé"
      );
      for (const row of rows || []) {
        await notifyPlayers(
          row.id,
          event.team_id,
          isMatch,
          `Événement annulé : ${event.title}`,
          `L'événement du ${formatEventDate(row.event_date)} est annulé.`,
          "event_cancelled"
        );
      }
    } else {
      toast.success(
        scope === "all" ? `Toutes les occurrences réactivées (${groupCount})` : "Événement réactivé"
      );
    }
    clearQueryCache();
  }

  const isCancelled = event.status === "cancelled";
  const locked = isEventLocked(event.event_date, event.end_date);

  async function saveDelete() {
    setSaving(true);
    const supabase = createClient();

    // Périmètre « toutes les occurrences » : le trigger SQL
    // `prevent_locked_event_delete` (migrations 080 → 081 → 105) rejette le lot
    // ENTIER si une seule occurrence est passée. On supprime donc occurrence par
    // occurrence, en laissant l'historique (les occurrences passées) intact.
    if (scope === "all" && event.recurrence_group_id) {
      const { data: groupRows } = await supabase
        .from("events")
        .select("id, event_date, end_date")
        .eq("recurrence_group_id", event.recurrence_group_id)
        .eq("team_id", event.team_id);

      let deletedCount = 0;
      let skippedLocked = 0;

      for (const row of groupRows || []) {
        if (isEventLocked(row.event_date, row.end_date)) {
          skippedLocked++;
          continue;
        }
        const { error } = await supabase
          .from("events")
          .delete()
          .eq("id", row.id)
          .eq("team_id", event.team_id);
        if (error) {
          setSaving(false);
          toast.error(`Erreur lors de la suppression : ${error.message}`);
          return;
        }
        deletedCount++;
      }

      setSaving(false);
      setDeleteOpen(false);

      if (deletedCount === 0) {
        toast.error("Aucune occurrence supprimable : toutes sont passées.");
        return;
      }
      if (skippedLocked > 0) {
        toast.warning(
          `${skippedLocked} occurrence${skippedLocked > 1 ? "s" : ""} passée${skippedLocked > 1 ? "s" : ""} laissée${skippedLocked > 1 ? "s" : ""} intacte${skippedLocked > 1 ? "s" : ""} (planification verrouillée)`
        );
      }
      toast.success(`Occurrences supprimées (${deletedCount})`);
      clearQueryCache();
      router.push("/calendar");
      return;
    }

    const { error } = await supabase
      .from("events")
      .delete()
      .eq("id", event.id)
      .eq("team_id", event.team_id);

    setSaving(false);
    setDeleteOpen(false);

    if (error) {
      toast.error(`Erreur lors de la suppression : ${error.message}`);
      return;
    }

    toast.success("Événement supprimé");
    clearQueryCache();
    router.push("/calendar");
  }

  async function saveResetPoll() {
    setSaving(true);
    try {
      const response = await authFetch(`/api/events/${event.id}/reset-poll`, {
        method: "POST",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || "Impossible de réinitialiser le sondage");
      }

      setSaving(false);
      setResetPollOpen(false);
      toast.success("Sondage réinitialisé - vous pouvez envoyer une nouvelle convocation");
      clearQueryCache();
      router.refresh();
    } catch (error) {
      setSaving(false);
      toast.error(`Erreur : ${error instanceof Error ? error.message : "Impossible de réinitialiser le sondage"}`);
    }
  }

  return (
    <>
      {locked && (
        <div className="flex w-full items-center gap-2 rounded-md bg-white/10 border border-white/20 px-3 py-2 text-xs text-white">
          <Info className="h-3.5 w-3.5 shrink-0" />
          Évènement passé — planification verrouillée (seul le report reste possible)
        </div>
      )}
      <Button
        size="sm"
        variant="outline"
        className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={openReport}
      >
        <CalendarClock className="h-3.5 w-3.5 mr-1" />
        {locked ? "Reporter (évènement passé)" : "Reporter"}
      </Button>
      <Button
        size="sm"
        variant="outline"
        className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={openEdit}
        disabled={locked}
      >
        <Pencil className="h-3.5 w-3.5 mr-1" />
        Modifier
      </Button>
      <Button
        size="sm"
        variant="outline"
        className={`disabled:opacity-50 disabled:cursor-not-allowed ${isCancelled ? "bg-green-500/80 border-green-400/30 text-white hover:bg-green-500" : "bg-red-500/80 border-red-400/30 text-white hover:bg-red-500"}`}
        onClick={() => { setScope("single"); setCancelOpen(true); }}
        disabled={locked}
      >
        {isCancelled ? (
          <><RotateCcw className="h-3.5 w-3.5 mr-1" />Réactiver</>
        ) : (
          <><XCircle className="h-3.5 w-3.5 mr-1" />Annuler</>
        )}
      </Button>
      <Button
        size="sm"
        variant="outline"
        className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={() => setResetPollOpen(true)}
        disabled={locked}
      >
        <RotateCcw className="h-3.5 w-3.5 mr-1" />
        Réinitialiser sondage
      </Button>
      <Button
        size="sm"
        variant="outline"
        className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={() => { setScope("single"); setDeleteOpen(true); }}
        disabled={locked}
      >
        <Trash2 className="h-3.5 w-3.5 mr-1" />
        Supprimer
      </Button>

      {/* Reporter */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reporter l&apos;événement</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Date et heure *</Label>
              <Input
                type="datetime-local"
                value={reportDate}
                onChange={(e) => {
                  const newValue = e.target.value;
                  setReportEndDate((prevEnd) =>
                    shiftEndDateLocalValue(reportDate, prevEnd, newValue)
                  );
                  setReportDate(newValue);
                }}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Heure de fin</Label>
              <Input
                type="datetime-local"
                value={reportEndDate}
                onChange={(e) => setReportEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Heure de RDV</Label>
              <Input
                type="time"
                value={reportMeeting}
                onChange={(e) => setReportMeeting(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Lieu</Label>
              <Input
                type="text"
                value={reportLocation}
                onChange={(e) => setReportLocation(e.target.value)}
                placeholder={event.location || ""}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                className="flex-1"
                onClick={() => setReportOpen(false)}
              >
                Annuler
              </Button>
              <Button
                type="button"
                className="flex-1 bg-[var(--color-primary-blue)] text-white font-semibold"
                disabled={!reportDate || saving}
                onClick={saveReport}
              >
                {saving ? "..." : "Reporter"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modifier */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier l&apos;événement</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <ScopeToggle scope={scope} onChange={setScope} groupCount={groupCount} show={hasRecurrences} />
            <div className="space-y-2">
              <Label>Titre *</Label>
              <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Date et heure *</Label>
              <Input
                type="datetime-local"
                value={editDate}
                onChange={(e) => {
                  const newValue = e.target.value;
                  setEditEndDate((prevEnd) =>
                    shiftEndDateLocalValue(editDate, prevEnd, newValue)
                  );
                  setEditDate(newValue);
                }}
                required
              />
              {hasRecurrences && scope === "all" && (
                <p className="text-xs text-muted-foreground">
                  Le décalage est appliqué à toutes les occurrences (la première prend cette date).
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Heure de fin</Label>
              <Input
                type="datetime-local"
                value={editEndDate}
                onChange={(e) => setEditEndDate(e.target.value)}
              />
              {hasRecurrences && scope === "all" && (
                <p className="text-xs text-muted-foreground">
                  Si la date est décalée, la durée de chaque occurrence est conservée.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Heure de RDV</Label>
              <Input type="time" value={editMeeting} onChange={(e) => setEditMeeting(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Date limite de réponse</Label>
              <div className="flex gap-2">
                <Input
                  type="datetime-local"
                  value={editResponseDeadline}
                  onChange={(e) => setEditResponseDeadline(e.target.value)}
                />
                {editResponseDeadline && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="shrink-0"
                    onClick={() => setEditResponseDeadline("")}
                  >
                    Retirer
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Facultatif. Passé ce délai, les joueurs et parents ne peuvent plus répondre.
                {hasRecurrences && scope === "all"
                  ? " Le délai est conservé relativement à chaque occurrence."
                  : ""}
              </p>
            </div>
            <div className="space-y-2">
              <LocationPicker
                teamId={event.team_id}
                value={editLocation}
                onChange={setEditLocation}
                isCoach
              />
            </div>
            {isMatch && (
              <div className="space-y-2">
                <Label>Adversaire</Label>
                <Input value={editOpponent} onChange={(e) => setEditOpponent(e.target.value)} placeholder="Nom de l'équipe adverse" />
              </div>
            )}
            {isMatch && (
              <div className="space-y-2">
                <Label>Domicile / Extérieur</Label>
                <Select value={editIsHome ? "home" : "away"} onValueChange={(v) => v && setEditIsHome(v === "home")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="home">Domicile</SelectItem>
                    <SelectItem value="away">Extérieur</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            {/* Auto-convocation settings (visible only for recurrence edits) */}
            {scope === "all" && hasRecurrences && (
              <>
                <div className="border-t pt-4 mt-4">
                  <h3 className="text-sm font-semibold mb-3">Convocations automatiques</h3>
                  
                  <div className="space-y-2">
                    <Label>Délai avant l&apos;événement (jours)</Label>
                    <Input
                      type="number"
                      min="0"
                      max="30"
                      value={editAutoConvocationDelayDays}
                      onChange={(e) => setEditAutoConvocationDelayDays(e.target.value)}
                      placeholder="Ex: 3 (envoyer 3 jours avant)"
                    />
                    <p className="text-xs text-muted-foreground">
                      Si 0, pas de convocation automatique. Sinon, envoie {editAutoConvocationDelayDays || "N"} jour(s) avant l&apos;événement.
                    </p>
                  </div>

                  {parseInt(editAutoConvocationDelayDays || "0") > 0 && (
                    <div className="space-y-2 mt-3">
                      <Label>Joueurs à convoquer automatiquement</Label>
                      <div className="border rounded-md p-2 max-h-48 overflow-y-auto space-y-1">
                        {availablePlayers.length === 0 ? (
                          <p className="text-xs text-muted-foreground p-2">Aucun joueur dans cette équipe</p>
                        ) : (
                          availablePlayers.map((player) => (
                            <label key={player.id} className="flex items-center gap-2 p-1 hover:bg-muted rounded cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editAutoConvocationPlayerIds.includes(player.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setEditAutoConvocationPlayerIds([...editAutoConvocationPlayerIds, player.id]);
                                  } else {
                                    setEditAutoConvocationPlayerIds(editAutoConvocationPlayerIds.filter((id) => id !== player.id));
                                  }
                                }}
                                className="w-4 h-4"
                              />
                              <span className="text-sm">{player.name}</span>
                            </label>
                          ))
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {editAutoConvocationPlayerIds.length} joueur(s) sélectionné(s)
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                className="flex-1"
                onClick={() => setEditOpen(false)}
              >
                Annuler
              </Button>
              <Button
                type="button"
                className="flex-1 bg-[var(--color-primary-blue)] text-white font-semibold"
                disabled={!editTitle.trim() || !editDate || saving}
                onClick={saveEdit}
              >
                {saving ? "..." : "Enregistrer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Annuler / Réactiver */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isCancelled ? "Réactiver l'événement" : "Annuler l'événement"}
            </DialogTitle>
            <DialogDescription>
              {isCancelled
                ? "L'événement redevient planifié."
                : "Les joueurs convoqués seront notifiés de l'annulation."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <ScopeToggle scope={scope} onChange={setScope} groupCount={groupCount} show={hasRecurrences} />
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="ghost" className="flex-1" onClick={() => setCancelOpen(false)}>
                Retour
              </Button>
              <Button
                type="button"
                className={`flex-1 font-semibold ${isCancelled ? "bg-green-600 text-white hover:bg-green-700" : "bg-red-600 text-white hover:bg-red-700"}`}
                disabled={saving}
                onClick={saveCancel}
              >
                {saving ? "..." : isCancelled ? "Réactiver" : "Confirmer l'annulation"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Supprimer */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer l&apos;événement</DialogTitle>
            <DialogDescription>
              L&apos;événement et toutes ses données (présences, stats, feuille de match...) seront définitivement supprimés. Aucune notification ne sera envoyée aux joueurs.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <ScopeToggle scope={scope} onChange={setScope} groupCount={groupCount} show={hasRecurrences} />
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="ghost" className="flex-1" onClick={() => setDeleteOpen(false)}>
                Retour
              </Button>
              <Button
                type="button"
                className="flex-1 bg-red-600 text-white hover:bg-red-700 font-semibold"
                disabled={saving}
                onClick={saveDelete}
              >
                {saving ? "..." : "Supprimer définitivement"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Réinitialiser sondage */}
      <Dialog open={resetPollOpen} onOpenChange={setResetPollOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Réinitialiser le sondage</DialogTitle>
            <DialogDescription>
              Toutes les réponses des joueurs seront supprimées. Vous pourrez envoyer une nouvelle convocation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="ghost" className="flex-1" onClick={() => setResetPollOpen(false)}>
                Annuler
              </Button>
              <Button
                type="button"
                className="flex-1 bg-orange-600 text-white hover:bg-orange-700 font-semibold"
                disabled={saving}
                onClick={saveResetPoll}
              >
                {saving ? "..." : "Réinitialiser"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
