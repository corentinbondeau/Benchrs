/**
 * @benchrs/web-rn - Calendar Screen
 */

import React, { useState } from 'react';
import { View, FlatList, StyleSheet, Pressable } from 'react-native';
import { Text, EventCard } from '@benchrs/ui';
import { useEventStore } from '@benchrs/core';
import { formatDateTime } from '@benchrs/shared';

export function CalendarScreen() {
  const { events } = useEventStore();
  const [selectedDate, setSelectedDate] = useState(new Date());

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  };

  const eventsForDate = (day: number) => {
    const dateStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter((e) => e.event_date.toString().startsWith(dateStr));
  };

  const days = getDaysInMonth(selectedDate);

  return (
    <View style={styles.container}>
      {/* Month Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1))}
        >
          <Text variant="h3">←</Text>
        </Pressable>
        <Text variant="h2">
          {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </Text>
        <Pressable
          onPress={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1))}
        >
          <Text variant="h3">→</Text>
        </Pressable>
      </View>

      {/* Calendar Grid */}
      <View style={styles.calendar}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <Text key={day} variant="label" style={styles.dayHeader}>
            {day}
          </Text>
        ))}
        {days.map((day) => (
          <Pressable key={day} style={styles.dayCell}>
            <Text variant="body">{day}</Text>
            {eventsForDate(day).length > 0 && (
              <View style={styles.eventBadge}>
                <Text variant="caption" color="#FFFFFF">
                  {eventsForDate(day).length}
                </Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>

      {/* Events for selected day */}
      <Text variant="h3" style={{ marginHorizontal: 16, marginTop: 16 }}>
        Events
      </Text>
      <FlatList
        data={events}
        renderItem={({ item }) => <EventCard event={item} style={{ marginHorizontal: 16 }} />}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  calendar: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, marginBottom: 16, backgroundColor: '#FFFFFF' },
  dayHeader: { width: '14.28%', textAlign: 'center', paddingVertical: 8, color: '#666666' },
  dayCell: { width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center', borderColor: '#E0E0E0', borderWidth: 1 },
  eventBadge: { position: 'absolute', bottom: 2, right: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: '#FF3B30', justifyContent: 'center', alignItems: 'center' },
});
