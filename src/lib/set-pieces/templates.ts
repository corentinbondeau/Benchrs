/**
 * Set Pieces Templates with preset formations
 * Coach selects a template, players are auto-positioned
 */

import type { ExerciseSchematic, ExerciseSchematicElement, TeamColor } from "@/types";

export interface SetPieceTemplate {
  id: string;
  name: string;
  description: string;
  type: "corner_left" | "corner_right" | "free_kick_left" | "free_kick_right" | "throw_in" | "goal_kick";
  difficulty: "facile" | "moyen" | "complexe";
  elements: ExerciseSchematicElement[]; // SVG schema template
  notes: string[];
}

// Template corner gauche - attaque de balle élevée
export const CORNER_LEFT: SetPieceTemplate = {
  id: "corner-left-high-ball",
  name: "Corner Gauche — Ballon élevé",
  description: "Flanqueur frappe un corner élevé vers la zone, défenseur puis attaquant",
  type: "corner_left",
  difficulty: "facile",
  elements: [
    // Ball trajectory (curved arrow from corner to goal area)
    {
      id: "ball-trajectory",
      kind: "arrow",
      x: 100,
      y: 95,
      x2: 300,
      y2: 450,
      variant: "curved",
      color: "yellow",
      strokeWidth: 3,
    },
    // Defending player (blue)
    {
      id: "defender-rush",
      kind: "player",
      x: 300,
      y: 450,
      team: "def",
      label: "N°4 — Défense",
    },
    // Attacking player (red)
    {
      id: "attacker-wait",
      kind: "player",
      x: 320,
      y: 500,
      team: "att",
      label: "N°9 — Attaque",
    },
    // Corner taker position
    {
      id: "corner-taker",
      kind: "player",
      x: 50,
      y: 50,
      team: "neutral",
      label: "Corner",
    },
    // Notes
    {
      id: "note-timing",
      kind: "label",
      x: 150,
      y: 300,
      text: "Timing clé: défenseur arrive EN PREMIER",
      color: "black",
      fontSize: 12,
    },
  ],
  notes: [
    "Le flanqueur frappe un ballon élevé/courbe",
    "Le défenseur (N°4) rush pour repousser",
    "L'attaquant (N°9) attend derrière pour la deuxième balle",
    "Alternative: attaquant en avant pour aérien direct",
  ],
};

// Template corner droite
export const CORNER_RIGHT: SetPieceTemplate = {
  id: "corner-right-high-ball",
  name: "Corner Droit — Ballon élevé",
  description: "Même concept, côté opposé",
  type: "corner_right",
  difficulty: "facile",
  elements: [
    {
      id: "ball-trajectory",
      kind: "arrow",
      x: 900,
      y: 95,
      x2: 700,
      y2: 450,
      variant: "curved",
      color: "yellow",
      strokeWidth: 3,
    },
    {
      id: "defender-rush",
      kind: "player",
      x: 700,
      y: 450,
      team: "def",
      label: "N°4 — Défense",
    },
    {
      id: "attacker-wait",
      kind: "player",
      x: 680,
      y: 500,
      team: "att",
      label: "N°9 — Attaque",
    },
    {
      id: "corner-taker",
      kind: "player",
      x: 950,
      y: 50,
      team: "neutral",
      label: "Corner",
    },
  ],
  notes: [
    "Le flanqueur frappe un ballon élevé/courbe",
    "Dynamique défenseur-attaquant identique",
  ],
};

// Template coup franc latéral
export const FREE_KICK_LATERAL: SetPieceTemplate = {
  id: "free-kick-lateral",
  name: "Coup Franc Latéral — Jeu rapide",
  description: "Passe rapide latérale avec 2-3 options de continuité",
  type: "free_kick_left",
  difficulty: "moyen",
  elements: [
    // Pass to lateral receiver
    {
      id: "pass-lateral",
      kind: "arrow",
      x: 200,
      y: 500,
      x2: 400,
      y2: 500,
      variant: "solid",
      color: "yellow",
      strokeWidth: 2,
    },
    // Receiver running forward
    {
      id: "receiver",
      kind: "player",
      x: 400,
      y: 500,
      team: "att",
      label: "N°7 — Latéral",
    },
    // Forward run option
    {
      id: "forward-pass",
      kind: "arrow",
      x: 400,
      y: 500,
      x2: 500,
      y2: 300,
      variant: "dashed",
      color: "orange",
      strokeWidth: 2,
    },
    // Forward receiver
    {
      id: "forward",
      kind: "player",
      x: 500,
      y: 300,
      team: "att",
      label: "N°10 — Avant",
    },
    // Kick taker
    {
      id: "kick-taker",
      kind: "player",
      x: 200,
      y: 500,
      team: "neutral",
      label: "FK",
    },
  ],
  notes: [
    "Rapide: N°7 récupère, passe ou tire",
    "Alternative 1: passe directe vers N°10",
    "Alternative 2: retour en arrière pour construction",
  ],
};

