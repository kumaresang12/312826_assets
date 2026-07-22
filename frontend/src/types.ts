export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  created_at: string;
  updated_at: string;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: UserResponse;
}

export interface CategoryResponse {
  id: string;
  name: string;
  color: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreate {
  name: string;
  color?: string;
}

export interface CategoryUpdate {
  name?: string;
  color?: string;
}

export interface TagResponse {
  id: string;
  name: string;
  usage_count: number;
}

export interface ExpenseCreate {
  amount: number;
  description: string;
  date: string;
  category_id: string;
  tags?: string[];
  receipt_url?: string | null;
}

export interface ExpenseUpdate {
  amount?: number;
  description?: string;
  date?: string;
  category_id?: string;
  tags?: string[];
  receipt_url?: string | null;
}

export interface ExpenseResponse {
  id: string;
  amount: number;
  description: string;
  date: string;
  category: CategoryResponse;
  tags: TagResponse[];
  receipt_url: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseListParams {
  search?: string;
  category_id?: string;
  tag?: string;
  date_from?: string;
  date_to?: string;
  amount_min?: number;
  amount_max?: number;
  sort_by?: 'date' | 'amount' | 'description';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ExpenseListResponse {
  items: ExpenseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const PERIOD_OPTIONS = ['weekly', 'monthly', 'yearly'] as const;
export type Period = typeof PERIOD_OPTIONS[number];

export interface BudgetCreate {
  name: string;
  amount: number;
  period: Period;
  category_ids: string[];
  alert_threshold?: number;
}

export interface BudgetUpdate {
  name?: string;
  amount?: number;
  period?: Period;
  category_ids?: string[];
  alert_threshold?: number;
}

export interface BudgetResponse {
  id: string;
  name: string;
  amount: number;
  period: Period;
  categories: CategoryResponse[];
  alert_threshold: number;
  spent_amount: number;
  remaining_amount: number;
  is_exceeded: boolean;
  created_at: string;
  updated_at: string;
}

export const SORT_BY_OPTIONS = ['date', 'amount', 'description'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const REPORT_PERIOD_OPTIONS = ['week', 'month', 'quarter', 'year'] as const;
export type ReportPeriod = typeof REPORT_PERIOD_OPTIONS[number];

export const EXPORT_FORMAT_OPTIONS = ['csv', 'excel', 'pdf'] as const;
export type ExportFormat = typeof EXPORT_FORMAT_OPTIONS[number];

export interface ExpenseSummaryResponse {
  total_expenses: number;
  expense_count: number;
  average_expense: number;
  period_start: string;
  period_end: string;
}

export interface CategoryBreakdownItem {
  category: CategoryResponse;
  total_amount: number;
  expense_count: number;
  percentage: number;
}

export interface CategoryBreakdownResponse {
  breakdown: CategoryBreakdownItem[];
  period_start: string;
  period_end: string;
}