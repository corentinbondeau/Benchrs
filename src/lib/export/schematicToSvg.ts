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
  
  // Field markings (simplified - just center line for now)
  if (view.startsWith("h_")) {
    // Horizontal views - center line is horizontal
    svg += `<line x1="0" y1="${height / 2}" x2="${width}" y2="${height / 2}" stroke="#fff" stroke-width="1"/>`;
  } else {
    // Vertical views - center line is vertical
    svg += `<line x1="${width / 2}" y1="0" x2="${width / 2}" y2="${height}" stroke="#fff" stroke-width="1"/>`;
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
