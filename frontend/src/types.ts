export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface CalculationResult {
  result: number;
  formatted_result: string;
  error: string | null;
}

export interface Calculation {
  id: string;
  operand1: number;
  operator: '+' | '-' | '*' | '/';
  operand2: number;
  result: number | null;
  formatted_result: string;
  error_message: string | null;
  created_at: string;
}

export interface CreateCalculation {
  operand1: number;
  operator: '+' | '-' | '*' | '/';
  operand2: number;
  result: number | null;
  formatted_result: string;
  error_message: string | null;
}

export interface Settings {
  id: string;
  decimal_places: number;
  max_display_length: number;
  result_timeout: number;
  thousands_separator: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpdateSettings {
  decimal_places?: number;
  max_display_length?: number;
  result_timeout?: number;
  thousands_separator?: boolean;
}

export interface CalculationListParams {
  operator?: '+' | '-' | '*' | '/';
  page?: number;
  page_size?: number;
  sort_by?: 'created_at' | 'result';
  order?: 'asc' | 'desc';
}

export interface CalculationListResponse {
  items: Calculation[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export const OPERATOR_OPTIONS = ['+', '-', '*', '/'] as const;
export type Operator = typeof OPERATOR_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'result'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];