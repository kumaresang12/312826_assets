export const OPERATION_OPTIONS = ['add', 'subtract', 'multiply', 'divide'] as const;
export type Operation = typeof OPERATION_OPTIONS[number];

export interface CalculationCreate {
  expression: string;
  operand1: number;
  operation: Operation;
  operand2: number;
}

export interface CalculationResponse {
  id: string;
  expression: string;
  operand1: number;
  operation: Operation;
  operand2: number;
  result: number;
  result_display: string;
  is_error: boolean;
  error_message: string | null;
  created_at: string;
}

export interface CalculationListParams {
  operation?: Operation;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'result';
  order?: 'asc' | 'desc';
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

export interface MemoryCreate {
  name?: string;
  value: number;
}

export interface MemoryUpdate {
  name?: string;
  value?: number;
}

export interface MemoryResponse {
  id: string;
  name: string | null;
  value: number;
  value_display: string;
  created_at: string;
  updated_at: string;
}

export interface MemoryListParams {
  sort_by?: 'created_at' | 'name' | 'value';
  order?: 'asc' | 'desc';
}

export interface MemoryListResponse {
  items: MemoryResponse[];
  total: number;
}

export interface HealthResponse {
  status: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}