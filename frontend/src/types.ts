export const MODE_OPTIONS = ['basic', 'scientific', 'financial'] as const;
export type Mode = typeof MODE_OPTIONS[number];
export const OPERATOR_OPTIONS = ['+', '-', '*', '/', '%'] as const;
export type Operator = typeof OPERATOR_OPTIONS[number];
export const FUNCTION_NAME_OPTIONS = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'log', 'ln', 'exp', 'pow', 'sqrt', 'cbrt', 'factorial', 'reciprocal'] as const;
export type FunctionName = typeof FUNCTION_NAME_OPTIONS[number];
export const ANGLE_MODE_OPTIONS = ['deg', 'rad'] as const;
export type AngleMode = typeof ANGLE_MODE_OPTIONS[number];
export const COMPOUNDING_FREQUENCY_OPTIONS = ['annual', 'semi-annual', 'quarterly', 'monthly', 'daily'] as const;
export type CompoundingFrequency = typeof COMPOUNDING_FREQUENCY_OPTIONS[number];
export const MEMORY_OPERATION_OPTIONS = ['add', 'subtract', 'set', 'clear'] as const;
export type MemoryOperation = typeof MEMORY_OPERATION_OPTIONS[number];
export const THEME_OPTIONS = ['light', 'dark'] as const;
export type Theme = typeof THEME_OPTIONS[number];
export const SORT_BY_OPTIONS = ['created_at', 'mode', 'calculation_type'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface CalculationResponse {
  id: string;
  mode: Mode;
  calculation_type: string;
  expression: string;
  result: number;
  result_details: Record<string, unknown> | null;
  created_at: string;
}
export interface CalculationListResponse {
  items: CalculationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CalculationCreate {
  mode: Mode;
  calculation_type: string;
  expression: string;
  result: number;
  result_details?: Record<string, unknown> | null;
}
export interface CalculationListParams {
  mode?: Mode;
  calculation_type?: string;
  search?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface BasicCalculationRequest {
  expression: string;
  operand_a?: number;
  operand_b?: number;
  operator?: Operator;
}
export interface ScientificCalculationRequest {
  function_name: FunctionName;
  operand: number;
  second_operand?: number | null;
  angle_mode?: AngleMode;
}
export interface LoanCalculationRequest {
  principal: number;
  annual_rate: number;
  term_years: number;
}
export interface CompoundInterestRequest {
  principal: number;
  annual_rate: number;
  time_years: number;
  compounding_frequency: CompoundingFrequency;
  periodic_contribution?: number;
}
export interface RoiCalculationRequest {
  initial_investment: number;
  final_value: number;
}
export interface MemoryResponse {
  id: string;
  value: number;
  has_value: boolean;
  updated_at: string;
}
export interface MemoryUpdateRequest {
  operation: MemoryOperation;
  value?: number;
}
export interface SettingsResponse {
  id: string;
  default_mode: Mode;
  angle_mode: AngleMode;
  decimal_places: number;
  theme: Theme;
  thousand_separator: boolean;
  updated_at: string;
}
export interface SettingsUpdate {
  default_mode?: Mode;
  angle_mode?: AngleMode;
  decimal_places?: number;
  theme?: Theme;
  thousand_separator?: boolean;
}