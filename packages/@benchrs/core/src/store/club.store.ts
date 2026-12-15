/**
 * Club Store
 * Manages club data, teams, and club-wide operations (Mode CLUB only)
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Club, Team, ClubMember, Event } from '@benchrs/shared';

export interface ClubState {
  // Data
  currentClub: Club | null;
  teams: Team[];
  members: ClubMember[];
  events: Event[];
  isLoading: boolean;
  error: string | null;

  // Actions
  loadClub(clubId: string): Promise<void>;
  createTeam(teamData: any): Promise<Team>;
  deleteTeam(teamId: string): Promise<void>;
  manageMember(memberId: string, role: string): Promise<void>;
  removeMember(memberId: string): Promise<void>;
  loadEvents(): Promise<void>;

  // Computed
  getTeamById(teamId: string): Team | undefined;
  getEventsByTeam(teamId: string): Event[];
  getMembersByRole(role: 'coach' | 'player' | 'parent' | 'staff'): ClubMember[];
  canCreateTeam(): boolean;
  canManageMembers(): boolean;
  canViewFinancials(): boolean;
}

export const useClubStore = create<ClubState>()(
  immer((set, get) => ({
    currentClub: null,
    teams: [],
    members: [],
    events: [],
    isLoading: false,
    error: null,

    loadClub: async (clubId: string) => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });

      try {
        // TODO: Call API endpoints
        // const [club, teams, members, events] = await Promise.all([
        //   apiClient.get(`/clubs/${clubId}`),
        //   apiClient.get(`/clubs/${clubId}/teams`),
        //   apiClient.get(`/clubs/${clubId}/members`),
        //   apiClient.get(`/clubs/${clubId}/events`),
        // ]);

        // set((state) => {
        //   state.currentClub = club;
        //   state.teams = teams;
        //   state.members = members;
        //   state.events = events;
        //   state.isLoading = false;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load club';
          state.isLoading = false;
        });
      }
    },

    createTeam: async (teamData: any) => {
      try {
        const { currentClub } = get();
        if (!currentClub) throw new Error('No club selected');

        // TODO: Call API endpoint
        // const newTeam = await apiClient.post('/teams', {
        //   ...teamData,
        //   club_id: currentClub.id,
        // });

        // set((state) => {
        //   state.teams.push(newTeam);
        // });

        // return newTeam;
        return {} as Team;
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to create team';
        });
        throw error;
      }
    },

    deleteTeam: async (teamId: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.delete(`/teams/${teamId}`);

        // set((state) => {
        //   state.teams = state.teams.filter(t => t.id !== teamId);
        //   state.events = state.events.filter(e => e.team_id !== teamId);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to delete team';
        });
        throw error;
      }
    },

    manageMember: async (memberId: string, role: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.put(`/members/${memberId}`, { role });

        // set((state) => {
        //   const member = state.members.find(m => m.id === memberId);
        //   if (member) member.role = role as any;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to manage member';
        });
        throw error;
      }
    },

    removeMember: async (memberId: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.delete(`/members/${memberId}`);

        // set((state) => {
        //   state.members = state.members.filter(m => m.id !== memberId);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to remove member';
        });
        throw error;
      }
    },

    loadEvents: async () => {
      const { currentClub } = get();
      if (!currentClub) return;

      try {
        // TODO: Call API endpoint
        // const events = await apiClient.get(`/clubs/${currentClub.id}/events`);

        // set((state) => {
        //   state.events = events;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load events';
        });
      }
    },

    getTeamById: (teamId: string) => {
      return get().teams.find((t) => t.id === teamId);
    },

    getEventsByTeam: (teamId: string) => {
      return get().events.filter((e) => e.team_id === teamId);
    },

    getMembersByRole: (role: 'coach' | 'player' | 'parent' | 'staff') => {
      return get().members.filter((m) => m.role === role);
    },

    canCreateTeam: () => {
      // TODO: Check permissions
      return true;
    },

    canManageMembers: () => {
      // TODO: Check permissions
      return true;
    },

    canViewFinancials: () => {
      // TODO: Check permissions
      return true;
    },
  }))
);
