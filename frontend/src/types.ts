export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface UserRegistrationRequest {
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserResponse {
  id: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseCreateRequest {
  category_id: string;
  amount: number;
  date: string;
  description: string;
}

export interface ExpenseUpdateRequest {
  category_id?: string;
  amount?: number;
  date?: string;
  description?: string;
}

export interface ExpenseResponse {
  id: string;
  user_id: string;
  category_id: string;
  category_name: string;
  category_color: string;
  amount: number;
  date: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseListParams {
  page?: number;
  page_size?: number;
  category_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  sort_by?: 'date' | 'amount' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface ExpenseListResponse {
  data: ExpenseResponse[];
  pagination: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
}

export interface CategoryCreateRequest {
  name: string;
  color: string;
  icon: string;
}

export interface CategoryUpdateRequest {
  name?: string;
  color?: string;
  icon?: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  color: string;
  icon: string;
  is_default: boolean;
  user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryListResponse {
  data: CategoryResponse[];
}

export interface DashboardSummaryParams {
  date_from?: string;
  date_to?: string;
}

export interface DashboardSummaryResponse {
  total_spent: number;
  expense_count: number;
  top_categories: Array<{
    category_name: string;
    category_color: string;
    total_amount: number;
    expense_count: number;
  }>;
  recent_expenses: ExpenseResponse[];
}

export const SORT_BY_OPTIONS = ['date', 'amount', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];