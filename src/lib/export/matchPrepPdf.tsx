import "server-only";
import { Document, Page, Text, View, StyleSheet, Svg, Circle, Rect, Line, Image } from "@react-pdf/renderer";
import React from "react";

export interface MatchPrepPdfLineupPlayer {
  id: string;
  number: number | null;
  name: string;
  captain: boolean;
}

export interface MatchPrepPdfLineup {
  formationName: string;
  starters: { label: string; player: MatchPrepPdfLineupPlayer; x: number; y: number }[];
  bench: MatchPrepPdfLineupPlayer[];
}

export interface MatchPrepPdfSetPiece {
  label: string;
  takers: string[];
  note: string | null;
  schema: any | null;
}

export interface MatchPrepPdfData {
  teamName: string;
  title: string;
  opponent: string | null;
  formationName?: string;
  dateLabel: string;
  timeLabel: string;
  meetingTime: string | null;
  location: string | null;
  prep: any | null;
  lineup: MatchPrepPdfLineup | null;
  lineup_base64?: string | null;
  agenda: { time: string | null; label: string }[];
  checklist: string[];
  exportedAt: string;
  temporaryShirtNumbers: { [playerId: string]: string };
}

// Styles de base
const baseStyles = {
  page: {
    padding: 15,
    backgroundColor: "#ffffff",
    fontFamily: "Helvetica",
  },
  header: {
    backgroundColor: "#2563eb",
    color: "#ffffff",
    padding: 12,
    marginBottom: 15,
    borderRadius: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold" as const,
    marginBottom: 4,
    textAlign: "center" as const,
  },
  headerSubtitle: {
    fontSize: 11,
    textAlign: "center" as const,
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    backgroundColor: "#1e40af",
    color: "#ffffff",
    padding: 7,
    fontSize: 11,
    fontWeight: "bold" as const,
    marginBottom: 8,
    borderRadius: 3,
  },
  sectionContent: {
    paddingLeft: 8,
  },
  row: {
    display: "flex" as const,
    flexDirection: "row" as const,
    marginBottom: 4,
    paddingBottom: 4,
    borderBottomColor: "#e5e7eb",
    borderBottomWidth: 0.5,
  },
  twoColRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: 10,
    marginBottom: 10,
  },
  col: {
    flex: 1,
  },
  col50: {
    width: "50%",
  },
  label: {
    width: "35%",
    fontSize: 9,
    fontWeight: "bold" as const,
    color: "#1f2937",
  },
  value: {
    width: "65%",
    fontSize: 9,
    color: "#374151",
  },
  listItem: {
    display: "flex" as const,
    flexDirection: "row" as const,
    marginBottom: 3,
    fontSize: 8.5,
  },
  bulletPoint: {
    width: 12,
    marginRight: 4,
    color: "#2563eb",
  },
  playerItem: {
    display: "flex" as const,
    flexDirection: "row" as const,
    marginBottom: 3,
    paddingLeft: 6,
    fontSize: 8.5,
  },
  playerNumber: {
    width: 22,
    color: "#2563eb",
    fontWeight: "bold" as const,
    marginRight: 3,
  },
  playerName: {
    flex: 1,
    color: "#374151",
  },
  captain: {
    color: "#dc2626",
    fontWeight: "bold" as const,
  },
  grid: {
    display: "flex" as const,
    flexDirection: "row" as const,
    marginBottom: 8,
    gap: 6,
  },
  gridItem: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    padding: 6,
    borderRadius: 3,
    borderLeftColor: "#2563eb",
    borderLeftWidth: 2.5,
  },
  gridLabel: {
    fontSize: 7.5,
    color: "#6b7280",
    fontWeight: "bold" as const,
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 12,
    color: "#2563eb",
    fontWeight: "bold" as const,
  },
  checkItem: {
    display: "flex" as const,
    flexDirection: "row" as const,
    marginBottom: 3,
    fontSize: 8.5,
    paddingLeft: 6,
  },
  checkbox: {
    width: 10,
    height: 10,
    borderColor: "#2563eb",
    borderWidth: 1,
    marginRight: 5,
  },
  setpieceBox: {
    backgroundColor: "#f3f4f6",
    padding: 6,
    marginBottom: 6,
    borderLeftColor: "#2563eb",
    borderLeftWidth: 2.5,
    borderRadius: 2,
  },
  setpieceTitle: {
    fontSize: 9,
    fontWeight: "bold" as const,
    color: "#2563eb",
    marginBottom: 2,
  },
  setpieceText: {
    fontSize: 8,
    color: "#374151",
    marginBottom: 1,
  },
  footer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopColor: "#e5e7eb",
    borderTopWidth: 1,
    fontSize: 7.5,
    color: "#9ca3af",
    textAlign: "center" as const,
  },
  tableHeader: {
    display: "flex" as const,
    flexDirection: "row" as const,
    backgroundColor: "#1e40af",
    color: "#ffffff",
    padding: 5,
    marginBottom: 4,
    borderRadius: 2,
  },
  tableRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    paddingBottom: 3,
    marginBottom: 3,
    borderBottomColor: "#e5e7eb",
    borderBottomWidth: 0.5,
    fontSize: 8,
  },
  tableCell: {
    flex: 1,
    paddingLeft: 4,
  },
};

