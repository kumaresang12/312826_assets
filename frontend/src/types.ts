export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface WebinarRequest {
  title: string;
  description: string;
  scheduled_at: string;
  duration_minutes: number;
  max_attendees?: number | null;
  status: 'draft' | 'scheduled' | 'live' | 'completed' | 'cancelled';
}

export interface WebinarResponse {
  id: string;
  title: string;
  description: string;
  scheduled_at: string;
  duration_minutes: number;
  max_attendees: number | null;
  status: 'draft' | 'scheduled' | 'live' | 'completed' | 'cancelled';
  registration_count: number;
  created_at: string;
  updated_at: string;
}

export interface RegistrationRequest {
  webinar_id: string;
  email: string;
  first_name: string;
  last_name: string;
  company?: string | null;
  phone?: string | null;
  language: 'en' | 'es' | 'fr' | 'de' | 'ja';
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
}

export interface RegistrationResponse {
  id: string;
  webinar_id: string;
  email: string;
  first_name: string;
  last_name: string;
  company: string | null;
  phone: string | null;
  language: 'en' | 'es' | 'fr' | 'de' | 'ja';
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  ip_address: string;
  user_agent: string;
  created_at: string;
}

export interface WebinarListParams {
  status?: 'draft' | 'scheduled' | 'live' | 'completed' | 'cancelled';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface WebinarListResponse {
  data: WebinarResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface RegistrationListParams {
  webinar_id?: string;
  email?: string;
  language?: 'en' | 'es' | 'fr' | 'de' | 'ja';
  page?: number;
  page_size?: number;
}

export interface RegistrationListResponse {
  data: RegistrationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_webinars: number;
  total_registrations: number;
  upcoming_webinars: number;
  recent_registrations: RegistrationResponse[];
}

export const STATUS_OPTIONS = ['draft', 'scheduled', 'live', 'completed', 'cancelled'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const LANGUAGE_OPTIONS = ['en', 'es', 'fr', 'de', 'ja'] as const;
export type Language = typeof LANGUAGE_OPTIONS[number];

export interface CreateWebinarInput {
  title: string;
  description: string;
  scheduled_at: string;
  duration_minutes: number;
  max_attendees?: number | null;
  status: Status;
}

export interface UpdateWebinarInput {
  title: string;
  description: string;
  scheduled_at: string;
  duration_minutes: number;
  max_attendees?: number | null;
  status: Status;
}

export interface CreateRegistrationInput {
  webinar_id: string;
  email: string;
  first_name: string;
  last_name: string;
  company?: string | null;
  phone?: string | null;
  language: Language;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
}