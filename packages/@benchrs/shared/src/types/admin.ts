/**
 * Admin & Club-specific Types
 */

export interface Licence {
  id: string;
  player_id: string;
  club_id: string;
  team_id?: string;
  licence_number: string;
  category?: string;
  valid_from: Date;
  expires_at: Date;
  status: 'valid' | 'expired' | 'pending';
  created_at: Date;
  updated_at: Date;
}

export interface MedicalCertificate {
  id: string;
  player_id: string;
  club_id: string;
  valid_from: Date;
  valid_until: Date;
  notes?: string;
  status: 'valid' | 'expired' | 'pending';
  created_at: Date;
  updated_at: Date;
}

export interface FinancialTransaction {
  id: string;
  club_id: string;
  type: 'license_fee' | 'training' | 'match' | 'other';
  amount: number;
  currency: string;
  description?: string;
  related_player_id?: string;
  related_team_id?: string;
  status: 'pending' | 'paid' | 'cancelled';
  due_date?: Date;
  paid_date?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface ClubSettings {
  id: string;
  club_id: string;
  default_currency: string;
  default_language: string;
  timezone: string;
  require_medical_cert: boolean;
  require_licence: boolean;
  auto_archive_events: boolean;
  archive_after_days?: number;
  metadata?: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface Transfer {
  id: string;
  player_id: string;
  from_team_id: string;
  to_team_id: string;
  status: TransferStatus;
  transfer_date?: Date;
  created_at: Date;
  updated_at: Date;
}

export type TransferStatus = 'pending' | 'approved' | 'rejected';

export interface Carpooling {
  id: string;
  event_id: string;
  driver_id: string;
  passengers: string[];
  vehicle_info?: VehicleInfo;
  departure_time?: Date;
  departure_location?: string;
  created_at: Date;
  updated_at: Date;
}

export interface VehicleInfo {
  make: string;
  model: string;
  year: number;
  color: string;
  license_plate: string;
  seats: number;
}

export type CarpoolingRole = 'driver' | 'passenger';

export interface InsuranceCertificate {
  id: string;
  club_id: string;
  document_url: string;
  valid_from: Date;
  valid_until: Date;
  provider: string;
  policy_number?: string;
  created_at: Date;
  updated_at: Date;
}
