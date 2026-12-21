import type { ExerciseSchematic, SchematicView } from "@/types";

export const TEAM_COLORS: Record<string, string> = {
  att: "#DC2626",
  def: "#2563EB",
  neutral: "#FFFFFF",
  yellow: "#F4D03F",
  green: "#27AE60",
  orange: "#E67E22",
  purple: "#8E44AD",
  black: "#2C3E50",
};

// Vue dimensions - correspond à SCHEMATIC_VIEWS
const VIEW_DIMENSIONS: Record<SchematicView, { w: number; h: number }> = {
  full: { w: 300, h: 450 },
  half: { w: 300, h: 450 },
  third: { w: 300, h: 450 },
  h_full: { w: 450, h: 300 },
  h_half: { w: 450, h: 300 },
};

/**
 * Génère un SVG string du schéma avec le bon terrain
 */
export function generateSvg(schema: ExerciseSchematic): string {
  const view = schema.view || "full";
  const dims = VIEW_DIMENSIONS[view] || VIEW_DIMENSIONS["full"];
  const width = dims.w;
  const height = dims.h;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
  
  // Field background (grass)
  svg += `<rect x="0" y="0" width="${width}" height="${height}" fill="#1B7A3D"/>`;
  
  // Field markings - exactly as in the UI component
  const markingStroke = "rgba(255,255,255,0.55)";
  
  if (view === "half") {
    svg += `<g stroke="${markingStroke}" fill="none" stroke-width="2">`;
    svg += `<rect x="8" y="8" width="284" height="434" rx="2" />`;
    svg += `<line x1="8" y1="225" x2="292" y2="225" stroke-width="1.5" />`;
    svg += `<path d="M 100 225 A 50 50 0 0 1 200 225" stroke-width="1.5" />`;
    svg += `<circle cx="150" cy="225" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<rect x="75" y="362" width="150" height="80" stroke-width="1.5" />`;
    svg += `<rect x="105" y="407" width="90" height="35" stroke-width="1.5" />`;
    svg += `<circle cx="150" cy="395" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<path d="M 115 362 Q 150 378 185 362" stroke-width="1.5" />`;
    svg += `<rect x="120" y="442" width="60" height="8" stroke-width="2" />`;
    svg += `</g>`;
  } else if (view === "third") {
    svg += `<g stroke="${markingStroke}" fill="none" stroke-width="2">`;
    svg += `<rect x="8" y="8" width="284" height="434" rx="2" />`;
    svg += `<line x1="8" y1="300" x2="292" y2="300" stroke-width="1.5" />`;
    svg += `<rect x="75" y="342" width="150" height="80" stroke-width="1.5" />`;
    svg += `<rect x="105" y="387" width="90" height="35" stroke-width="1.5" />`;
    svg += `<circle cx="150" cy="375" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<path d="M 115 342 Q 150 358 185 342" stroke-width="1.5" />`;
    svg += `<rect x="120" y="422" width="60" height="8" stroke-width="2" />`;
    svg += `</g>`;
  } else if (view === "h_full") {
    svg += `<g stroke="${markingStroke}" fill="none" stroke-width="2">`;
    svg += `<rect x="8" y="8" width="434" height="284" rx="2" />`;
    svg += `<line x1="225" y1="8" x2="225" y2="292" stroke-width="1.5" />`;
    svg += `<circle cx="225" cy="150" r="50" stroke-width="1.5" />`;
    svg += `<circle cx="225" cy="150" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<rect x="8" y="75" width="80" height="150" stroke-width="1.5" />`;
    svg += `<rect x="8" y="105" width="35" height="90" stroke-width="1.5" />`;
    svg += `<circle cx="60" cy="150" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<path d="M 88 115 Q 104 150 88 185" stroke-width="1.5" />`;
    svg += `<rect x="0" y="120" width="8" height="60" stroke-width="2" />`;
    svg += `<rect x="362" y="75" width="80" height="150" stroke-width="1.5" />`;
    svg += `<rect x="407" y="105" width="35" height="90" stroke-width="1.5" />`;
    svg += `<circle cx="390" cy="150" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<path d="M 362 115 Q 346 150 362 185" stroke-width="1.5" />`;
    svg += `<rect x="442" y="120" width="8" height="60" stroke-width="2" />`;
    svg += `</g>`;
  } else if (view === "h_half") {
    svg += `<g stroke="${markingStroke}" fill="none" stroke-width="2">`;
    svg += `<rect x="8" y="8" width="434" height="284" rx="2" />`;
    svg += `<line x1="225" y1="8" x2="225" y2="292" stroke-width="1.5" />`;
    svg += `<path d="M 225 100 A 50 50 0 0 1 225 200" stroke-width="1.5" />`;
    svg += `<circle cx="225" cy="150" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<rect x="362" y="75" width="80" height="150" stroke-width="1.5" />`;
    svg += `<rect x="407" y="105" width="35" height="90" stroke-width="1.5" />`;
    svg += `<circle cx="390" cy="150" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<path d="M 362 115 Q 346 150 362 185" stroke-width="1.5" />`;
    svg += `<rect x="442" y="120" width="8" height="60" stroke-width="2" />`;
    svg += `</g>`;
  } else {
    // Default: full view
    svg += `<g stroke="${markingStroke}" fill="none" stroke-width="2">`;
    svg += `<rect x="8" y="8" width="284" height="434" rx="2" />`;
    svg += `<line x1="8" y1="225" x2="292" y2="225" stroke-width="1.5" />`;
    svg += `<circle cx="150" cy="225" r="50" stroke-width="1.5" />`;
    svg += `<circle cx="150" cy="225" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<rect x="75" y="8" width="150" height="80" stroke-width="1.5" />`;
    svg += `<rect x="105" y="8" width="90" height="35" stroke-width="1.5" />`;
    svg += `<circle cx="150" cy="55" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<path d="M 115 88 Q 150 72 185 88" stroke-width="1.5" />`;
    svg += `<rect x="120" y="0" width="60" height="8" stroke-width="2" />`;
    svg += `<rect x="75" y="362" width="150" height="80" stroke-width="1.5" />`;
    svg += `<rect x="105" y="407" width="90" height="35" stroke-width="1.5" />`;
    svg += `<circle cx="150" cy="395" r="3" fill="rgba(255,255,255,0.7)" />`;
    svg += `<path d="M 115 362 Q 150 378 185 362" stroke-width="1.5" />`;
    svg += `<rect x="120" y="442" width="60" height="8" stroke-width="2" />`;
    svg += `</g>`;
  }

  // Render elements - coordinates are already in SVG space (0-width, 0-height)
  for (const el of schema.elements || []) {
    const x = el.x;
    const y = el.y;

    if (el.type === "player") {
      const color = TEAM_COLORS[el.team || "neutral"] || "#FFF";
      const textColor = ["neutral", "yellow", "orange"].includes(el.team || "") ? "#000" : "#FFF";
      svg += `<circle cx="${x}" cy="${y}" r="10" fill="${color}" stroke="#FFFFFF" stroke-width="1.5"/>`;
      if (el.number) {
        svg += `<text x="${x}" y="${y + 3.5}" text-anchor="middle" dominant-baseline="middle" font-size="9" font-weight="bold" fill="${textColor}">${el.number}</text>`;
      }
    } else if (el.type === "cone") {
      const color = el.color || "#F97316";
      svg += `<polygon points="${x},${y - 8} ${x + 6},${y + 5} ${x - 6},${y + 5}" fill="${color}" stroke="#333" stroke-width="1"/>`;
    } else if (el.type === "ball") {
      svg += `<circle cx="${x}" cy="${y}" r="5" fill="#FFF" stroke="#333" stroke-width="1.5"/>`;
    } else if (el.type === "arrow" && el.x2 !== undefined && el.y2 !== undefined) {
      const x2 = el.x2;
      const y2 = el.y2;
      const style = el.arrowVariant === "dashed" ? ` stroke-dasharray="4,4"` : "";
      svg += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="#FFD700" stroke-width="2.5"${style}/>`;
      
      // Arrow head
      const angle = Math.atan2(y2 - y, x2 - x);
      const arrowSize = 8;
      const ax1 = x2 - arrowSize * Math.cos(angle - 0.4);
      const ay1 = y2 - arrowSize * Math.sin(angle - 0.4);
      const ax2 = x2 - arrowSize * Math.cos(angle + 0.4);
      const ay2 = y2 - arrowSize * Math.sin(angle + 0.4);
      svg += `<polygon points="${x2},${y2} ${ax1},${ay1} ${ax2},${ay2}" fill="#FFD700"/>`;
    } else if (el.type === "zone" && el.x2 !== undefined && el.y2 !== undefined) {
      const x2 = el.x2;
      const y2 = el.y2;
      const w = Math.abs(x2 - x);
      const h = Math.abs(y2 - y);
      svg += `<rect x="${Math.min(x, x2)}" y="${Math.min(y, y2)}" width="${w}" height="${h}" fill="none" stroke="#059669" stroke-width="2" stroke-dasharray="4,4"/>`;
    } else if (el.type === "label" && el.text) {
      svg += `<text x="${x}" y="${y}" text-anchor="middle" font-size="10" fill="#FFF" font-weight="bold">${el.text}</text>`;
    }
  }

  svg += `</svg>`;
  return svg;
}

/**
 * Génère un SVG du terrain avec les joueurs positionnés
 */
export function generateLineupSvg(starters: Array<{ player: { number: number | null; captain: boolean; id: string; name: string }; x: number; y: number }>, temporaryShirtNumbers: { [playerId: string]: string }): string {
  const width = 300;
  const height = 450;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
  
  // Field background (grass)
  svg += `<rect x="0" y="0" width="${width}" height="${height}" fill="#1B7A3D"/>`;
  
  // Field markings - full view
  const markingStroke = "rgba(255,255,255,0.55)";
  svg += `<g stroke="${markingStroke}" fill="none" stroke-width="2">`;
  svg += `<rect x="8" y="8" width="284" height="434" rx="2" />`;
  svg += `<line x1="8" y1="225" x2="292" y2="225" stroke-width="1.5" />`;
  svg += `<circle cx="150" cy="225" r="50" stroke-width="1.5" />`;
  svg += `<circle cx="150" cy="225" r="3" fill="rgba(255,255,255,0.7)" />`;
  svg += `<rect x="75" y="8" width="150" height="80" stroke-width="1.5" />`;
  svg += `<rect x="105" y="8" width="90" height="35" stroke-width="1.5" />`;
  svg += `<circle cx="150" cy="55" r="3" fill="rgba(255,255,255,0.7)" />`;
  svg += `<rect x="75" y="362" width="150" height="80" stroke-width="1.5" />`;
  svg += `<rect x="105" y="407" width="90" height="35" stroke-width="1.5" />`;
  svg += `<circle cx="150" cy="395" r="3" fill="rgba(255,255,255,0.7)" />`;
  svg += `</g>`;
  
  // Players positioned on field
  for (const starter of starters) {
    const shirtNum = temporaryShirtNumbers?.[starter.player.id] 
      ? String(temporaryShirtNumbers[starter.player.id])
      : (starter.player.number !== null ? String(starter.player.number) : "?");
    // Convert percentage coordinates to SVG coordinates
    const x = (starter.x / 100) * width;
    const y = (starter.y / 100) * height;
    
    // Player circle
    svg += `<circle cx="${x}" cy="${y}" r="10" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.5"/>`;
    
    // Shirt number text
    svg += `<text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="9" fill="#FFFFFF" font-weight="bold">${shirtNum}</text>`;
    
    // Player name below
    const playerName = starter.player.name.substring(0, 12); // Limit name length
    svg += `<text x="${x}" y="${y + 22}" text-anchor="middle" font-size="7" fill="#FFFFFF" font-weight="normal">${playerName}</text>`;
    
    // Captain badge
    if (starter.player.captain) {
      svg += `<circle cx="${x + 10}" cy="${y - 10}" r="6" fill="#fbbf24" stroke="#FFFFFF" stroke-width="1" />`;
    }
  }
  
  svg += `</svg>`;
  return svg;
}

/**
 * Convertit un lineup en base64 PNG data URL
 * Côté serveur uniquement
 */
export function lineupToBase64(starters: Array<{ player: { number: number | null; captain: boolean; id: string; name: string }; x: number; y: number }>, temporaryShirtNumbers: { [playerId: string]: string }): string | null {
  if (!starters || starters.length === 0) {
    return null;
  }

  // Génère SVG
  const svg = generateLineupSvg(starters, temporaryShirtNumbers);
  
  // Encode en base64 (require Buffer - côté serveur)
  if (typeof window === "undefined") {
    try {
      const base64 = Buffer.from(svg).toString("base64");
      return `data:image/svg+xml;base64,${base64}`;
    } catch {
      return null;
    }
  }
  
  return null;
}

/**
 * Convertit un schéma en base64 PNG data URL
 * Côté serveur uniquement
 */
export function schematicToBase64(schema: ExerciseSchematic | null | undefined): string | null {
  if (!schema || !Array.isArray(schema.elements) || schema.elements.length === 0) {
    return null;
  }

  // Génère SVG
  const svg = generateSvg(schema);
  
  // Encode en base64 (require Buffer - côté serveur)
  if (typeof window === "undefined") {
    try {
      const base64 = Buffer.from(svg).toString("base64");
      return `data:image/svg+xml;base64,${base64}`;
    } catch {
      return null;
    }
  }
  
  return null;
}
