export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface User {
  id: string;
  username: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
}

export interface UpdateUserInput {
  username?: string;
  email?: string;
}

export interface Calculation {
  id: string;
  user_id: string;
  operand1: number;
  operator: '+' | '-' | '*' | '/';
  operand2: number;
  result: number;
  created_at: string;
}

export const OPERATOR_OPTIONS = ['+', '-', '*', '/'] as const;
export type Operator = typeof OPERATOR_OPTIONS[number];

export interface CreateCalculationInput {
  operand1: number;
  operator: Operator;
  operand2: number;
}

export interface Memory {
  id: string;
  user_id: string;
  value: number;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface CalculationResponse {
  result: number;
  calculation: Calculation;
}

export interface CalculatorState {
  display: string;
  memory_value: number;
  has_memory: boolean;
}

export interface MemoryResponse {
  value: number;
  has_memory: boolean;
}

export interface CalculationHistoryResponse {
  calculations: Calculation[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CalculationHistoryParams {
  page?: number;
  page_size?: number;
  operator?: Operator;
  date_from?: string;
  date_to?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface MemoryValueRequest {
  value: number;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}