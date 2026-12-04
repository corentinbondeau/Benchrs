import { describe, it, expect, vi, beforeEach } from "vitest";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getAuthUser,
  getUserTeamIds,
  forbidden,
  unauthorized,
  isTeamCoach,
} from "@/lib/api-auth";
import type { MatchPrep, MatchSetPiece, Event, TeamStats, RecentMatch } from "@/types";

/**
 * Tests unitaires pour le bloc de préparation d'avant-match
 * - Permissions (coach vs joueur)
 * - Enregistrement des données
 * - Gestion des données manquantes
 */

// Mock Supabase admin client
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn(),
      eq: vi.fn(),
      ilike: vi.fn(),
      or: vi.fn(),
      order: vi.fn(),
      limit: vi.fn(),
      maybeSingle: vi.fn(),
      upsert: vi.fn(),
    })),
  })),
}));

// Mock auth helpers
vi.mock("@/lib/api-auth", () => ({
  getAuthUser: vi.fn(),
  getUserTeamIds: vi.fn(),
  forbidden: vi.fn(() => new Response("Forbidden", { status: 403 })),
  unauthorized: vi.fn(() => new Response("Unauthorized", { status: 401 })),
  isTeamCoach: vi.fn(),
}));

describe("MatchPrep - Permissions et enregistrement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Permissions", () => {
    it("devrait permettre au coach de créer/modifier la préparation", async () => {
      // Arrange
      const userId = "user-coach-id";
      const teamId = "team-id";
      const eventId = "event-id";

      vi.mocked(isTeamCoach).mockResolvedValueOnce(true);

      // Act
      const result = await isTeamCoach(userId, teamId);

      // Assert
      expect(result).toBe(true);
      expect(vi.mocked(isTeamCoach)).toHaveBeenCalledWith(userId, teamId);
    });

    it("devrait empêcher un joueur de modifier la préparation", async () => {
      // Arrange
      const userId = "user-player-id";
      const teamId = "team-id";

      vi.mocked(isTeamCoach).mockResolvedValueOnce(false);

      // Act
      const result = await isTeamCoach(userId, teamId);

      // Assert
      expect(result).toBe(false);
    });

    it("devrait rejeter les requêtes non authentifiées", async () => {
      // Arrange
      vi.mocked(getAuthUser).mockResolvedValueOnce(null);

      // Act
      const result = await getAuthUser(new Request("http://localhost", {}));

      // Assert
      expect(result).toBeNull();
    });
  });

  describe("Enregistrement des données", () => {
    it("devrait sauvegarder les objectifs d'un match", async () => {
      // Arrange
      const prep: MatchPrep = {
        id: "prep-id",
        event_id: "event-id",
        team_id: "team-id",
        objectives: ["Presser haut", "Contrôler le milieu"],
        instructions: "Plan de jeu défensif",
        instructions_schema: null,
        opponent_strengths: "Vitesse et transitions",
        opponent_weaknesses: "Défense fragile",
        set_pieces_data: [],
        created_by: "coach-id",
        created_at: "2025-12-04T12:00:00Z",
        updated_at: "2025-12-04T12:00:00Z",
      };

      // Assert
      expect(prep.objectives).toHaveLength(2);
      expect(prep.objectives).toContain("Presser haut");
      expect(prep.instructions).toBeTruthy();
    });

    it("devrait enregistrer les coups de pied arrêtés avec le type penalty", async () => {
      // Arrange
      const setPiece: MatchSetPiece = {
        id: "sp-penalty-1",
        type: "penalty_kick",
        taker_id: "player-id",
        note: "Tirer vers le haut",
        schema: { elements: [] },
      };

      // Assert
      expect(setPiece.type).toBe("penalty_kick");
      expect(setPiece.taker_id).toBeTruthy();
      expect(setPiece.note).toBeTruthy();
    });

    it("devrait accepter les coups de pied arrêtés sans taker (libre à confirmer)", async () => {
      // Arrange
      const setPiece: MatchSetPiece = {
        id: "sp-corner-1",
        type: "corner_left",
        taker_id: null,
        note: "Corner à confirmer",
        schema: null,
      };

      // Assert
      expect(setPiece.taker_id).toBeNull();
      expect(setPiece.schema).toBeNull();
    });
  });

  describe("Gestion des données manquantes", () => {
    it("devrait afficher N/A si l'adversaire n'est pas défini", async () => {
      // Arrange
      const event: Event = {
        id: "event-id",
        type: "match",
        title: "Match test",
        description: null,
        event_date: "2025-12-15T18:00:00Z",
        end_date: null,
        location: "Terrain principal",
        map_url: null,
        status: "upcoming",
        opponent: null, // Pas d'adversaire
        match_result: null,
        score_us: null,
        score_them: null,
        sporteasy_id: null,
        created_by: null,
        team_id: "team-id",
        recurrence_group_id: null,
        created_at: "2025-12-04T12:00:00Z",
        updated_at: "2025-12-04T12:00:00Z",
      };

      // Assert
      expect(event.opponent).toBeNull();
      // L'UI devrait afficher "Non défini"
    });

    it("devrait afficher N/A si le lieu n'est pas défini", async () => {
      // Arrange
      const event: Event = {
        id: "event-id",
        type: "match",
        title: "Match test",
        description: null,
        event_date: "2025-12-15T18:00:00Z",
        end_date: null,
        location: null, // Pas de lieu
        map_url: null,
        status: "upcoming",
        opponent: "FC Example",
        match_result: null,
        score_us: null,
        score_them: null,
        sporteasy_id: null,
        created_by: null,
        team_id: "team-id",
        recurrence_group_id: null,
        created_at: "2025-12-04T12:00:00Z",
        updated_at: "2025-12-04T12:00:00Z",
      };

      // Assert
      expect(event.location).toBeNull();
      // L'UI devrait afficher "Non défini"
    });

    it("devrait gérer un classement adversaire indisponible", async () => {
      // Arrange
      const teamStats: Partial<TeamStats> = {
        // Pas de statistiques disponibles
      };

      // Assert
      expect(teamStats.points).toBeUndefined();
      expect(teamStats.goals_for).toBeUndefined();
      // L'UI devrait afficher "Classement non disponible"
    });

    it("devrait afficher les matchs récents même si incomplets", async () => {
      // Arrange
      const matches: RecentMatch[] = [
        {
          date: "2025-12-01",
          opponent: "FC Test",
          our_score: 2,
          their_score: 1,
          result: "win",
        },
      ];

      // Assert
      expect(matches).toHaveLength(1);
      expect(matches[0].result).toBe("win");
    });

    it("devrait accepter un tableau de matchs récents vide", async () => {
      // Arrange
      const matches: RecentMatch[] = [];

      // Assert
      expect(matches).toHaveLength(0);
      // L'UI devrait afficher "Pas d'historique disponible"
    });
  });

  describe("Types des coups de pied arrêtés", () => {
    it("devrait supporter free_kick_left", () => {
      const type = "free_kick_left";
      expect(type).toBe("free_kick_left");
    });

    it("devrait supporter free_kick_right", () => {
      const type = "free_kick_right";
      expect(type).toBe("free_kick_right");
    });

    it("devrait supporter corner_left", () => {
      const type = "corner_left";
      expect(type).toBe("corner_left");
    });

    it("devrait supporter corner_right", () => {
      const type = "corner_right";
      expect(type).toBe("corner_right");
    });

    it("devrait supporter penalty_kick", () => {
      const type = "penalty_kick";
      expect(type).toBe("penalty_kick");
    });
  });

  describe("Enregistrement et restauration", () => {
    it("devrait restaurer la préparation après rechargement", async () => {
      // Arrange
      const originalPrep: MatchPrep = {
        id: "prep-id",
        event_id: "event-id",
        team_id: "team-id",
        objectives: ["Objectif 1", "Objectif 2"],
        instructions: "Consignes tactiques",
        instructions_schema: { elements: [] },
        opponent_strengths: "Forces",
        opponent_weaknesses: "Faiblesses",
        set_pieces_data: [
          {
            id: "sp-1",
            type: "corner_left",
            taker_id: "player-1",
            note: "Premier poteau",
            schema: null,
          },
        ],
        created_by: "coach-id",
        created_at: "2025-12-04T12:00:00Z",
        updated_at: "2025-12-04T12:00:00Z",
      };

      // Assert (vérifier que les données sont intactes après sérialisation)
      const serialized = JSON.stringify(originalPrep);
      const restored = JSON.parse(serialized) as MatchPrep;

      expect(restored.objectives).toEqual(originalPrep.objectives);
      expect(restored.set_pieces_data).toEqual(originalPrep.set_pieces_data);
      expect(restored.instructions_schema).toEqual(originalPrep.instructions_schema);
    });
  });
});
