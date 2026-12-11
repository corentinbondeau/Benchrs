import "server-only";
import React from "react";
import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import { ExerciseSchematicSvg } from "@/lib/training/pdf";
import type { ExerciseSchematic } from "@/types";

const NAVY = "#102A43";
const GOLD = "#F6C453";
const ROYAL = "#2B6CB0";
const GREEN = "#2F855A";
const RED = "#C53030";
const AMBER = "#B7791F";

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
  schema: ExerciseSchematic | null;
}

export interface MatchPrepPdfData {
  teamName: string;
  title: string;
  opponent: string | null;
  dateLabel: string;
  timeLabel: string;
  meetingTime: string | null;
  location: string | null;
  prep: {
    objectives: string[];
    instructions: string | null;
    instructions_schema: ExerciseSchematic | null;
    opponent_strengths: string | null;
    opponent_weaknesses: string | null;
    set_pieces: MatchPrepPdfSetPiece[];
  } | null;
  lineup: MatchPrepPdfLineup | null;
  agenda: { time: string | null; label: string }[];
  checklist: string[];
  exportedAt: string;
  temporaryShirtNumbers?: { [playerId: string]: string };
}

const styles = StyleSheet.create({
  page: {
    padding: 26,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1A202C",
  },
  header: {
    backgroundColor: NAVY,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  headerSubtitle: {
    color: GOLD,
    fontSize: 10,
    marginTop: 4,
  },
  headerMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
  },
  headerBadge: {
    backgroundColor: GOLD,
    color: NAVY,
    fontSize: 9,
    fontWeight: "bold",
    borderRadius: 4,
    paddingVertical: 2,
    paddingHorizontal: 8,
    marginRight: 6,
    marginTop: 4,
  },
  headerBadgeLight: {
    backgroundColor: "rgba(255,255,255,0.18)",
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "bold",
    borderRadius: 4,
    paddingVertical: 2,
    paddingHorizontal: 8,
    marginRight: 6,
    marginTop: 4,
  },
  sectionTitle: {
    backgroundColor: ROYAL,
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginTop: 12,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  rowAlt: {
    backgroundColor: "#F7FAFC",
  },
  cellLabel: {
    width: 120,
    color: "#486581",
    fontWeight: "bold",
  },
  cellValue: {
    flex: 1,
  },
  bullet: {
    flexDirection: "row",
    paddingVertical: 2,
    paddingHorizontal: 10,
  },
  bulletDot: {
    width: 14,
    color: GOLD,
    fontWeight: "bold",
  },
  bulletText: {
    flex: 1,
  },
  paragraph: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    lineHeight: 1.4,
  },
  twoCols: {
    flexDirection: "row",
    gap: 12,
  },
  col: {
    flex: 1,
  },
  colTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: NAVY,
    marginBottom: 3,
    marginTop: 4,
  },
  playerRow: {
    flexDirection: "row",
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF2F7",
  },
  playerPos: {
    width: 120,
    color: "#486581",
  },
  playerNumber: {
    width: 28,
    fontWeight: "bold",
    color: NAVY,
  },
  playerName: {
    flex: 1,
  },
   captain: {
     color: GOLD,
     fontWeight: "bold",
   },
   fieldContainer: {
     position: "relative",
     width: "100%",
     aspectRatio: "2 / 3",
     marginBottom: 12,
     minHeight: 300,
   },
   fieldBackground: {
     position: "absolute",
     top: 0,
     left: 0,
     width: "100%",
     height: "100%",
     backgroundColor: GREEN,
     borderWidth: 1,
     borderColor: "white",
   },
   fieldMidline: {
     position: "absolute",
     top: 0,
     left: "50%",
     width: 1,
     height: "100%",
     backgroundColor: "white",
     opacity: 0.4,
   },
   fieldCircle: {
     position: "absolute",
     top: "50%",
     left: "50%",
     width: 80,
     height: 80,
     borderRadius: 40,
     borderWidth: 1,
     borderColor: "white",
     opacity: 0.4,
     transform: "translate(-50%, -50%)",
   },
   compositionGrid: {
     flexDirection: "row",
     flexWrap: "wrap",
     gap: 6,
     marginBottom: 8,
   },
   playerCard: {
     width: "48%",
     backgroundColor: "#F0F4F8",
     borderLeftWidth: 3,
     borderLeftColor: "#2563EB",
     padding: 8,
     marginBottom: 6,
     borderRadius: 4,
   },
   playerCardNumber: {
     fontWeight: "bold",
     fontSize: 11,
     color: NAVY,
   },
   playerCardName: {
     fontSize: 9,
     fontWeight: "bold",
     color: NAVY,
     marginTop: 2,
   },
   playerCardPosition: {
     fontSize: 8,
     color: "#666666",
     marginTop: 1,
   },
   playerCardCaptain: {
     fontSize: 8,
     color: GOLD,
     fontWeight: "bold",
     marginTop: 2,
   },
  statusTag: {
    fontSize: 9,
    fontWeight: "bold",
    borderRadius: 3,
    paddingVertical: 1,
    paddingHorizontal: 6,
    marginRight: 4,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  footer: {
    marginTop: 16,
    fontSize: 8,
    color: "#A0AEC0",
    textAlign: "center",
  },
  muted: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    color: "#A0AEC0",
    fontStyle: "italic",
  },
  schematicBox: {
    marginTop: 6,
    marginBottom: 6,
    alignItems: "center",
  },
  setPieceCard: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 6,
    padding: 8,
    marginBottom: 8,
  },
  setPieceTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: ROYAL,
    marginBottom: 2,
  },
});

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

