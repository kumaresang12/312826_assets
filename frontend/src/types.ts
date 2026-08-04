export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface CalculationRequest {
  operand1: number;
  operation_type: 'addition' | 'subtraction' | 'multiplication' | 'division';
  operand2: number;
  expression?: string;
  result?: number | null;
  error_message?: string | null;
}

export interface CalculationResponse {
  id: string;
  operand1: number;
  operation_type: 'addition' | 'subtraction' | 'multiplication' | 'division';
  operand2: number;
  expression: string;
  result: number | null;
  error_message: string | null;
  has_error: boolean;
  created_at: string;
  updated_at: string;
}

export interface CalculationListParams {
  operation_type?: 'addition' | 'subtraction' | 'multiplication' | 'division';
  has_error?: boolean;
  page?: number;
  page_size?: number;
  sort_by?: 'created_at' | 'operand1' | 'operand2' | 'result';
  order?: 'asc' | 'desc';
}

export interface CalculationListResponse {
  calculations: CalculationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PreferencesRequest {
  decimal_places?: number;
  display_mode?: 'standard' | 'scientific';
  save_history?: boolean;
  sound_enabled?: boolean;
  theme?: 'dark' | 'light';
  auto_clear_errors?: boolean;
}

export interface PreferencesResponse {
  id: string;
  decimal_places: number;
  display_mode: 'standard' | 'scientific';
  save_history: boolean;
  sound_enabled: boolean;
  theme: 'dark' | 'light';
  auto_clear_errors: boolean;
  created_at: string;
  updated_at: string;
}

export interface StatsResponse {
  total_calculations: number;
  operation_counts: {
    addition: number;
    subtraction: number;
    multiplication: number;
    division: number;
  };
  error_rate: number;
  most_used_operation: 'addition' | 'subtraction' | 'multiplication' | 'division' | null;
  average_calculations_per_day: number;
}

export const OPERATION_TYPE_OPTIONS = ['addition', 'subtraction', 'multiplication', 'division'] as const;
export type OperationType = typeof OPERATION_TYPE_OPTIONS[number];

export const DISPLAY_MODE_OPTIONS = ['standard', 'scientific'] as const;
export type DisplayMode = typeof DISPLAY_MODE_OPTIONS[number];

export const THEME_OPTIONS = ['dark', 'light'] as const;
export type Theme = typeof THEME_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'operand1', 'operand2', 'result'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];