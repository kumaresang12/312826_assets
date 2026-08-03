export const OPERATION_OPTIONS = ['add', 'subtract', 'multiply', 'divide'] as const;
export type Operation = typeof OPERATION_OPTIONS[number];
export const SORT_BY_OPTIONS = ['created_at', 'result'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface CalculationCreate {
  operand1: number;
  operand2: number;
  operation: Operation;
  expression?: string;
}
export interface CalculationResponse {
  id: string;
  operand1: number;
  operand2: number;
  operation: Operation;
  result: number;
  expression: string;
  is_error: boolean;
  error_message: string | null;
  created_at: string;
}
export interface CalculationListParams {
  operation?: Operation;
  date_from?: string;
  date_to?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface CalculationListResponse {
  items: CalculationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CalculationStatistics {
  total_calculations: number;
  operations_breakdown: {
    add: number;
    subtract: number;
    multiply: number;
    divide: number;
  };
  error_count: number;
  last_calculation_at: string | null;
}
export interface MemoryResponse {
  id: string;
  value: number;
  updated_at: string;
}
export interface MemoryUpdate {
  value: number;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}