/**
 * Team Store
 * Manages team data, roster, and team-specific actions
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Team, TeamMember, Event } from '@benchrs/shared';

export interface TeamState {
  // Data
  currentTeam: Team | null;
  teams: Team[];
  players: TeamMember[];
  events: Event[];
  isLoading: boolean;
  error: string | null;

  // Actions
  loadTeam(teamId: string): Promise<void>;
  loadTeams(): Promise<void>;
  loadPlayers(teamId: string): Promise<void>;
  loadEvents(teamId: string): Promise<void>;
  createEvent(eventData: any): Promise<Event>;
  updateLineup(lineupData: any): Promise<void>;
  addTeamMember(teamId: string, userId: string, role: string): Promise<void>;
  removeTeamMember(teamId: string, userId: string): Promise<void>;

  // Computed
  getPlayers(): TeamMember[];
  getUpcomingEvents(): Event[];
  getEventsByType(type: 'match' | 'training'): Event[];
  canManageTeam(): boolean;
  canEditLineup(): boolean;
}

export const useTeamStore = create<TeamState>()(
  immer((set, get) => ({
    currentTeam: null,
    teams: [],
    players: [],
    events: [],
    isLoading: false,
    error: null,

    loadTeam: async (teamId: string) => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });

      try {
        // TODO: Call API endpoint
        // const team = await apiClient.get(`/teams/${teamId}`);
        // set((state) => {
        //   state.currentTeam = team;
        //   state.isLoading = false;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load team';
          state.isLoading = false;
        });
      }
    },

    loadTeams: async () => {
      set((state) => {
        state.isLoading = true;
      });

      try {
        // TODO: Call API endpoint
        // const teams = await apiClient.get('/teams');
        // set((state) => {
        //   state.teams = teams;
        //   state.isLoading = false;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load teams';
          state.isLoading = false;
        });
      }
    },

    loadPlayers: async (teamId: string) => {
      try {
        // TODO: Call API endpoint
        // const players = await apiClient.get(`/teams/${teamId}/members`);
        // set((state) => {
        //   state.players = players;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load players';
        });
      }
    },

    loadEvents: async (teamId: string) => {
      try {
        // TODO: Call API endpoint
        // const events = await apiClient.get(`/teams/${teamId}/events`);
        // set((state) => {
        //   state.events = events;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load events';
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

    updateLineup: async (lineupData: any) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.put('/lineups', lineupData);
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to update lineup';
        });
        throw error;
      }
    },

    addTeamMember: async (teamId: string, userId: string, role: string) => {
      try {
        // TODO: Call API endpoint
        // const member = await apiClient.post(`/teams/${teamId}/members`, { user_id: userId, role });
        // set((state) => {
        //   state.players.push(member);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to add team member';
        });
        throw error;
      }
    },

    removeTeamMember: async (teamId: string, userId: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.delete(`/teams/${teamId}/members/${userId}`);
        // set((state) => {
        //   state.players = state.players.filter(p => p.user_id !== userId);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to remove team member';
        });
        throw error;
      }
    },

    getPlayers: () => {
      return get().players;
    },

    getUpcomingEvents: () => {
      return get().events.filter((e) => e.status === 'upcoming');
    },

    getEventsByType: (type: 'match' | 'training') => {
      return get().events.filter((e) => e.type === type);
    },

    canManageTeam: () => {
      // TODO: Check permissions
      return true;
    },

    canEditLineup: () => {
      // TODO: Check permissions
      return true;
    },
  }))
);
