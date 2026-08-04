export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface CalculationRequest {
  expression: string;
  result: number;
  operation: 'add' | 'subtract' | 'multiply' | 'divide';
  operand1?: number;
  operand2?: number;
}

export interface CalculationResponse {
  id: string;
  expression: string;
  result: number;
  operation: 'add' | 'subtract' | 'multiply' | 'divide';
  operand1?: number;
  operand2?: number;
  created_at: string;
}

export interface PreferencesRequest {
  theme?: 'light' | 'dark';
  decimal_places?: number;
  sound_enabled?: boolean;
  keyboard_shortcuts?: boolean;
  history_limit?: number;
}

export interface PreferencesResponse {
  id: string;
  theme: 'light' | 'dark';
  decimal_places: number;
  sound_enabled: boolean;
  keyboard_shortcuts: boolean;
  history_limit: number;
  created_at: string;
  updated_at: string;
}

export interface CalculationListParams {
  page?: number;
  page_size?: number;
  operation?: 'add' | 'subtract' | 'multiply' | 'divide';
  date_from?: string;
  date_to?: string;
}

export interface CalculationListResponse {
  calculations: CalculationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const OPERATION_OPTIONS = ['add', 'subtract', 'multiply', 'divide'] as const;
export type Operation = typeof OPERATION_OPTIONS[number];

export const THEME_OPTIONS = ['light', 'dark'] as const;
export type Theme = typeof THEME_OPTIONS[number];