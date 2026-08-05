export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ExpenseRequest {
  category: 'travel' | 'meals' | 'supplies' | 'equipment' | 'training' | 'other';
  amount: number;
  date: string;
  description: string;
  business_purpose?: string;
}

export interface ExpenseResponse {
  id: string;
  expense_number: string;
  category: 'travel' | 'meals' | 'supplies' | 'equipment' | 'training' | 'other';
  amount: number;
  date: string;
  description: string;
  business_purpose?: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  employee_id: string;
  employee_name: string;
  manager_id: string;
  manager_name: string;
  approval_comment?: string;
  rejection_reason?: string;
  receipts: ReceiptResponse[];
  submitted_at?: string;
  approved_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ReceiptResponse {
  id: string;
  filename: string;
  file_size: number;
  mime_type: string;
  url: string;
  thumbnail_url: string;
  expense_id: string;
  created_at: string;
}

export interface UserRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: 'employee' | 'manager' | 'finance_admin' | 'system_admin';
  department: string;
  manager_id?: string;
  active?: boolean;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: 'employee' | 'manager' | 'finance_admin' | 'system_admin';
  department: string;
  manager_id?: string;
  manager_name?: string;
  active: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_expenses: number;
  pending_count: number;
  approved_count: number;
  rejected_count: number;
  expenses_by_category: Array<{
    category: string;
    amount: number;
    count: number;
  }>;
  expenses_by_employee: Array<{
    employee_name: string;
    amount: number;
    count: number;
  }>;
}

export interface ExpenseListParams {
  status?: 'draft' | 'pending' | 'approved' | 'rejected';
  category?: 'travel' | 'meals' | 'supplies' | 'equipment' | 'training' | 'other';
  start_date?: string;
  end_date?: string;
  employee_id?: string;
  sort_by?: 'date' | 'amount' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ExpenseListResponse {
  expenses: ExpenseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface UserListParams {
  role?: 'employee' | 'manager' | 'finance_admin' | 'system_admin';
  department?: string;
  active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  users: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const EXPENSE_STATUS_OPTIONS = ['draft', 'pending', 'approved', 'rejected'] as const;
export type ExpenseStatus = typeof EXPENSE_STATUS_OPTIONS[number];

export const EXPENSE_CATEGORY_OPTIONS = ['travel', 'meals', 'supplies', 'equipment', 'training', 'other'] as const;
export type ExpenseCategory = typeof EXPENSE_CATEGORY_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['employee', 'manager', 'finance_admin', 'system_admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const SORT_BY_OPTIONS = ['date', 'amount', 'status', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];