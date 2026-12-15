/**
 * Event Store
 * Manages events (matches & training), availability, and stats
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  Event,
  MatchAvailability,
  MatchStats,
  MatchPrep,
} from '@benchrs/shared';

export interface EventState {
  // Data
  events: Event[];
  currentEvent: Event | null;
  availability: MatchAvailability[];
  stats: MatchStats[];
  prep: MatchPrep | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  loadEvents(teamId: string): Promise<void>;
  loadEvent(eventId: string): Promise<void>;
  createEvent(eventData: any): Promise<Event>;
  updateEvent(eventId: string, eventData: any): Promise<void>;
  deleteEvent(eventId: string): Promise<void>;
  loadAvailability(eventId: string): Promise<void>;
  submitAvailability(eventId: string, status: string): Promise<void>;
  loadStats(eventId: string): Promise<void>;
  updateStats(eventId: string, stats: any): Promise<void>;
  loadPrep(eventId: string): Promise<void>;
  updatePrep(eventId: string, prep: any): Promise<void>;

  // Computed
  getUpcomingEvents(): Event[];
  getCompletedEvents(): Event[];
  getEventsByType(type: 'match' | 'training'): Event[];
  getAvailabilitySummary(): {
    available: number;
    unavailable: number;
    uncertain: number;
  };
}

export const useEventStore = create<EventState>()(
  immer((set, get) => ({
    events: [],
    currentEvent: null,
    availability: [],
    stats: [],
    prep: null,
    isLoading: false,
    error: null,

    loadEvents: async (teamId: string) => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });

      try {
        // TODO: Call API endpoint
        // const events = await apiClient.get(`/teams/${teamId}/events`);

        // set((state) => {
        //   state.events = events;
        //   state.isLoading = false;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load events';
          state.isLoading = false;
        });
      }
    },

    loadEvent: async (eventId: string) => {
      try {
        // TODO: Call API endpoint
        // const event = await apiClient.get(`/events/${eventId}`);

        // set((state) => {
        //   state.currentEvent = event;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load event';
        });
      }
    },

    createEvent: async (eventData: any) => {
      try {
        // TODO: Call API endpoint
        // const event = await apiClient.post('/events', eventData);

        // set((state) => {
        //   state.events.push(event);
        // });

        // return event;
        return {} as Event;
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to create event';
        });
        throw error;
      }
    },

    updateEvent: async (eventId: string, eventData: any) => {
      try {
        // TODO: Call API endpoint
        // const updatedEvent = await apiClient.put(`/events/${eventId}`, eventData);

        // set((state) => {
        //   const idx = state.events.findIndex(e => e.id === eventId);
        //   if (idx !== -1) state.events[idx] = updatedEvent;
        //   if (state.currentEvent?.id === eventId) state.currentEvent = updatedEvent;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to update event';
        });
        throw error;
      }
    },

    deleteEvent: async (eventId: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.delete(`/events/${eventId}`);

        // set((state) => {
        //   state.events = state.events.filter(e => e.id !== eventId);
        //   if (state.currentEvent?.id === eventId) state.currentEvent = null;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to delete event';
        });
        throw error;
      }
    },

    loadAvailability: async (eventId: string) => {
      try {
        // TODO: Call API endpoint
        // const availability = await apiClient.get(`/events/${eventId}/availability`);

        // set((state) => {
        //   state.availability = availability;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load availability';
        });
      }
    },

    submitAvailability: async (eventId: string, status: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.post(`/events/${eventId}/availability`, { availability: status });

        // set((state) => {
        //   const existing = state.availability.find(a => a.event_id === eventId);
        //   if (existing) {
        //     existing.availability = status as any;
        //   }
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to submit availability';
        });
        throw error;
      }
    },

    loadStats: async (eventId: string) => {
      try {
        // TODO: Call API endpoint
        // const stats = await apiClient.get(`/events/${eventId}/stats`);

        // set((state) => {
        //   state.stats = stats;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load stats';
        });
      }
    },

    updateStats: async (eventId: string, stats: any) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.post(`/events/${eventId}/stats`, stats);
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to update stats';
        });
        throw error;
      }
    },

    loadPrep: async (eventId: string) => {
      try {
        // TODO: Call API endpoint
        // const prep = await apiClient.get(`/events/${eventId}/prep`);

        // set((state) => {
        //   state.prep = prep;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load prep';
        });
      }
    },

    updatePrep: async (eventId: string, prep: any) => {
      try {
        // TODO: Call API endpoint
        // const updatedPrep = await apiClient.post(`/events/${eventId}/prep`, prep);

        // set((state) => {
        //   state.prep = updatedPrep;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to update prep';
        });
        throw error;
      }
    },

    getUpcomingEvents: () => {
      return get().events.filter((e) => e.status === 'upcoming');
    },

    getCompletedEvents: () => {
      return get().events.filter((e) => e.status === 'completed');
    },

    getEventsByType: (type: 'match' | 'training') => {
      return get().events.filter((e) => e.type === type);
    },

    getAvailabilitySummary: () => {
      const avail = get().availability;
      return {
        available: avail.filter((a) => a.availability === 'dispo').length,
        unavailable: avail.filter((a) => a.availability === 'pas_dispo').length,
        uncertain: avail.filter((a) => a.availability === 'incertain').length,
      };
    },
  }))
);
