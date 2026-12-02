/**
 * Set Pieces Templates with preset formations
 * Coach selects a template, players are auto-positioned
 */

import type { ExerciseSchematic, ExerciseSchematicElement } from "@/types";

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
      type: "arrow",
      x: 100,
      y: 95,
      x2: 300,
      y2: 450,
    } as any,
    // Defending player (blue)
    {
      id: "defender-rush",
      type: "player",
      x: 300,
      y: 450,
    } as any,
    // Attacking player (red)
    {
      id: "attacker-wait",
      type: "player",
      x: 320,
      y: 500,
    } as any,
    // Corner taker position
    {
      id: "corner-taker",
      type: "player",
      x: 50,
      y: 50,
    } as any,
    // Notes
    {
      id: "note-timing",
      type: "label",
      x: 150,
      y: 300,
    } as any,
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
      type: "arrow",
      x: 900,
      y: 95,
      x2: 700,
      y2: 450,
    } as any,
    {
      id: "defender-rush",
      type: "player",
      x: 700,
      y: 450,
    } as any,
    {
      id: "attacker-wait",
      type: "player",
      x: 680,
      y: 500,
    } as any,
    {
      id: "corner-taker",
      type: "player",
      x: 950,
      y: 50,
    } as any,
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
      type: "arrow",
      x: 200,
      y: 500,
      x2: 400,
      y2: 500,
    } as any,
    // Receiver running forward
    {
      id: "receiver",
      type: "player",
      x: 400,
      y: 500,
    } as any,
    // Forward run option
    {
      id: "forward-pass",
      type: "arrow",
      x: 400,
      y: 500,
      x2: 500,
      y2: 300,
    } as any,
    // Forward receiver
    {
      id: "forward",
      type: "player",
      x: 500,
      y: 300,
    } as any,
    // Kick taker
    {
      id: "kick-taker",
      type: "player",
      x: 200,
      y: 500,
    } as any,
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
      type: "arrow",
      x: 500,
      y: 600,
      x2: 500,
      y2: 150,
    } as any,
    // Defending wall (5 players)
    {
      id: "wall-center",
      type: "player",
      x: 500,
      y: 300,
    } as any,
    {
      id: "wall-left1",
      type: "player",
      x: 460,
      y: 310,
    } as any,
    {
      id: "wall-left2",
      type: "player",
      x: 420,
      y: 320,
    } as any,
    {
      id: "wall-right1",
      type: "player",
      x: 540,
      y: 310,
    } as any,
    {
      id: "wall-right2",
      type: "player",
      x: 580,
      y: 320,
    } as any,
    // Kick taker
    {
      id: "kick-taker",
      type: "player",
      x: 500,
      y: 600,
    } as any,
    // Goalkeeper
    {
      id: "goalkeeper",
      type: "player",
      x: 500,
      y: 50,
    } as any,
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
      type: "arrow",
      x: 100,
      y: 500,
      x2: 300,
      y2: 500,
    } as any,
    // First receiver
    {
      id: "receiver-1",
      type: "player",
      x: 300,
      y: 500,
    } as any,
    // Second pass forward
    {
      id: "throw-pass-2",
      type: "arrow",
      x: 300,
      y: 500,
      x2: 450,
      y2: 300,
    } as any,
    // Forward run
    {
      id: "receiver-2",
      type: "player",
      x: 450,
      y: 300,
    } as any,
    // Throw-in taker
    {
      id: "throw-in",
      type: "player",
      x: 100,
      y: 500,
    } as any,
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
