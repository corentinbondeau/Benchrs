"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface LineupNumberEditorProps {
  positions: Array<{ x: number; y: number; player_id: string | null; label: string }>;
  players: Array<{ id: string; first_name: string; last_name?: string; shirt_number: number | null }>;
  temporaryShirtNumbers: { [playerId: string]: string };
  onUpdateNumber: (playerId: string, number: string) => void;
  readOnly?: boolean;
  svgWidth: number;
  svgHeight: number;
}

export function LineupNumberEditor({
  positions,
  players,
  temporaryShirtNumbers,
  onUpdateNumber,
  readOnly = true,
  svgWidth = 300,
  svgHeight = 450,
}: LineupNumberEditorProps) {
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editingNumber, setEditingNumber] = useState("");

  const handleNumberClick = (playerId: string | null, playerName: string, currentNumber: string) => {
    if (readOnly || !playerId) return;
    setEditingPlayerId(playerId);
    setEditingNumber(currentNumber);
  };

  const handleSave = () => {
    if (editingPlayerId) {
      onUpdateNumber(editingPlayerId, editingNumber);
      setEditingPlayerId(null);
    }
  };

  const handleCancel = () => {
    setEditingPlayerId(null);
    setEditingNumber("");
  };

  return (
    <>
      {/* Overlay div avec numéros cliquables */}
      <div className="absolute inset-0 w-full h-full">
        {positions.map((pos) => {
          if (!pos.player_id) return null;
          const playerId = pos.player_id; // Garantir que c'est non-null
          const player = players.find((p) => p.id === playerId);
          if (!player) return null;

          // Calculer les coordonnées du div basées sur le SVG viewBox
          const percentX = pos.x;
          const percentY = pos.y;
          const left = `${percentX}%`;
          const top = `${percentY}%`;

          const displayNumber = temporaryShirtNumbers[playerId] || player.shirt_number?.toString() || "?";

          return (
            <button
              key={playerId}
              onClick={() =>
                handleNumberClick(
                  playerId,
                  `${player.first_name} ${player.last_name || ""}`,
                  temporaryShirtNumbers[playerId] || player.shirt_number?.toString() || ""
                )
              }
              disabled={readOnly}
              className={`absolute w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white transform -translate-x-1/2 -translate-y-1/2 ${
                readOnly ? "cursor-default" : "cursor-pointer hover:bg-blue-600 hover:scale-110 transition-transform"
              } ${editingPlayerId === playerId ? "ring-2 ring-yellow-400" : ""}`}
              style={{
                left,
                top,
                backgroundColor: editingPlayerId === playerId ? "#fbbf24" : "#3b82f6",
              }}
              title={`${player.first_name} ${player.last_name || ""}`}
            >
              {displayNumber}
            </button>
          );
        })}
      </div>

      {/* Dialog pour éditer le numéro */}
      {editingPlayerId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={handleCancel}>
          <div
            className="bg-white rounded-lg p-6 shadow-lg max-w-xs w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-semibold mb-4">
              {players.find((p) => p.id === editingPlayerId)?.first_name}{" "}
              {players.find((p) => p.id === editingPlayerId)?.last_name || ""}
            </h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="shirt-number-input" className="text-sm text-muted-foreground">
                  Numéro de maillot
                </Label>
                <Input
                  id="shirt-number-input"
                  type="number"
                  value={editingNumber}
                  onChange={(e) => setEditingNumber(e.target.value)}
                  placeholder="Ex: 7"
                  min="1"
                  max="99"
                  autoFocus
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" size="sm" onClick={handleCancel}>
                  Annuler
                </Button>
                <Button type="button" size="sm" onClick={handleSave} className="bg-[var(--color-royal)]">
                  Valider
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
