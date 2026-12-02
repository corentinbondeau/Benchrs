"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth";
import { useTeam } from "@/lib/team";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  Check,
  Loader2,
  Plus,
  Trash2,
  Vote,
  X,
  Clock,
} from "lucide-react";
import { toast } from "sonner";

/* ─── Availability / Indisponibilités ─── */
type Availability = {
  id: string;
  team_id: string;
  player_id: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  profile?: { first_name: string; last_name: string } | null;
};

/* ─── Poll / Sondage ─── */
interface PollVote {
  poll_id: string;
  user_id: string;
  option_index: number;
}

interface Poll {
  id: string;
  team_id: string;
  title: string;
  options: string[];
  is_active: boolean;
  created_by: string;
  created_at: string;
  event_id?: string;
}

/* ─── Convocation (from calendar/events) ─── */
interface Convocation {
  id: string;
  event_id: string;
  team_id: string;
  event?: {
    id: string;
    title: string;
    start_date: string;
  };
}

export default function AttendancePage() {
  const { user } = useAuth();
  const { currentTeam, userRole } = useTeam();
  const isCoach = userRole === "coach" || userRole === "owner";

  /* ─── Availability State ─── */
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [availabilityFormOpen, setAvailabilityFormOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [savingAvailability, setSavingAvailability] = useState(false);

  /* ─── Poll State ─── */
  const [polls, setPolls] = useState<Poll[]>([]);
  const [votes, setVotes] = useState<PollVote[]>([]);
  const [pollLoading, setPollLoading] = useState(true);
  const [createPollOpen, setCreatePollOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [pollTitle, setPollTitle] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);

  const supabase = createClient();

  /* ─── Load Availability ─── */
  const loadAvailability = useCallback(async () => {
    if (!currentTeam) return;
    let query = supabase
      .from("player_availability")
      .select("id, team_id, player_id, start_date, end_date, reason")
      .eq("team_id", currentTeam.id)
      .order("start_date", { ascending: true });

    if (!isCoach && user?.id) {
      query = query.eq("player_id", user.id);
    }

    const { data } = await query;
    setAvailabilities((data as Availability[]) || []);
    setAvailabilityLoading(false);
  }, [currentTeam, isCoach, user?.id, supabase]);

  /* ─── Load Polls ─── */
  const loadPolls = useCallback(async () => {
    if (!currentTeam) return;
    const { data: pollsData } = await supabase
      .from("polls")
      .select("*")
      .eq("team_id", currentTeam.id)
      .order("created_at", { ascending: false });

    const { data: votesData } = await supabase
      .from("poll_votes")
      .select("*")
      .eq("team_id", currentTeam.id);

    setPolls((pollsData as Poll[]) || []);
    setVotes((votesData as PollVote[]) || []);
    setPollLoading(false);
  }, [currentTeam, supabase]);

  useEffect(() => {
    loadAvailability();
    loadPolls();
  }, [loadAvailability, loadPolls]);

  /* ─── Availability Handlers ─── */
  async function addAvailability() {
    if (!currentTeam || !user?.id || !startDate || !endDate) {
      toast.error("Veuillez remplir les dates");
      return;
    }
    setSavingAvailability(true);
    const { error } = await supabase.from("player_availability").insert({
      team_id: currentTeam.id,
      player_id: user.id,
      start_date: startDate,
      end_date: endDate,
      reason: reason || null,
      created_by: user.id,
    });
    setSavingAvailability(false);
    if (error) {
      toast.error("Erreur lors de l'ajout");
      return;
    }
    toast.success("Indisponibilité ajoutée");
    setAvailabilityFormOpen(false);
    setStartDate("");
    setEndDate("");
    setReason("");
    loadAvailability();
  }

  async function removeAvailability(id: string) {
    const { error } = await supabase.from("player_availability").delete().eq("id", id);
    if (error) {
      toast.error("Erreur");
      return;
    }
    toast.success("Supprimé");
    loadAvailability();
  }

  /* ─── Poll Handlers ─── */
  async function createPoll() {
    if (!currentTeam || !user?.id || !pollTitle || pollOptions.some((o) => !o.trim())) {
      toast.error("Remplissez le titre et au moins 2 options");
      return;
    }
    setCreating(true);
    const { error } = await supabase.from("polls").insert({
      team_id: currentTeam.id,
      title: pollTitle,
      options: pollOptions,
      is_active: true,
      created_by: user.id,
    });
    setCreating(false);
    if (error) {
      toast.error("Erreur création sondage");
      return;
    }
    toast.success("Sondage créé");
    setCreatePollOpen(false);
    setPollTitle("");
    setPollOptions(["", ""]);
    loadPolls();
  }

  async function votePoll(pollId: string, optionIndex: number) {
    if (!currentTeam || !user?.id) return;
    const { error } = await supabase.from("poll_votes").insert({
      poll_id: pollId,
      team_id: currentTeam.id,
      user_id: user.id,
      option_index: optionIndex,
    });
    if (error) {
      toast.error("Erreur vote");
      return;
    }
    toast.success("Vote enregistré");
    loadPolls();
  }

  async function closePoll(pollId: string) {
    const { error } = await supabase
      .from("polls")
      .update({ is_active: false })
      .eq("id", pollId);
    if (error) {
      toast.error("Erreur fermeture");
      return;
    }
    toast.success("Sondage fermé");
    loadPolls();
  }

  async function deletePoll(pollId: string) {
    const { error } = await supabase.from("polls").delete().eq("id", pollId);
    if (error) {
      toast.error("Erreur suppression");
      return;
    }
    toast.success("Sondage supprimé");
    loadPolls();
  }

  return (
    <div className="container max-w-4xl py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Présences & Convocations</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Gérez vos indisponibilités, répondez aux sondages et consultez les convocations
        </p>
      </div>

      <Tabs defaultValue="availability" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="availability" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Indisponibilités
          </TabsTrigger>
          <TabsTrigger value="polls" className="flex items-center gap-2">
            <Vote className="h-4 w-4" />
            Sondages
          </TabsTrigger>
          <TabsTrigger value="convocations" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Convocations
          </TabsTrigger>
        </TabsList>

        {/* ─── Tab 1: Indisponibilités ─── */}
        <TabsContent value="availability" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Mes Indisponibilités</CardTitle>
              {!isCoach && (
                <Button size="sm" onClick={() => setAvailabilityFormOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Ajouter
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {availabilityLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : availabilities.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune indisponibilité enregistrée</p>
              ) : (
                <div className="space-y-3">
                  {availabilities.map((avail) => (
                    <div
                      key={avail.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted"
                    >
                      <div>
                        <p className="font-medium text-sm">
                          {new Date(avail.start_date).toLocaleDateString("fr-FR")} →{" "}
                          {new Date(avail.end_date).toLocaleDateString("fr-FR")}
                        </p>
                        {avail.reason && (
                          <p className="text-xs text-muted-foreground">{avail.reason}</p>
                        )}
                      </div>
                      {!isCoach && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeAvailability(avail.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Add Availability Dialog */}
          <Dialog open={availabilityFormOpen} onOpenChange={setAvailabilityFormOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ajouter une indisponibilité</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="start-date">Date début</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="end-date">Date fin</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="reason">Raison (optionnel)</Label>
                  <Input
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Ex: blessure, congés..."
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setAvailabilityFormOpen(false)}
                >
                  Annuler
                </Button>
                <Button
                  onClick={addAvailability}
                  disabled={savingAvailability}
                >
                  {savingAvailability ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4 mr-2" />
                  )}
                  Ajouter
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* ─── Tab 2: Sondages ─── */}
        <TabsContent value="polls" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Sondages</CardTitle>
              {isCoach && (
                <Button size="sm" onClick={() => setCreatePollOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Créer
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {pollLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : polls.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucun sondage en cours</p>
              ) : (
                <div className="space-y-4">
                  {polls.map((poll) => {
                    const userVote = votes.find(
                      (v) => v.poll_id === poll.id && v.user_id === user?.id
                    );
                    const totalVotes = votes.filter((v) => v.poll_id === poll.id).length;
                    return (
                      <div
                        key={poll.id}
                        className="p-3 rounded-lg border border-border space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-sm">{poll.title}</p>
                          {isCoach && (
                            <div className="flex gap-1">
                              {poll.is_active && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => closePoll(poll.id)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => deletePoll(poll.id)}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          )}
                        </div>

                        <div className="text-xs text-muted-foreground">
                          {totalVotes} vote{totalVotes !== 1 ? "s" : ""}
                        </div>

                        {poll.is_active ? (
                          <div className="space-y-1.5">
                            {poll.options.map((option, idx) => {
                              const optionVotes = votes.filter(
                                (v) => v.poll_id === poll.id && v.option_index === idx
                              ).length;
                              const isSelected = userVote?.option_index === idx;
                              return (
                                <Button
                                  key={idx}
                                  variant={isSelected ? "default" : "outline"}
                                  className="w-full justify-between text-left"
                                  onClick={() => votePoll(poll.id, idx)}
                                  disabled={!poll.is_active}
                                >
                                  <span>{option}</span>
                                  <span className="text-xs">
                                    {optionVotes} ({totalVotes > 0 ? Math.round((optionVotes / totalVotes) * 100) : 0}%)
                                  </span>
                                </Button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">Sondage fermé</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Create Poll Dialog */}
          <Dialog open={createPollOpen} onOpenChange={setCreatePollOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Créer un sondage</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="poll-title">Question</Label>
                  <Input
                    id="poll-title"
                    value={pollTitle}
                    onChange={(e) => setPollTitle(e.target.value)}
                    placeholder="Ex: Présent dimanche?"
                  />
                </div>
                <div>
                  <Label>Options</Label>
                  {pollOptions.map((option, idx) => (
                    <Input
                      key={idx}
                      value={option}
                      onChange={(e) => {
                        const newOptions = [...pollOptions];
                        newOptions[idx] = e.target.value;
                        setPollOptions(newOptions);
                      }}
                      placeholder={`Option ${idx + 1}`}
                      className="mb-1.5"
                    />
                  ))}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPollOptions([...pollOptions, ""])}
                    className="w-full mt-1"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Ajouter option
                  </Button>
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setCreatePollOpen(false)}
                >
                  Annuler
                </Button>
                <Button onClick={createPoll} disabled={creating}>
                  {creating ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4 mr-2" />
                  )}
                  Créer
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* ─── Tab 3: Convocations (placeholder) ─── */}
        <TabsContent value="convocations" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Convocations</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Les convocations sont affichées dans l'agenda. Consultez le calendrier pour plus de détails sur vos matchs.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
