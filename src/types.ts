export type UserRole = 'creator' | 'editor' | 'admin' | 'superAdmin';
export type DistributionStatus = 'draft' | 'connected' | 'published' | 'suspended';
export type EpisodeStatus = 'draft' | 'scheduled' | 'published' | 'archived';
export type TranscriptStatus = 'none' | 'queued' | 'processing' | 'ready' | 'failed';
export type PublishJobStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  role: UserRole;
  created_at: string;
}

export interface Show {
  id: string;
  owner_id: string;
  org_id: string | null;
  title: string;
  subtitle: string;
  summary: string;
  artwork_url: string | null;
  language: string;
  category: string;
  distribution_status: DistributionStatus;
  rss_url: string | null;
  website_url: string | null;
  explicit: boolean;
  episode_count: number;
  total_downloads: number;
  created_at: string;
  updated_at: string;
}

export interface Episode {
  id: string;
  show_id: string;
  title: string;
  summary: string;
  audio_url: string | null;
  duration_seconds: number;
  transcript_status: TranscriptStatus;
  status: EpisodeStatus;
  season_number: number | null;
  episode_number: number | null;
  scheduled_publish_at: string | null;
  published_at: string | null;
  artwork_url: string | null;
  keywords: string[];
  explicit: boolean;
  downloads: number;
  created_at: string;
  updated_at: string;
}

export interface Chapter {
  id: string;
  episode_id: string;
  title: string;
  start_time: number;
  image_url: string | null;
  link_url: string | null;
  created_at: string;
}

export interface Transcript {
  id: string;
  episode_id: string;
  full_text: string;
  segments: TranscriptSegment[];
  language: string;
  created_at: string;
  updated_at: string;
}

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface AnalyticsSnapshot {
  id: string;
  show_id: string | null;
  episode_id: string | null;
  period: string;
  period_start: string;
  downloads: number;
  unique_listeners: number;
  plays: number;
  avg_listen_duration: number;
}

export interface PublishJob {
  id: string;
  episode_id: string;
  status: PublishJobStatus;
  scheduled_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}
