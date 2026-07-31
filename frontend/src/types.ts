export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface TimezoneResponse {
  timezone_id: string;
  display_name: string;
  region: string;
  city: string;
  abbreviation: string;
  utc_offset: string;
  utc_offset_minutes: number;
}
export interface TimezoneListResponse {
  items: TimezoneResponse[];
  total: number;
}
export interface TimezoneDetailResponse {
  timezone_id: string;
  display_name: string;
  region: string;
  city: string;
  abbreviation: string;
  utc_offset: string;
  utc_offset_minutes: number;
  is_dst_active: boolean;
  dst_start: string | null;
  dst_end: string | null;
  next_transition: string | null;
  next_transition_type: 'spring_forward' | 'fall_back' | null;
}
export interface ConversionRequest {
  input_datetime: string;
  source_timezone: string;
  target_timezone: string;
  session_id: string;
  dst_resolution: 'earlier' | 'later' | null;
}
export type CreateConversionInput = ConversionRequest;
export interface ConversionResponse {
  id: string;
  input_datetime: string;
  input_datetime_iso: string;
  source_timezone: string;
  source_abbreviation: string;
  source_utc_offset: string;
  target_timezone: string;
  target_abbreviation: string;
  target_utc_offset: string;
  converted_datetime: string;
  converted_datetime_iso: string;
  time_difference: string;
  time_difference_minutes: number;
  dst_warning: string | null;
  dst_type: 'none' | 'gap' | 'overlap';
  session_id: string;
  created_at: string;
}
export interface ConversionListResponse {
  items: ConversionResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface FavoriteRequest {
  timezone_id: string;
  session_id: string;
  custom_label: string | null;
  display_order: number;
}
export type CreateFavoriteInput = FavoriteRequest;
export interface FavoriteUpdateRequest {
  custom_label: string | null;
  display_order?: number;
}
export type UpdateFavoriteInput = FavoriteUpdateRequest;
export interface FavoriteResponse {
  id: string;
  timezone_id: string;
  display_name: string;
  custom_label: string | null;
  region: string;
  city: string;
  abbreviation: string;
  utc_offset: string;
  display_order: number;
  session_id: string;
  created_at: string;
  updated_at: string;
}
export interface FavoriteListResponse {
  items: FavoriteResponse[];
  total: number;
}
export const REGION_OPTIONS = ['Africa', 'America', 'Antarctica', 'Arctic', 'Asia', 'Atlantic', 'Australia', 'Europe', 'Indian', 'Pacific', 'UTC'] as const;
export type Region = typeof REGION_OPTIONS[number];
export const DST_RESOLUTION_OPTIONS = ['earlier', 'later'] as const;
export type DstResolution = typeof DST_RESOLUTION_OPTIONS[number];
export const DST_TYPE_OPTIONS = ['none', 'gap', 'overlap'] as const;
export type DstType = typeof DST_TYPE_OPTIONS[number];
export interface TimezoneListParams {
  search?: string;
  region?: string;
  limit?: number;
}
export interface ConversionListParams {
  session_id: string;
  page?: number;
  page_size?: number;
}