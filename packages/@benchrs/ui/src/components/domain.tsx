/**
 * @benchrs/ui - Domain Components (Events, Players, Stats)
 */

import React from 'react';
import { View, Pressable, ViewStyle, StyleProp } from 'react-native';
import type { Event, TeamMember, PlayerStats, MatchStats } from '@benchrs/shared';
import { formatDateTime, formatDuration } from '@benchrs/shared';
import { Card, Text, Button } from './ui';

export interface EventCardProps {
  event: Event;
  onPress?: () => void;
  showTeam?: boolean;
  large?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  onPress,
  showTeam = false,
  large = false,
  style,
}) => (
  <Card onPress={onPress} style={[{ padding: large ? 20 : 16 }, style]}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <Text variant="h3" style={{ marginBottom: 4 }}>
          {event.type === 'match' ? '⚽' : '🏋️'} {event.title}
        </Text>
        {showTeam && <Text variant="caption" color="#666666">{event.opponent}</Text>}
        <Text variant="body" color="#666666" style={{ marginTop: 8 }}>
          📅 {formatDateTime(event.event_date)}
        </Text>
        {event.location && (
          <Text variant="body" color="#666666" style={{ marginTop: 4 }}>
            📍 {event.location}
          </Text>
        )}
      </View>
      <View
        style={{
          backgroundColor:
            event.status === 'completed' ? '#34C759' :
            event.status === 'upcoming' ? '#007AFF' :
            event.status === 'cancelled' ? '#FF9500' : '#E8E8E8',
          borderRadius: 6,
          paddingHorizontal: 8,
          paddingVertical: 4,
        }}
      >
        <Text variant="caption" color="#FFFFFF">
          {event.status.toUpperCase()}
        </Text>
      </View>
    </View>
    {large && event.score_us !== undefined && (
      <View style={{ marginTop: 12, backgroundColor: '#F5F5F5', padding: 12, borderRadius: 8 }}>
        <Text variant="h2" style={{ textAlign: 'center' } as any}>
          {event.score_us} - {event.score_them}
        </Text>
      </View>
    )}
  </Card>
);

export interface PlayerRowProps {
  player: TeamMember;
  onPress?: () => void;
  showStats?: boolean;
}

export const PlayerRow: React.FC<PlayerRowProps> = ({ player, onPress, showStats }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      {
        backgroundColor: '#FFFFFF',
        borderBottomColor: '#E0E0E0',
        borderBottomWidth: 1,
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        opacity: pressed ? 0.7 : 1,
      },
    ]}
  >
    <View style={{ flex: 1 }}>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: '#E0E0E0',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <Text variant="h3">👤</Text>
      </View>
      <Text variant="body">{`${player.user_id}`.substring(0, 20)}</Text>
      {player.shirt_number && (
        <Text variant="caption" color="#666666">
          #{player.shirt_number} • {player.position}
        </Text>
      )}
    </View>
    {showStats && (
      <View style={{ alignItems: 'flex-end' }}>
        <View style={{ backgroundColor: '#F5F5F5', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 }}>
          <Text variant="caption" color="#007AFF">
            Stats →
          </Text>
        </View>
      </View>
    )}
  </Pressable>
);

export interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, unit, trend, icon }) => (
  <Card
    style={{
      flex: 1,
      marginHorizontal: 8,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 100,
    }}
  >
    {icon && <Text style={{ fontSize: 24, marginBottom: 8 } as any}>{icon}</Text>}
    <Text variant="h2" style={{ textAlign: 'center' } as any}>
      {value}
    </Text>
    {unit && <Text variant="caption" color="#666666">{unit}</Text>}
    <Text variant="caption" color="#999999" style={{ marginTop: 4 }}>
      {label}
    </Text>
    {trend && (
      <Text
        variant="caption"
        color={trend === 'up' ? '#34C759' : trend === 'down' ? '#FF3B30' : '#999999'}
        style={{ marginTop: 4 }}
      >
        {trend === 'up' ? '📈' : trend === 'down' ? '📉' : '➡️'}
      </Text>
    )}
  </Card>
);

export interface FormationPlayerProps {
  position: string;
  playerName?: string;
  x: number;
  y: number;
  onPress?: () => void;
}

export const FormationPlayer: React.FC<FormationPlayerProps> = ({
  position,
  playerName,
  x,
  y,
  onPress,
}) => (
  <Pressable
    onPress={onPress}
    style={{
      position: 'absolute',
      left: `${x * 100}%`,
      top: `${y * 100}%`,
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: '#007AFF',
      justifyContent: 'center',
      alignItems: 'center',
      transform: [{ translateX: -25 }, { translateY: -25 }],
    }}
  >
    <Text variant="caption" color="#FFFFFF" style={{ textAlign: 'center' } as any}>
      {playerName ? playerName.substring(0, 3).toUpperCase() : '?'}
    </Text>
  </Pressable>
);

export interface LineupFormationProps {
  formation: string;
  players: Array<{ player_id: string; position: string; x: number; y: number }>;
  onPlayerPress?: (playerId: string) => void;
}

export const LineupFormation: React.FC<LineupFormationProps> = ({
  formation,
  players,
  onPlayerPress,
}) => (
  <View
    style={{
      aspectRatio: 0.6,
      backgroundColor: '#1a7d1a',
      borderColor: '#FFFFFF',
      borderWidth: 2,
      borderRadius: 8,
      marginVertical: 16,
      position: 'relative',
      overflow: 'hidden',
    }}
  >
    {/* Formation label */}
    <View
      style={{
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: 'rgba(255,255,255,0.3)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        zIndex: 1,
      }}
    >
      <Text variant="label" color="#FFFFFF">
        {formation}
      </Text>
    </View>

    {/* Players on field */}
    {players.map((player) => (
      <FormationPlayer
        key={player.player_id}
        position={player.position}
        playerName={player.player_id.substring(0, 3)}
        x={player.x}
        y={player.y}
        onPress={() => onPlayerPress?.(player.player_id)}
      />
    ))}
  </View>
);

export interface MatchStatsRowProps {
  playerName: string;
  stats: Partial<MatchStats>;
  onPress?: () => void;
}

export const MatchStatsRow: React.FC<MatchStatsRowProps> = ({ playerName, stats, onPress }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      {
        backgroundColor: '#FFFFFF',
        borderBottomColor: '#E0E0E0',
        borderBottomWidth: 1,
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        opacity: pressed ? 0.7 : 1,
      },
    ]}
  >
    <View style={{ flex: 1 }}>
      <Text variant="body">{playerName}</Text>
      <Text variant="caption" color="#666666" style={{ marginTop: 4 }}>
        {stats.minutes_played}' • Rating: {stats.rating || '-'}
      </Text>
    </View>
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {stats.goals ? <StatBadge label="⚽" value={stats.goals} /> : null}
      {stats.assists ? <StatBadge label="🎯" value={stats.assists} /> : null}
      {stats.yellow_cards ? <StatBadge label="🟡" value={stats.yellow_cards} /> : null}
      {stats.red_cards ? <StatBadge label="🔴" value={stats.red_cards} /> : null}
    </View>
  </Pressable>
);

interface StatBadgeProps {
  label: string;
  value: number;
}

const StatBadge: React.FC<StatBadgeProps> = ({ label, value }) => (
  <View
    style={{
      backgroundColor: '#F5F5F5',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      alignItems: 'center',
    }}
  >
    <Text variant="caption" color="#666666">
      {label} {value}
    </Text>
  </View>
);
