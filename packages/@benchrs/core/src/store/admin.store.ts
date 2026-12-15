/**
 * Admin Store
 * Manages club-level admin features (Mode CLUB only)
 * - Licences, medical certificates, financial transactions
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  Licence,
  MedicalCertificate,
  FinancialTransaction,
} from '@benchrs/shared';

export interface AdminState {
  // Licences
  licences: Licence[];
  licencesExpiring: Licence[];

  // Medical Certificates
  certificates: MedicalCertificate[];
  certificatesExpiring: MedicalCertificate[];

  // Financial
  transactions: FinancialTransaction[];
  financialSummary: {
    totalRevenue: number;
    totalExpenses: number;
    balance: number;
  };

  isLoading: boolean;
  error: string | null;

  // Actions
  loadLicences(clubId: string): Promise<void>;
  createLicence(licence: any): Promise<void>;
  updateLicence(licenceId: string, licence: any): Promise<void>;
  deleteLicence(licenceId: string): Promise<void>;

  loadCertificates(clubId: string): Promise<void>;
  createCertificate(certificate: any): Promise<void>;
  updateCertificate(certificateId: string, certificate: any): Promise<void>;
  deleteCertificate(certificateId: string): Promise<void>;

  loadTransactions(clubId: string): Promise<void>;
  createTransaction(transaction: any): Promise<void>;
  updateTransaction(transactionId: string, transaction: any): Promise<void>;
  deleteTransaction(transactionId: string): Promise<void>;

  // Computed
  getExpiringLicences(daysBeforeExpiry?: number): Licence[];
  getExpiringCertificates(daysBeforeExpiry?: number): MedicalCertificate[];
  getPendingTransactions(): FinancialTransaction[];
  getMonthlyRevenue(month: Date): number;
}

export const useAdminStore = create<AdminState>()(
  immer((set, get) => ({
    licences: [],
    licencesExpiring: [],
    certificates: [],
    certificatesExpiring: [],
    transactions: [],
    financialSummary: {
      totalRevenue: 0,
      totalExpenses: 0,
      balance: 0,
    },
    isLoading: false,
    error: null,

    loadLicences: async (clubId: string) => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });

      try {
        // TODO: Call API endpoint
        // const licences = await apiClient.get(`/clubs/${clubId}/licences`);

        // set((state) => {
        //   state.licences = licences;
        //   state.licencesExpiring = get().getExpiringLicences(30);
        //   state.isLoading = false;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load licences';
          state.isLoading = false;
        });
      }
    },

    createLicence: async (licence: any) => {
      try {
        // TODO: Call API endpoint
        // const newLicence = await apiClient.post('/licences', licence);

        // set((state) => {
        //   state.licences.push(newLicence);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to create licence';
        });
        throw error;
      }
    },

    updateLicence: async (licenceId: string, licence: any) => {
      try {
        // TODO: Call API endpoint
        // const updated = await apiClient.put(`/licences/${licenceId}`, licence);

        // set((state) => {
        //   const idx = state.licences.findIndex(l => l.id === licenceId);
        //   if (idx !== -1) state.licences[idx] = updated;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to update licence';
        });
        throw error;
      }
    },

    deleteLicence: async (licenceId: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.delete(`/licences/${licenceId}`);

        // set((state) => {
        //   state.licences = state.licences.filter(l => l.id !== licenceId);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to delete licence';
        });
        throw error;
      }
    },

    loadCertificates: async (clubId: string) => {
      set((state) => {
        state.isLoading = true;
      });

      try {
        // TODO: Call API endpoint
        // const certificates = await apiClient.get(`/clubs/${clubId}/certificates`);

        // set((state) => {
        //   state.certificates = certificates;
        //   state.certificatesExpiring = get().getExpiringCertificates(30);
        //   state.isLoading = false;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load certificates';
          state.isLoading = false;
        });
      }
    },

    createCertificate: async (certificate: any) => {
      try {
        // TODO: Call API endpoint
        // const newCert = await apiClient.post('/certificates', certificate);

        // set((state) => {
        //   state.certificates.push(newCert);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to create certificate';
        });
        throw error;
      }
    },

    updateCertificate: async (certificateId: string, certificate: any) => {
      try {
        // TODO: Call API endpoint
        // const updated = await apiClient.put(`/certificates/${certificateId}`, certificate);

        // set((state) => {
        //   const idx = state.certificates.findIndex(c => c.id === certificateId);
        //   if (idx !== -1) state.certificates[idx] = updated;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to update certificate';
        });
        throw error;
      }
    },

    deleteCertificate: async (certificateId: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.delete(`/certificates/${certificateId}`);

        // set((state) => {
        //   state.certificates = state.certificates.filter(c => c.id !== certificateId);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to delete certificate';
        });
        throw error;
      }
    },

    loadTransactions: async (clubId: string) => {
      set((state) => {
        state.isLoading = true;
      });

      try {
        // TODO: Call API endpoint
        // const transactions = await apiClient.get(`/clubs/${clubId}/financial/transactions`);

        // set((state) => {
        //   state.transactions = transactions;
        //   // Recalculate summary
        //   const revenue = transactions
        //     .filter(t => t.type !== 'other')
        //     .reduce((sum, t) => sum + t.amount, 0);
        //   const expenses = transactions
        //     .filter(t => t.type === 'other')
        //     .reduce((sum, t) => sum + t.amount, 0);
        //   state.financialSummary = {
        //     totalRevenue: revenue,
        //     totalExpenses: expenses,
        //     balance: revenue - expenses,
        //   };
        //   state.isLoading = false;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load transactions';
          state.isLoading = false;
        });
      }
    },

    createTransaction: async (transaction: any) => {
      try {
        // TODO: Call API endpoint
        // const newTx = await apiClient.post('/financial/transactions', transaction);

        // set((state) => {
        //   state.transactions.push(newTx);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to create transaction';
        });
        throw error;
      }
    },

    updateTransaction: async (transactionId: string, transaction: any) => {
      try {
        // TODO: Call API endpoint
        // const updated = await apiClient.put(`/financial/transactions/${transactionId}`, transaction);

        // set((state) => {
        //   const idx = state.transactions.findIndex(t => t.id === transactionId);
        //   if (idx !== -1) state.transactions[idx] = updated;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to update transaction';
        });
        throw error;
      }
    },

    deleteTransaction: async (transactionId: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.delete(`/financial/transactions/${transactionId}`);

        // set((state) => {
        //   state.transactions = state.transactions.filter(t => t.id !== transactionId);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to delete transaction';
        });
        throw error;
      }
    },

    getExpiringLicences: (daysBeforeExpiry = 30) => {
      const now = new Date();
      const expiryDate = new Date(now.getTime() + daysBeforeExpiry * 24 * 60 * 60 * 1000);
      return get().licences.filter((l) => {
        const expiry = new Date(l.expires_at);
        return expiry <= expiryDate && expiry > now;
      });
    },

    getExpiringCertificates: (daysBeforeExpiry = 30) => {
      const now = new Date();
      const expiryDate = new Date(now.getTime() + daysBeforeExpiry * 24 * 60 * 60 * 1000);
      return get().certificates.filter((c) => {
        const expiry = new Date(c.valid_until);
        return expiry <= expiryDate && expiry > now;
      });
    },

    getPendingTransactions: () => {
      return get().transactions.filter((t) => t.status === 'pending');
    },

    getMonthlyRevenue: (month: Date) => {
      const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
      const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);

      return get().transactions
        .filter((t) => {
          const txDate = new Date(t.created_at);
          return txDate >= monthStart && txDate <= monthEnd && t.status === 'paid';
        })
        .reduce((sum, t) => sum + t.amount, 0);
    },
  }))
);
