"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { Profile } from "@/types";

interface Position {
  x: number; // 0-100 (percent)
  y: number; // 0-100 (percent)
  label: string;
  player_id?: string;
}

interface PitchFieldProps {
  positions: Position[];
  players: Map<string, Profile>;
  captainId?: string | null;
  horizontal?: boolean; // landscape vs portrait
  showLabels?: boolean;
  interactiveSlots?: boolean; // allow hover/click
  onSlotClick?: (slotIndex: number) => void;
  animationEnabled?: boolean;
}

export function PitchField({
  positions,
  players,
  captainId,
  horizontal = false,
  showLabels = true,
  interactiveSlots = false,
  onSlotClick,
  animationEnabled = true,
}: PitchFieldProps) {
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);

  const viewBox = horizontal ? "0 0 1050 680" : "0 0 680 1050";
  const width = horizontal ? 450 : 300;
  const height = horizontal ? 300 : 450;

  // Terrain dimensions (proportions réelles football)
  const fieldWidth = 1000;
  const fieldHeight = horizontal ? fieldWidth * (2 / 3) : fieldWidth * 1.5; // 2:3 ou 3:2

  return (
    <div className="relative bg-green-700 rounded-lg shadow-lg overflow-hidden" style={{ aspectRatio: horizontal ? "3/2" : "2/3" }}>
      {/* Grid pattern overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-10"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, transparent, transparent 39px, rgba(255,255,255,0.3) 39px, rgba(255,255,255,0.3) 40px), repeating-linear-gradient(0deg, transparent, transparent 39px, rgba(255,255,255,0.3) 39px, rgba(255,255,255,0.3) 40px)",
        }}
      />

      {/* SVG Terrain */}
      <svg viewBox={viewBox} className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
        {/* Field background */}
        <rect width={fieldWidth} height={fieldHeight} fill="#1a7a3a" />

        {/* Field markings */}
        <g stroke="white" strokeWidth="8" fill="none">
          {/* Halfway line */}
          <line x1={fieldWidth / 2} y1="0" x2={fieldWidth / 2} y2={fieldHeight} strokeDasharray="40,40" strokeOpacity="0.3" />

          {/* Center circle */}
          <circle cx={fieldWidth / 2} cy={fieldHeight / 2} r="80" strokeOpacity="0.4" />

          {/* Center spot */}
          <circle cx={fieldWidth / 2} cy={fieldHeight / 2} r="6" fill="white" fillOpacity="0.5" />

          {/* Left penalty area */}
          <rect x="0" y={fieldHeight / 2 - 150} width="200" height="300" strokeOpacity="0.5" />

          {/* Left goal area */}
          <rect x="0" y={fieldHeight / 2 - 80} width="80" height="160" strokeOpacity="0.5" />

          {/* Right penalty area */}
          <rect x={fieldWidth - 200} y={fieldHeight / 2 - 150} width="200" height="300" strokeOpacity="0.5" />

          {/* Right goal area */}
          <rect x={fieldWidth - 80} y={fieldHeight / 2 - 80} width="80" height="160" strokeOpacity="0.5" />

          {/* Corner arcs */}
          <path d={`M 0 0 Q 50 0 50 50`} strokeOpacity="0.3" />
          <path d={`M ${fieldWidth} 0 Q ${fieldWidth - 50} 0 ${fieldWidth - 50} 50`} strokeOpacity="0.3" />
          <path d={`M 0 ${fieldHeight} Q 50 ${fieldHeight} 50 ${fieldHeight - 50}`} strokeOpacity="0.3" />
          <path d={`M ${fieldWidth} ${fieldHeight} Q ${fieldWidth - 50} ${fieldHeight} ${fieldWidth - 50} ${fieldHeight - 50}`} strokeOpacity="0.3" />
        </g>

        {/* Player positions and labels */}
        {positions.map((slot, i) => {
          const playerId = slot.player_id;
          const player = playerId ? players.get(playerId) : null;
          const isHovered = hoveredSlot === i;
          const isEmpty = !player;

          // Convert percentage to SVG coordinates
          const svgX = (slot.x / 100) * fieldWidth;
          const svgY = (slot.y / 100) * fieldHeight;

          return (
            <g key={`slot-${i}`} onMouseEnter={() => setHoveredSlot(i)} onMouseLeave={() => setHoveredSlot(null)}>
              {/* Player circle */}
              <motion.circle
                cx={svgX}
                cy={svgY}
                r={isEmpty ? 30 : 36}
                fill={isEmpty ? "rgba(255,255,255,0.1)" : captainId === playerId ? "#FFD700" : "#2563EB"}
                stroke={isEmpty ? "rgba(255,255,255,0.3)" : "white"}
                strokeWidth={isEmpty ? 2 : 3}
                className={interactiveSlots && isEmpty ? "cursor-pointer hover:opacity-80" : ""}
                initial={animationEnabled ? { scale: 0, opacity: 0 } : false}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: i * 0.05, type: "spring", stiffness: 200 }}
                onClick={() => onSlotClick?.(i)}
                opacity={isHovered ? 1 : 0.9}
                style={{
                  transition: "all 0.2s ease-out",
                  filter: isHovered ? "drop-shadow(0 0 8px rgba(255,255,255,0.4))" : "",
                }}
              />

              {/* Player number/shirt */}
              {player && (
                <text
                  x={svgX}
                  y={svgY + 6}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="24"
                  fontWeight="bold"
                  fill={captainId === playerId ? "#000" : "white"}
                  className="select-none pointer-events-none"
                >
                  {player.shirt_number ?? "?"}
                </text>
              )}

              {/* Player name on hover / or always if showLabels */}
              {player && (showLabels || isHovered) && (
                <motion.g initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                  <rect
                    x={svgX - 50}
                    y={svgY + 50}
                    width="100"
                    height="24"
                    rx="4"
                    fill="rgba(0,0,0,0.7)"
                    stroke="white"
                    strokeWidth="1"
                    className="pointer-events-none"
                  />
                  <text
                    x={svgX}
                    y={svgY + 62}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="12"
                    fill="white"
                    className="select-none pointer-events-none font-medium"
                  >
                    {(player.first_name?.split(" ")[0] ?? "").substring(0, 10)}
                  </text>
                </motion.g>
              )}

              {/* Empty slot label */}
              {isEmpty && showLabels && (
                <text
                  x={svgX}
                  y={svgY + 50}
                  textAnchor="middle"
                  fontSize="11"
                  fill="rgba(255,255,255,0.4)"
                  className="select-none pointer-events-none"
                >
                  {slot.label}
                </text>
              )}

              {/* Captain armband indicator */}
              {player && captainId === playerId && (
                <circle cx={svgX - 25} cy={svgY - 10} r="12" fill="none" stroke="#FFD700" strokeWidth="2" className="pointer-events-none" />
              )}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="absolute bottom-2 left-2 right-2 flex justify-between text-xs text-white/70 pointer-events-none">
        <div className="flex gap-3">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            <span>Joueur</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-yellow-400" />
            <span>Capitaine</span>
          </div>
        </div>
      </div>
    </div>
  );
}
