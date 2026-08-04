export interface Calculation {
  id: string;
  session_id: string;
  expression: string;
  result: number;
  operation_type: 'addition' | 'subtraction' | 'multiplication' | 'division';
  operand1: number;
  operand2: number;
  created_at: string;
}

export interface CreateCalculationRequest {
  session_id: string;
  expression: string;
  result: number;
  operation_type: 'addition' | 'subtraction' | 'multiplication' | 'division';
  operand1: number;
  operand2: number;
}

export interface Session {
  id: string;
  name: string;
  description: string | null;
  calculation_count?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateSessionRequest {
  name: string;
  description?: string | null;
}

export interface UpdateSessionRequest {
  name?: string;
  description?: string | null;
}

export interface CalculationListResponse {
  calculations: Calculation[];
  total: number;
  page: number;
  page_size: number;
}

export interface CalculationListParams {
  session_id?: string;
  page?: number;
  page_size?: number;
}

export interface HealthResponse {
  status: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const OPERATION_TYPE_OPTIONS = ['addition', 'subtraction', 'multiplication', 'division'] as const;
export type OperationType = typeof OPERATION_TYPE_OPTIONS[number];