// Template coup franc central — tir direct
export const FREE_KICK_CENTRAL_DIRECT: SetPieceTemplate = {
  id: "free-kick-central-direct",
  name: "Coup Franc Central — Tir direct",
  description: "Tir direct avec mur défenseur",
  type: "free_kick_left",
  difficulty: "facile",
  elements: [
    // Ball trajectory to goal
    {
      id: "shot-trajectory",
      kind: "arrow",
      x: 500,
      y: 600,
      x2: 500,
      y2: 150,
      variant: "solid",
      color: "red",
      strokeWidth: 3,
    },
    // Defending wall (5 players)
    {
      id: "wall-center",
      kind: "player",
      x: 500,
      y: 300,
      team: "def",
      label: "Mur",
    },
    {
      id: "wall-left1",
      kind: "player",
      x: 460,
      y: 310,
      team: "def",
      label: "Mur",
    },
    {
      id: "wall-left2",
      kind: "player",
      x: 420,
      y: 320,
      team: "def",
      label: "Mur",
    },
    {
      id: "wall-right1",
      kind: "player",
      x: 540,
      y: 310,
      team: "def",
      label: "Mur",
    },
    {
      id: "wall-right2",
      kind: "player",
      x: 580,
      y: 320,
      team: "def",
      label: "Mur",
    },
    // Kick taker
    {
      id: "kick-taker",
      kind: "player",
      x: 500,
      y: 600,
      team: "att",
      label: "Tireur",
    },
    // Goalkeeper
    {
      id: "goalkeeper",
      kind: "player",
      x: 500,
      y: 50,
      team: "def",
      label: "GK",
    },
  ],
  notes: [
    "Mur positionné à 9.15m",
    "Tireur ajuste selon la courbe du ballon",
    "Gardien derrière le mur pour rebond",
    "Alternatives: passeur latéral, lob par-dessus mur",
  ],
};

// Template throw-in quick
export const THROW_IN_QUICK: SetPieceTemplate = {
  id: "throw-in-quick",
  name: "Remise en jeu — Jeu rapide",
  description: "Passes courtes et rapides après remise en jeu",
  type: "throw_in",
  difficulty: "facile",
  elements: [
    // Throw-in
    {
      id: "throw-pass-1",
      kind: "arrow",
      x: 100,
      y: 500,
      x2: 300,
      y2: 500,
      variant: "solid",
      color: "yellow",
      strokeWidth: 2,
    },
    // First receiver
    {
      id: "receiver-1",
      kind: "player",
      x: 300,
      y: 500,
      team: "att",
      label: "N°3",
    },
    // Second pass forward
    {
      id: "throw-pass-2",
      kind: "arrow",
      x: 300,
      y: 500,
      x2: 450,
      y2: 300,
      variant: "solid",
      color: "yellow",
      strokeWidth: 2,
    },
    // Forward run
    {
      id: "receiver-2",
      kind: "player",
      x: 450,
      y: 300,
      team: "att",
      label: "N°10",
    },
    // Throw-in taker
    {
      id: "throw-in",
      kind: "player",
      x: 100,
      y: 500,
      team: "att",
      label: "Remise",
    },
  ],
  notes: [
    "Triangle passe rapide latéral-avant",
    "Évite immédiatement la pression",
    "Alternative: remise longue pour contre-attaque",
  ],
};

export const SET_PIECE_TEMPLATES: Record<string, SetPieceTemplate[]> = {
  corner_left: [CORNER_LEFT],
  corner_right: [CORNER_RIGHT],
  free_kick_left: [FREE_KICK_LATERAL, FREE_KICK_CENTRAL_DIRECT],
  free_kick_right: [FREE_KICK_LATERAL, FREE_KICK_CENTRAL_DIRECT],
  throw_in: [THROW_IN_QUICK],
  goal_kick: [],
};

/**
 * Get templates for a specific set piece type
 */
export function getTemplatesFor(type: string): SetPieceTemplate[] {
  return SET_PIECE_TEMPLATES[type] ?? [];
}

/**
 * Get template by ID
 */
export function getTemplate(id: string): SetPieceTemplate | null {
  for (const templates of Object.values(SET_PIECE_TEMPLATES)) {
    const template = templates.find((t) => t.id === id);
    if (template) return template;
  }
  return null;
}
