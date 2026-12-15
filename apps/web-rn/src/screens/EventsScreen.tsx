/**
 * @benchrs/web-rn - Events Screen (Matches & Training sessions)
 */

import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, FlatList } from 'react-native';
import { Button, Text, Card, EventCard } from '@benchrs/ui';
import { useEventStore } from '@benchrs/core';
import { useCustomQuery } from '@benchrs/data';
import type { Event } from '@benchrs/shared';

export function EventsScreen() {
  const { events, fetchEvents } = useEventStore();
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed'>('upcoming');

  useEffect(() => {
    fetchEvents();
  }, []);

  const filtered = events.filter((e) => {
    if (filter === 'upcoming') return e.status === 'upcoming';
    if (filter === 'completed') return e.status === 'completed';
    return true;
  });

  return (
    <View style={styles.container}>
      <View style={styles.filterContainer}>
        {(['all', 'upcoming', 'completed'] as const).map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            style={[styles.filterButton, filter === f && styles.filterButtonActive]}
          >
            <Text variant="caption" color={filter === f ? '#FFFFFF' : '#666666'}>
              {f.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        renderItem={({ item }) => (
          <EventCard event={item} onPress={() => {}} showTeam large />
        )}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        style={{ paddingHorizontal: 16 }}
      />

      <Button fullWidth style={{ marginHorizontal: 16, marginBottom: 16 }}>
        + Create Event
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  filterContainer: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, backgroundColor: '#E0E0E0' },
  filterButtonActive: { backgroundColor: '#007AFF' },
});
