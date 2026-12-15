/**
 * Communication & Chat Types
 */

export interface ChatMessage {
  id: string;
  team_id: string;
  club_id?: string;
  channel_id: string;
  sender_id: string;
  content: string;
  attachments?: ChatAttachment[];
  created_at: Date;
  deleted_at?: Date;
}

export interface ChatAttachment {
  id: string;
  type: 'image' | 'video' | 'file' | 'audio';
  url: string;
  size?: number;
  mime_type?: string;
  name?: string;
}

export interface Notification {
  id: string;
  user_id: string;
  team_id?: string;
  club_id?: string;
  type: 'event' | 'message' | 'admin' | 'personal';
  title: string;
  body: string;
  data?: Record<string, unknown>;
  read_at?: Date;
  created_at: Date;
}

export type NotificationType =
  | 'match_scheduled'
  | 'training_scheduled'
  | 'availability_requested'
  | 'chat_message'
  | 'team_invite'
  | 'player_joined'
  | 'licence_expiring'
  | 'certificate_expiring'
  | 'match_started'
  | 'training_started';

export interface NotificationSettings {
  user_id: string;
  email_notifications?: boolean;
  push_notifications?: boolean;
  sms_notifications?: boolean;
  mute_until?: Date;
  preferences?: Record<string, boolean>;
  created_at: Date;
  updated_at: Date;
}
