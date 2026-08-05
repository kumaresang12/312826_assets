export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface ExpenseCreateRequest {
  category: 'travel' | 'meals' | 'supplies' | 'equipment' | 'training' | 'other';
  amount: number;
  currency?: string;
  date: string;
  description: string;
  receipt_ids?: string[];
}

export interface ExpenseUpdateRequest {
  category?: 'travel' | 'meals' | 'supplies' | 'equipment' | 'training' | 'other';
  amount?: number;
  currency?: string;
  date?: string;
  description?: string;
  receipt_ids?: string[];
}

export interface ExpenseResponse {
  id: string;
  employee_id: string;
  employee_name?: string;
  reference_number?: string;
  category: 'travel' | 'meals' | 'supplies' | 'equipment' | 'training' | 'other';
  amount: number;
  currency: string;
  date: string;
  description: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected' | 'needs_info';
  receipts: ReceiptResponse[];
  approval_comment: string | null;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReceiptResponse {
  id: string;
  filename: string;
  file_size: number;
  content_type: string;
  url: string;
  thumbnail_url: string | null;
  created_at: string;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  role: 'employee' | 'manager' | 'finance_admin' | 'system_admin';
  manager_id: string | null;
  manager_name: string | null;
  created_at: string;
}

export interface ExpenseSummaryResponse {
  total_amount: number;
  total_count: number;
  by_status: Record<string, {
    count: number;
    amount: number;
  }>;
  by_category: Record<string, {
    count: number;
    amount: number;
  }>;
}

export interface ExpenseListResponse {
  expenses: ExpenseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface UserListResponse {
  users: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ExpenseListParams {
  status?: string;
  category?: string;
  employee_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface UserListParams {
  role?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ExpenseSummaryParams {
  date_from?: string;
  date_to?: string;
  category?: string;
  status?: string;
}

export const EXPENSE_CATEGORY_OPTIONS = ['travel', 'meals', 'supplies', 'equipment', 'training', 'other'] as const;
export type ExpenseCategory = typeof EXPENSE_CATEGORY_OPTIONS[number];

export const EXPENSE_STATUS_OPTIONS = ['draft', 'submitted', 'approved', 'rejected', 'needs_info'] as const;
export type ExpenseStatus = typeof EXPENSE_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['employee', 'manager', 'finance_admin', 'system_admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const SORT_BY_OPTIONS = ['date', 'amount', 'status', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];