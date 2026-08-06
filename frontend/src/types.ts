export const CALCULATION_TYPE_OPTIONS = ['age', 'anniversary', 'elapsed'] as const;
export type CalculationType = typeof CALCULATION_TYPE_OPTIONS[number];
export const ANNIVERSARY_TYPE_OPTIONS = ['yearly', 'monthly', 'weekly', 'daily', 'custom'] as const;
export type AnniversaryType = typeof ANNIVERSARY_TYPE_OPTIONS[number];
export const PRECISION_OPTIONS = ['full', 'standard', 'days_only', 'hours_only', 'minutes_only'] as const;
export type Precision = typeof PRECISION_OPTIONS[number];
export const CATEGORY_OPTIONS = ['birthday', 'anniversary', 'memorial', 'custom'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export interface AgeCalculationRequest {
  birth_date: string;
  target_date?: string;
  include_time?: boolean;
}
export interface AgeCalculationResponse {
  years: number;
  months: number;
  days: number;
  hours: number | null;
  minutes: number | null;
  total_days: number;
  total_weeks: number;
  total_months: number;
  birth_date: string;
  target_date: string;
  is_leap_year_birthday: boolean;
  next_birthday: string;
  days_until_next_birthday: number;
}
export interface AnniversaryCalculationRequest {
  start_date: string;
  anniversary_type: AnniversaryType;
  custom_interval_days?: number;
  milestone_count?: number;
  reverse_mode?: boolean;
  anniversary_number?: number;
  reference_date?: string;
}
export interface AnniversaryMilestone {
  number: number;
  date: string;
  is_past: boolean;
  days_away?: number;
  label?: string;
}
export interface AnniversaryCalculationResponse {
  start_date: string;
  anniversary_type: AnniversaryType;
  custom_interval_days: number | null;
  milestones: AnniversaryMilestone[];
  next_anniversary?: AnniversaryMilestone;
  original_date_calculated: string | null;
}
export interface ElapsedTimeCalculationRequest {
  start_date: string;
  end_date: string;
  precision?: Precision;
}
export interface ElapsedTimeResult {
  years: number;
  months: number;
  weeks: number;
  days: number;
  hours: number | null;
  minutes: number | null;
  formatted?: string;
}
export interface AlternativeFormats {
  total_years?: number;
  total_months?: number;
  total_weeks?: number;
  total_days?: number;
  total_hours?: number;
  total_minutes?: number;
}
export interface ElapsedTimeCalculationResponse {
  start_date: string;
  end_date: string;
  precision: Precision;
  result: ElapsedTimeResult;
  alternative_formats?: AlternativeFormats;
}
export interface CalculationHistoryCreateRequest {
  calculation_type: CalculationType;
  input_parameters: Record<string, unknown>;
  result_summary: string;
  label?: string;
}
export interface CalculationHistoryResponse {
  id: string;
  calculation_type: CalculationType;
  input_parameters: Record<string, unknown>;
  result_summary: string;
  label: string | null;
  created_at: string;
}
export interface CalculationHistoryListResponse {
  items: CalculationHistoryResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface CalculationHistoryListParams {
  calculation_type?: CalculationType;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}
export interface SavedDateCreateRequest {
  name: string;
  date: string;
  category: Category;
  notes?: string | null;
  include_time?: boolean;
}
export interface SavedDateUpdateRequest {
  name?: string;
  date?: string;
  category?: Category;
  notes?: string | null;
  include_time?: boolean;
}
export interface SavedDateResponse {
  id: string;
  name: string;
  date: string;
  category: Category;
  notes: string | null;
  include_time: boolean;
  created_at: string;
  updated_at: string;
}
export interface SavedDateListResponse {
  items: SavedDateResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface SavedDateListParams {
  category?: Category;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface ShareLinkCreateRequest {
  calculation_type: CalculationType;
  parameters: Record<string, unknown>;
}
export interface ShareLinkResponse {
  id: string;
  code: string;
  calculation_type: CalculationType;
  parameters: Record<string, unknown>;
  share_url: string;
  created_at: string;
}