const styles = StyleSheet.create(baseStyles as any);

export async function renderMatchPrepPdf(data: MatchPrepPdfData): Promise<Buffer> {
  const pdf = (
    <Document>
      {/* PAGE 1 - Match Info & Objectifs */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{data.teamName}</Text>
          <Text style={styles.headerSubtitle}>vs {data.opponent || "Adversaire"}</Text>
          <Text style={styles.headerSubtitle}>{data.title}</Text>
        </View>

        {/* Match Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>INFOS MATCH</Text>
          <View style={styles.sectionContent}>
            <View style={styles.row}>
              <Text style={styles.label}>Date:</Text>
              <Text style={styles.value}>{data.dateLabel}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Heure:</Text>
              <Text style={styles.value}>{data.timeLabel}</Text>
            </View>
            {data.meetingTime && (
              <View style={styles.row}>
                <Text style={styles.label}>RDV:</Text>
                <Text style={styles.value}>{data.meetingTime}</Text>
              </View>
            )}
            {data.location && (
              <View style={styles.row}>
                <Text style={styles.label}>Lieu:</Text>
                <Text style={styles.value}>{data.location}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Objectifs */}
        {data.prep?.objectives && data.prep.objectives.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>PLAN OBJECTIFS</Text>
            <View style={styles.sectionContent}>
              {(data.prep.objectives as string[]).map((obj, idx) => (
                <View key={idx} style={styles.listItem}>
                  <Text style={styles.bulletPoint}>•</Text>
                  <Text>{obj}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.footer}>
          <Text></Text>
        </View>
      </Page>

      {/* PAGE 2 - Composition avec Terrain Visuel */}
      {data.lineup && (
        <Page size="A4" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>COMPOSITION</Text>
            <Text style={styles.headerSubtitle}>{data.lineup.formationName}</Text>
          </View>

          {/* Titulaires */}
          {data.lineup.starters && data.lineup.starters.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>TITULAIRES ({data.lineup.starters.length})</Text>
              <View style={styles.sectionContent}>
                {data.lineup.starters.map((starter, idx) => {
                  const player = starter.player;
                  const num = data.temporaryShirtNumbers?.[player.id] !== undefined
                    ? data.temporaryShirtNumbers[player.id]
                    : (player.number !== null ? String(player.number) : "-");
                  const captain = player.captain ? " (C)" : "";
                  return (
                    <View key={idx} style={styles.playerItem}>
                      <Text style={styles.playerNumber}>[{String(num).padStart(2)}]</Text>
                      <Text style={player.captain ? [styles.playerName, styles.captain] : styles.playerName}>
                        {player.name}{captain}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Terrain SVG avec joueurs positionnés */}
          {data.lineup_base64 && (
            <View style={{ height: 580, marginBottom: 10 }}>
              <Image
                src={data.lineup_base64}
                style={{ width: "100%", height: "100%" }}
              />
            </View>
          )}

          {/* Remplaçants en bas */}
          {data.lineup.bench && data.lineup.bench.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>REMPLAÇANTS ({data.lineup.bench.length})</Text>
              <View style={styles.sectionContent}>
                 {data.lineup.bench.map((player, idx) => {
                   const num = data.temporaryShirtNumbers?.[player.id] !== undefined
                     ? data.temporaryShirtNumbers[player.id]
                     : (player.number !== null ? String(player.number) : "-");
                   const captain = player.captain ? " (C)" : "";
                   return (
                     <View key={idx} style={styles.playerItem}>
                       <Text style={styles.playerNumber}>[{String(num).padStart(2)}]</Text>
                       <Text style={player.captain ? [styles.playerName, styles.captain] : styles.playerName}>
                         {player.name}{captain}
                       </Text>
                     </View>
                   );
                 })}
              </View>
            </View>
          )}
        </Page>
      )}

      {/* PAGE 3 - Tactique & Historique */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>TACTIQUE & HISTORIQUE</Text>
        </View>

        {/* Instructions avec schéma */}
        {data.prep?.instructions && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>INSTRUCTIONS</Text>
              <View style={styles.sectionContent}>
                <Text style={{ fontSize: 8.5, color: "#374151", lineHeight: 1.3 }}>
                  {data.prep.instructions}
                </Text>
              </View>
            </View>
            {data.prep.instructions_schema_base64 && (
              <View style={{ height: 650 }}>
                <Image
                  src={data.prep.instructions_schema_base64}
                  style={{ width: "100%", height: "100%" }}
                />
              </View>
            )}
          </>
        )}
      </Page>

      {/* PAGE 4+ - Coups de Pied Arrêtés */}
      {data.prep?.set_pieces && data.prep.set_pieces.length > 0 && (
        <>
          {/* Paginer les coups de pied - 2 par page */}
          {Array.from({ length: Math.ceil(data.prep.set_pieces.length / 2) }).map((_, pageIdx) => {
            const startIdx = pageIdx * 2;
            const piecesOnPage = (data.prep.set_pieces as any[]).slice(startIdx, startIdx + 2);
            return (
              <Page key={pageIdx} size="A4" style={styles.page}>
                <View style={styles.header}>
                  <Text style={styles.headerTitle}>PLAN COUPS DE PIED ARRÊTÉS</Text>
                </View>

                {piecesOnPage.map((piece, idx) => (
                  <View key={idx} style={{ height: 360, marginBottom: 10, paddingBottom: 10, borderBottom: idx === piecesOnPage.length - 1 ? "none" : "1px solid #e5e7eb" }}>
                    <Text style={styles.setpieceTitle}>{piece.label}</Text>
                    {piece.takers && piece.takers.length > 0 && (
                      <Text style={styles.setpieceText}>Tireurs: {piece.takers.join(", ")}</Text>
                    )}
                    {piece.note && (
                      <Text style={styles.setpieceText}>Note: {piece.note}</Text>
                    )}
                    {piece.schema_base64 && (
                      <View style={{ height: 330, marginTop: 6 }}>
                        <Image
                          src={piece.schema_base64}
                          style={{ width: "100%", height: "100%" }}
                        />
                      </View>
                    )}
                  </View>
                ))}

                <View style={styles.footer}>
                  <Text></Text>
                </View>
              </Page>
            );
          })}
        </>
      )}

    </Document>
  );

  // Convert to buffer
  const { renderToBuffer } = await import("@react-pdf/renderer");
  const buffer = await renderToBuffer(pdf);
  return buffer as Buffer;
}
