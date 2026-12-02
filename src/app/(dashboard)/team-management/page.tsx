"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { authFetch } from "@/lib/api-client";
import { useTeam } from "@/lib/team";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { Shield, Users, Baby, FileText, Download, Loader2, MessageCircle, UserPlus, MoreHorizontal, GitCompareArrows } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/ui/empty-state";
import type { Profile } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type Section = { key: "coach" | "player" | "parent"; label: string; icon: typeof Shield; color: string; bg: string };

const SECTIONS: Section[] = [
  { key: "coach", label: "Coachs", icon: Shield, color: "text-amber-600", bg: "bg-amber-100" },
  { key: "player", label: "Joueurs", icon: Users, color: "text-[var(--color-primary-blue)]", bg: "bg-blue-100" },
  { key: "parent", label: "Parents", icon: Baby, color: "text-emerald-600", bg: "bg-emerald-100" },
];

type AddPlayerForm = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  position: string;
  shirtNumber: string;
  hasEmail: boolean;
  email: string;
};

import { POSITIONS } from "@/lib/positions";
import { OnboardingTip } from "@/components/OnboardingTips";
import { CompareDialog } from "./CompareDialog";

export default function RosterPage() {
  const { user } = useAuth();
  const { currentTeam, userRole } = useTeam();
  const isOwner = userRole === "owner";
  const canAddPlayer = userRole === "owner" || userRole === "coach";
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [memberIds, setMemberIds] = useState<Record<string, string>>({});
  const [muteStatuses, setMuteStatuses] = useState<Record<string, string | null>>({});
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<"csv" | "pdf" | null>(null);
  const [managing, setManaging] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addForm, setAddForm] = useState<AddPlayerForm>({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    position: "",
    shirtNumber: "",
    hasEmail: false,
    email: "",
  });
  const [addSaving, setAddSaving] = useState(false);
  const [parentLinks, setParentLinks] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!currentTeam) return;
    const supabase = createClient();

    async function loadMembers() {
      const { data: rows } = await supabase
        .from("team_members")
        .select("id, user_id, role, mute_status")
        .eq("team_id", currentTeam!.id);

      if (!rows || rows.length === 0) {
        setAllProfiles([]);
        setLoading(false);
        return;
      }

      const roleMap: Record<string, string> = {};
      const memberIdMap: Record<string, string> = {};
      const muteMap: Record<string, string | null> = {};
      for (const r of rows as { id: string; user_id: string; role: string; mute_status: string | null }[]) {
        roleMap[r.user_id] = r.role === "owner" ? "coach" : r.role;
        memberIdMap[r.user_id] = r.id;
        muteMap[r.user_id] = r.mute_status ?? null;
      }

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, role, position, shirt_number, date_of_birth, phone, vma, vmi, avatar_url, city")
        .in("id", rows.map((r) => r.user_id))
        .order("last_name", { ascending: true });

      const profList = ((profiles as Profile[]) || []).map((p) => ({
        ...p,
        role: (roleMap[p.id] || p.role) as Profile["role"],
      }));
      setAllProfiles(profList);
      setMemberIds(memberIdMap);
      setMuteStatuses(muteMap);
      
      // Load parent links
      const { data: links } = await supabase
        .from("parent_student")
        .select("parent_id, student_id")
        .eq("team_id", currentTeam!.id);
      const map: Record<string, string[]> = {};
      const playerNames: Record<string, string> = {};
      for (const p of profList) {
        if (p.role === "player") playerNames[p.id] = `${p.first_name || ""} ${p.last_name || ""}`.trim();
      }
      for (const l of (links || []) as { parent_id: string; student_id: string | null; player_id?: string | null }[]) {
        if (!map[l.parent_id]) map[l.parent_id] = [];
        const studentId = l.student_id || l.player_id;
        const name = studentId ? playerNames[studentId] : undefined;
        if (name && !map[l.parent_id].includes(name)) map[l.parent_id].push(name);
      }
      setParentLinks(map);
      setLoading(false);
    }

    loadMembers();
  }, [currentTeam?.id]);

  async function handleAddPlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!currentTeam) return;
    setAddSaving(true);
    try {
      const res = await authFetch("/api/auth/create-player", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: currentTeam.id,
          firstName: addForm.firstName,
          lastName: addForm.lastName,
          dateOfBirth: addForm.dateOfBirth || undefined,
          position: addForm.position || undefined,
          shirtNumber: addForm.shirtNumber || undefined,
          email: addForm.hasEmail && addForm.email ? addForm.email : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erreur lors de la création du joueur");
        return;
      }
      toast.success("Joueur créé avec succès");
      setAddDialogOpen(false);
      setAddForm({ firstName: "", lastName: "", dateOfBirth: "", position: "", shirtNumber: "", hasEmail: false, email: "" });
      const supabase = createClient();
      const { data: rows } = await supabase
          .from("team_members")
          .select("id, user_id, role, mute_status")
          .eq("team_id", currentTeam.id);
      if (rows && rows.length > 0) {
        const roleMap: Record<string, string> = {};
        const memberIdMap: Record<string, string> = {};
        const muteMap: Record<string, string | null> = {};
        for (const r of rows as { id: string; user_id: string; role: string; mute_status: string | null }[]) {
          roleMap[r.user_id] = r.role === "owner" ? "coach" : r.role;
          memberIdMap[r.user_id] = r.id;
          muteMap[r.user_id] = r.mute_status ?? null;
        }
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, first_name, last_name, role, position, shirt_number, date_of_birth, phone, vma, vmi, avatar_url, city")
          .in("id", rows.map((r) => r.user_id))
          .order("last_name", { ascending: true });
        setAllProfiles(
          ((profiles as Profile[]) || []).map((p) => ({
            ...p,
            role: (roleMap[p.id] || p.role) as Profile["role"],
          }))
        );
        setMemberIds(memberIdMap);
        setMuteStatuses(muteMap);
      }
    } catch {
      toast.error("Erreur de connexion au serveur");
    } finally {
      setAddSaving(false);
    }
  }

  if (!currentTeam) {
    return (
      <div className="section-gap">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="space-y-3 mt-4">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  function csvCell(value: string | number | null | undefined): string {
    const s = value === null || value === undefined ? "" : String(value);
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function exportCsv() {
    if (allProfiles.length === 0) return;
    const rows: string[] = [
      "Nom;Prénom;Rôle;Poste;N°;Naissance;Téléphone;VMA;VMI",
    ];
    for (const p of allProfiles) {
      rows.push(
        [
          csvCell(p.last_name),
          csvCell(p.first_name),
          csvCell(p.role),
          csvCell(p.position || (p.role === "player" ? "Joueur" : "")),
          csvCell(p.shirt_number),
          csvCell(p.date_of_birth ? new Date(p.date_of_birth).toLocaleDateString("fr-FR") : ""),
          csvCell(p.phone),
          csvCell(p.vma),
          csvCell(p.vmi),
        ].join(";")
      );
    }
    const blob = new Blob(["\uFEFF" + rows.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `effectif-${currentTeam!.name.replace(/\s+/g, "-").toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportPdf() {
    if (!currentTeam) return;
    setExporting("pdf");
    try {
      const res = await authFetch("/api/export/roster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: currentTeam.id }),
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
      a.download = `effectif-${currentTeam.name.replace(/\s+/g, "-").toLowerCase()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(String(e));
    } finally {
      setExporting(null);
    }
  }

  const coaches = allProfiles.filter((p) => p.role === "coach");
  const players = allProfiles.filter((p) => p.role === "player");
  const parents = allProfiles.filter((p) => p.role === "parent");

  if (loading || !currentTeam) {
    return (
      <div className="section-gap">
        <div>
          <h1 className="text-2xl font-bold">Equipe</h1>
          <p className="text-sm text-muted-foreground mt-1">{currentTeam?.name || "Chargement..."}</p>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  function RoleSection({ section }: { section: Section }) {
    const profiles = section.key === "coach" ? coaches : section.key === "player" ? players : parents;
    const Icon = section.icon;

    if (profiles.length === 0) return null;

    return (
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
          <Icon className={`h-4 w-4 ${section.color}`} />
          <h3 className="font-semibold text-sm">
            {section.label}
          </h3>
          <span className="text-xs text-muted-foreground">{profiles.length}</span>
        </div>
        <div className="divide-y divide-border">
          {profiles.map((profile) => {
            const initials = `${profile.first_name[0]}${profile.last_name[0]}`;
            const isPlayer = section.key === "player";
            return (
              <div key={profile.id} className="flex items-center gap-3 px-4 py-3">
                <Link href={`/stats/${profile.id}`} className="flex items-center gap-3 flex-1 min-w-0 active:opacity-70 transition-opacity">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold shrink-0 ${section.bg} ${section.color}`}
                  >
                    {isPlayer && profile.shirt_number ? profile.shirt_number : initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {profile.first_name} {profile.last_name}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs text-muted-foreground truncate">
                        {profile.role === "parent"
                          ? (parentLinks[profile.id]?.length ? `Parent de ${parentLinks[profile.id].join(", ")}` : "Parent")
                          : isPlayer
                          ? (profile.position || "Joueur")
                          : section.label.slice(0, -1)}
                      </p>
                      {!isPlayer && profile.city && (
                        <span className="text-xs text-muted-foreground">· {profile.city}</span>
                      )}
                      {isPlayer && muteStatuses[profile.id] === "mute" && (
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                          Muté
                        </span>
                      )}
                      {isPlayer && muteStatuses[profile.id] === "mute_hors_periode" && (
                        <span className="inline-flex items-center rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                          Muté HP
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                {/* Action buttons */}
                <div className="flex items-center gap-1 shrink-0">
                  {isPlayer && (userRole === "coach" || userRole === "owner") && (
                    <Link
                      href={`/chat?player=${profile.id}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted transition-colors"
                      title="Discuter avec les parents"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </Link>
                  )}
                  {isOwner && profile.id !== user?.id && memberIds[profile.id] && (
                    <div className={`items-center gap-1 ${managing ? "flex" : "max-md:hidden md:flex"}`}>
                      <select
                        value={profile.role === "coach" ? "coach" : profile.role === "parent" ? "parent" : "player"}
                        onChange={async (e) => {
                          e.stopPropagation();
                          const newRole = e.target.value;
                          const supabase = createClient();
                          const { error } = await supabase
                            .from("team_members")
                            .update({ role: newRole })
                            .eq("id", memberIds[profile.id]);
                          if (error) {
                            toast.error("Impossible de modifier le rôle");
                            return;
                          }
                          toast.success(`Rôle modifié`);
                          setAllProfiles((prev) =>
                            prev.map((p) =>
                              p.id === profile.id ? { ...p, role: newRole as Profile["role"] } : p
                            )
                          );
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="h-8 rounded-lg border border-input bg-background px-2 text-xs cursor-pointer"
                        title="Modifier le rôle"
                      >
                        <option value="player">Joueur</option>
                        <option value="coach">Coach</option>
                        <option value="parent">Parent</option>
                      </select>
                      {isPlayer && (
                        <select
                          value={muteStatuses[profile.id] ?? ""}
                          onChange={async (e) => {
                            e.stopPropagation();
                            const newMuteStatus = e.target.value || null;
                            const supabase = createClient();
                            const { error } = await supabase
                              .from("team_members")
                              .update({ mute_status: newMuteStatus })
                              .eq("id", memberIds[profile.id]);
                            if (error) {
                              toast.error(`Impossible de modifier le statut : ${error.message}`);
                              return;
                            }
                            toast.success("Statut de mutation modifié");
                            setMuteStatuses((prev) => ({
                              ...prev,
                              [profile.id]: newMuteStatus,
                            }));
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="h-8 rounded-lg border border-input bg-background px-2 text-xs cursor-pointer"
                          title="Modifier le statut de mutation"
                        >
                          <option value="">Non muté</option>
                          <option value="mute">Muté</option>
                          <option value="mute_hors_periode">Muté HP</option>
                        </select>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="section-gap">
      {isOwner && (
        <OnboardingTip
          tipKey="roster-invite"
          title="Invitez vos joueurs"
          description="Invitez vos joueurs en partageant le code d'invitation dans Paramètres > Equipe."
        />
      )}
      {/* Page header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start justify-between gap-4 w-full md:w-auto">
          <div>
            <h1 className="text-2xl font-bold">Equipe</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {players.length} joueur{players.length > 1 ? "s" : ""} &middot; {currentTeam.name}
            </p>
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={() => setManaging((m) => !m)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors md:hidden ${
                managing
                  ? "border-transparent bg-[var(--color-primary-blue)] text-white"
                  : "border-border text-muted-foreground hover:bg-muted/50"
              }`}
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
              {managing ? "Terminer" : "Gérer"}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(userRole === "coach" || userRole === "owner") && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 transition-colors"
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              Comparer
            </button>
          )}
          {canAddPlayer && (
            <button
              type="button"
              onClick={() => setAddDialogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 transition-colors"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Ajouter
            </button>
          )}
          {(userRole === "coach" || userRole === "owner") && allProfiles.length > 0 && (
            <>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 transition-colors"
              >
                <FileText className="h-3.5 w-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={exportPdf}
                disabled={exporting === "pdf"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary-blue)] px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {exporting === "pdf" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                PDF
              </button>
            </>
          )}
        </div>
      </div>

      {allProfiles.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucun membre"
          description="Invitez des joueurs via le code d'invitation de l'équipe."
          action={canAddPlayer ? { label: "Ajouter un joueur", onClick: () => setAddDialogOpen(true) } : undefined}
        />
      ) : (
        <div className="space-y-4">
          {SECTIONS.map((section) => <RoleSection key={section.key} section={section} />)}
        </div>
      )}

      {/* Dialog ajout joueur */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un joueur</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddPlayer} className="space-y-3 mt-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Prénom *</label>
                <input
                  required
                  type="text"
                  value={addForm.firstName}
                  onChange={(e) => setAddForm((f) => ({ ...f, firstName: e.target.value }))}
                  placeholder="Prénom"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-blue)]/40"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Nom *</label>
                <input
                  required
                  type="text"
                  value={addForm.lastName}
                  onChange={(e) => setAddForm((f) => ({ ...f, lastName: e.target.value }))}
                  placeholder="Nom"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-blue)]/40"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">Adresse email</label>
              <div className="flex gap-3">
                <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="hasEmail"
                    checked={!addForm.hasEmail}
                    onChange={() => setAddForm((f) => ({ ...f, hasEmail: false, email: "" }))}
                    className="accent-[var(--color-primary-blue)]"
                  />
                  Pas d&apos;email
                </label>
                <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="hasEmail"
                    checked={addForm.hasEmail}
                    onChange={() => setAddForm((f) => ({ ...f, hasEmail: true }))}
                    className="accent-[var(--color-primary-blue)]"
                  />
                  A une adresse email
                </label>
              </div>
              {addForm.hasEmail && (
                <input
                  type="email"
                  required
                  value={addForm.email}
                  onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="email@exemple.com"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-blue)]/40"
                />
              )}
              {!addForm.hasEmail && (
                <p className="text-[11px] text-muted-foreground">
                  Un compte de service sera créé. L&apos;enfant pourra revendiquer son compte plus tard en ajoutant son email.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">Date de naissance</label>
              <input
                type="date"
                value={addForm.dateOfBirth}
                onChange={(e) => setAddForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-blue)]/40"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Poste</label>
                <select
                  value={addForm.position}
                  onChange={(e) => setAddForm((f) => ({ ...f, position: e.target.value }))}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-blue)]/40"
                >
                  <option value="">— Poste —</option>
                  {POSITIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">N° maillot</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={addForm.shirtNumber}
                  onChange={(e) => setAddForm((f) => ({ ...f, shirtNumber: e.target.value }))}
                  placeholder="Ex : 10"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-blue)]/40"
                />
              </div>
            </div>
            <DialogFooter className="-mx-0 -mb-0 border-t-0 bg-transparent p-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddDialogOpen(false)}
                disabled={addSaving}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={addSaving}
                className="bg-[var(--color-primary-blue)] text-white hover:bg-[var(--color-primary-blue)]/90"
              >
                {addSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Créer le joueur"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <CompareDialog open={compareOpen} onOpenChange={setCompareOpen} profiles={allProfiles} />
    </div>
  );
}