function Bullets({ items }: { items: string[] }) {
  return (
    <View>
      {items.map((item, i) => (
        <View key={i} style={styles.bullet}>
          <Text style={styles.bulletDot}>•</Text>
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

function hasText(v: string | null | undefined): v is string {
  return !!v && v.trim().length > 0;
}

function AttendeeGroup({
  label,
  names,
  color,
}: {
  label: string;
  names: string[];
  color: string;
}) {
  return (
    <View style={{ marginBottom: 4 }}>
      <Text style={{ fontSize: 9, fontWeight: "bold", color, paddingHorizontal: 10 }}>
        {label} ({names.length})
      </Text>
      {names.length > 0 ? <Bullets items={names} /> : <Text style={styles.muted}>—</Text>}
    </View>
  );
}

function MatchPrepPdf({ data }: { data: MatchPrepPdfData }) {
  return (
    <Document>
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {data.teamName} {data.opponent ? `vs ${data.opponent}` : ""}
          </Text>
          <Text style={styles.headerSubtitle}>{data.title}</Text>
          <View style={styles.headerMeta}>
            <Text style={styles.headerBadge}>{data.dateLabel}</Text>
            <Text style={styles.headerBadgeLight}>Coup d&apos;envoi {data.timeLabel}</Text>
            {data.meetingTime ? (
              <Text style={styles.headerBadgeLight}>RDV {data.meetingTime}</Text>
            ) : null}
            {data.location ? (
              <Text style={styles.headerBadgeLight}>{data.location}</Text>
            ) : null}
          </View>
        </View>

        {data.prep && data.prep.objectives.length > 0 && (
          <>
            <SectionTitle>Objectifs du match</SectionTitle>
            <Bullets items={data.prep.objectives} />
          </>
        )}

        {data.lineup && (
          <>
            <SectionTitle>Composition — {data.lineup.formationName}</SectionTitle>
            
            {/* Terrain avec joueurs positionnés */}
            {data.lineup.starters.length > 0 && (
              <View style={styles.fieldContainer}>
                {/* Terrain */}
                <View style={styles.fieldBackground}>
                  {/* Ligne médiane */}
                  <View style={styles.fieldMidline} />
                  {/* Cercle central */}
                  <View style={styles.fieldCircle} />
                </View>
                
                {/* Joueurs positionnés en absolu */}
                {data.lineup.starters.map((starter, idx) => {
                  const displayNumber = data.temporaryShirtNumbers?.[starter.player.id] || starter.player.number || "?";
                  // Convertir x,y (0-100) en pourcentages pour le positionnement
                  const left = `${starter.x}%`;
                  const top = `${starter.y}%`;
                  return (
                    <View
                      key={idx}
                      style={{
                        position: "absolute",
                        left,
                        top,
                        transform: "translate(-50%, -50%)",
                      }}
                    >
                      {/* Cercle du joueur */}
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: "#2563EB",
                          borderWidth: starter.player.captain ? 2 : 1,
                          borderColor: starter.player.captain ? "#F4C430" : "white",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 8,
                            fontWeight: "bold",
                            color: "white",
                            textAlign: "center",
                          }}
                        >
                          {displayNumber}
                        </Text>
                      </View>
                      {/* Nom sous le cercle */}
                      <Text
                        style={{
                          fontSize: 6,
                          color: NAVY,
                          marginTop: 2,
                          textAlign: "center",
                          maxWidth: 50,
                        }}
                      >
                        {starter.player.name.split(" ")[0]}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
            
            {/* Remplaçants */}
            {data.lineup.bench.length > 0 && (
              <>
                <Text style={styles.colTitle}>Remplaçants</Text>
                {data.lineup.bench.map((p, i) => {
                  const displayNumber = data.temporaryShirtNumbers?.[p.id] || p.number || "-";
                  return (
                    <View key={i} style={styles.playerRow}>
                      <Text style={styles.playerNumber}>{displayNumber}</Text>
                      <Text style={styles.playerName}>{p.name}</Text>
                    </View>
                  );
                })}
              </>
            )}
          </>
        )}

        {data.prep && (hasText(data.prep.instructions) || data.prep.instructions_schema) && (
          <>
            <SectionTitle>Consignes tactiques</SectionTitle>
            {hasText(data.prep.instructions) && (
              <Text style={styles.paragraph}>{data.prep.instructions}</Text>
            )}
            {data.prep.instructions_schema &&
              data.prep.instructions_schema.elements.length > 0 && (
                <View style={styles.schematicBox}>
                  <ExerciseSchematicSvg schema={data.prep.instructions_schema} />
                </View>
              )}
          </>
        )}

        {data.prep &&
          (hasText(data.prep.opponent_strengths) || hasText(data.prep.opponent_weaknesses)) && (
            <>
              <SectionTitle>Analyse de l&apos;adversaire</SectionTitle>
              <View style={styles.twoCols}>
                <View style={styles.col}>
                  {hasText(data.prep.opponent_strengths) && (
                    <>
                      <Text style={styles.colTitle}>Points forts</Text>
                      <Text style={styles.paragraph}>{data.prep.opponent_strengths}</Text>
                    </>
                  )}
                </View>
                <View style={styles.col}>
                  {hasText(data.prep.opponent_weaknesses) && (
                    <>
                      <Text style={styles.colTitle}>Points faibles</Text>
                      <Text style={styles.paragraph}>{data.prep.opponent_weaknesses}</Text>
                    </>
                  )}
                </View>
              </View>
            </>
          )}

        {data.prep && data.prep.set_pieces.length > 0 && (
          <>
            <SectionTitle>Coups de pied arrêtés</SectionTitle>
            {data.prep.set_pieces.map((sp, i) => (
              <View key={i} style={styles.setPieceCard} wrap={false}>
                <Text style={styles.setPieceTitle}>{sp.label}</Text>
                <Text style={{ fontSize: 9, color: "#486581", paddingVertical: 1 }}>
                  Tireurs : {sp.takers.length > 0 ? sp.takers.join(", ") : "Non défini"}
                </Text>
                {hasText(sp.note) && <Text style={styles.paragraph}>{sp.note}</Text>}
                {sp.schema && sp.schema.elements.length > 0 && (
                  <View style={styles.schematicBox}>
                    <ExerciseSchematicSvg schema={sp.schema} />
                  </View>
                )}
              </View>
            ))}
          </>
        )}

        {data.agenda.length > 0 && (
          <>
            <SectionTitle>Ordre du jour</SectionTitle>
            {data.agenda.map((a, i) => (
              <View key={i} style={[styles.row, i % 2 === 1 ? styles.rowAlt : {}]}>
                <Text style={styles.cellLabel}>{a.time ? a.time.slice(0, 5) : "—"}</Text>
                <Text style={styles.cellValue}>{a.label}</Text>
              </View>
            ))}
          </>
        )}

        {data.checklist.length > 0 && (
          <>
            <SectionTitle>Checklist avant-match</SectionTitle>
            <Bullets items={data.checklist} />
          </>
        )}

      </Page>
    </Document>
  );
}

export async function renderMatchPrepPdf(data: MatchPrepPdfData): Promise<Buffer> {
  const { renderToBuffer } = await import("@react-pdf/renderer");
  const node = React.createElement(
    MatchPrepPdf,
    { data }
  ) as React.ReactElement<React.ComponentProps<typeof Document>>;
  return renderToBuffer(node);
}
