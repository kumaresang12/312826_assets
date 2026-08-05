export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export const OPERATION_TYPE_OPTIONS = ['add', 'subtract', 'multiply', 'divide'] as const;
export type OperationType = typeof OPERATION_TYPE_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'operation_type'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface CalculationRequest {
  expression: string;
  result: number;
  operation_type: OperationType;
  operand_a?: number;
  operand_b?: number;
  notes?: string;
}

export interface CalculationResponse {
  id: string;
  expression: string;
  result: number;
  operation_type: OperationType;
  operand_a: number | null;
  operand_b: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalculationListParams {
  page?: number;
  page_size?: number;
  operation_type?: OperationType;
  sort_by?: SortBy;
  order?: Order;
}

export interface CalculationListResponse {
  items: CalculationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface FormulaRequest {
  name: string;
  formula: string;
  description?: string;
  variables?: string[];
}

export interface FormulaResponse {
  id: string;
  name: string;
  formula: string;
  description: string | null;
  variables: string[];
  usage_count: number;
  created_at: string;
  updated_at: string;
}

export interface FormulaListParams {
  page?: number;
  page_size?: number;
  search?: string;
}

export interface FormulaListResponse {
  items: FormulaResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface StatsResponse {
  total_calculations: number;
  operations_breakdown: {
    add?: number;
    subtract?: number;
    multiply?: number;
    divide?: number;
  };
  recent_activity: number;
  average_per_day?: number;
}

export interface HealthResponse {
  status: string;
}

export interface CreateCalculationInput {
  expression: string;
  result: number;
  operation_type: OperationType;
  operand_a?: number;
  operand_b?: number;
  notes?: string;
}

export interface CreateFormulaInput {
  name: string;
  formula: string;
  description?: string;
  variables?: string[];
}

export interface UpdateFormulaInput {
  name: string;
  formula: string;
  description?: string;
  variables?: string[];
}