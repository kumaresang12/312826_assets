export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ConversionRequest {
  from_timezone: string;
  to_timezone: string;
  datetime: string;
}

export interface ConversionResponse {
  id: string;
  from_timezone: string;
  to_timezone: string;
  from_datetime: string;
  to_datetime: string;
  created_at: string;
}

export interface FavoriteRequest {
  label: string;
  from_timezone: string;
  to_timezone: string;
  is_primary?: boolean;
}

export interface FavoriteResponse {
  id: string;
  label: string;
  from_timezone: string;
  to_timezone: string;
  is_primary: boolean;
  usage_count: number;
  last_used: string | null;
  created_at: string;
  updated_at: string;
}

export const MEETING_STATUS_OPTIONS = ['scheduled', 'confirmed', 'cancelled'] as const;
export type MeetingStatus = typeof MEETING_STATUS_OPTIONS[number];

export interface MeetingRequest {
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  timezone: string;
  participant_emails?: string[];
  location?: string;
}

export interface MeetingResponse {
  id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  timezone: string;
  participant_emails: string[];
  location: string;
  status: MeetingStatus;
  calendar_event_id: string | null;
  created_at: string;
  updated_at: string;
}

export const CALENDAR_PROVIDER_OPTIONS = ['google', 'outlook'] as const;
export type CalendarProvider = typeof CALENDAR_PROVIDER_OPTIONS[number];

export const CALENDAR_SYNC_STATUS_OPTIONS = ['active', 'error', 'pending'] as const;
export type CalendarSyncStatus = typeof CALENDAR_SYNC_STATUS_OPTIONS[number];

export interface CalendarRequest {
  provider: CalendarProvider;
  external_id: string;
  name: string;
  timezone?: string;
  sync_enabled?: boolean;
  color?: string;
}

export interface CalendarResponse {
  id: string;
  provider: CalendarProvider;
  external_id: string;
  name: string;
  timezone: string;
  sync_enabled: boolean;
  color: string;
  last_sync: string | null;
  sync_status: CalendarSyncStatus;
  created_at: string;
  updated_at: string;
}

export interface TimezoneResponse {
  id: string;
  name: string;
  region: string;
  offset: string;
  dst_active: boolean;
}

export interface ConversionListParams {
  page?: number;
  page_size?: number;
  from_timezone?: string;
  to_timezone?: string;
}

export interface ConversionListResponse {
  conversions: ConversionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface FavoriteListResponse {
  favorites: FavoriteResponse[];
}

export interface MeetingListParams {
  page?: number;
  page_size?: number;
  status?: MeetingStatus;
  start_date?: string;
  end_date?: string;
}

export interface MeetingListResponse {
  meetings: MeetingResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CalendarListResponse {
  calendars: CalendarResponse[];
}

export interface TimezoneListParams {
  search?: string;
  region?: string;
}

export interface TimezoneListResponse {
  timezones: TimezoneResponse[];
}

export interface HealthResponse {
  status: string;
}

export interface CreateConversionRequest extends Omit<ConversionRequest, 'id' | 'created_at'> {}
export interface CreateFavoriteRequest extends Omit<FavoriteRequest, 'id' | 'usage_count' | 'last_used' | 'created_at' | 'updated_at'> {}
export interface CreateMeetingRequest extends Omit<MeetingRequest, 'id' | 'status' | 'calendar_event_id' | 'created_at' | 'updated_at'> {}
export interface CreateCalendarRequest extends Omit<CalendarRequest, 'id' | 'last_sync' | 'sync_status' | 'created_at' | 'updated_at'> {}

export interface UpdateFavoriteRequest extends FavoriteRequest {}
export interface UpdateMeetingRequest extends MeetingRequest {}
export interface UpdateCalendarRequest extends CalendarRequest {}