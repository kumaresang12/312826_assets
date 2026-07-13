export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface TransactionRequest {
  date: string;
  amount: number;
  description: string;
  category_id: string;
  type: 'income' | 'expense';
}

export interface TransactionResponse {
  id: string;
  date: string;
  amount: number;
  description: string;
  category_id: string;
  category_name: string;
  type: 'income' | 'expense';
  created_at: string;
  updated_at: string;
}

export interface CategoryRequest {
  name: string;
  type: 'income' | 'expense';
  color: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  type: 'income' | 'expense';
  color: string;
  created_at: string;
  updated_at: string;
}

export interface MonthlySummaryResponse {
  month: string;
  total_income: number;
  total_expenses: number;
  net_income: number;
  income_count: number;
  expense_count: number;
}

export interface MonthlyChartData {
  month: string;
  income: number;
  expenses: number;
}

export interface TransactionListParams {
  month?: string;
  type?: 'income' | 'expense';
  category?: string;
  page?: number;
  page_size?: number;
}

export interface TransactionListResponse {
  transactions: TransactionResponse[];
  total_count: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CategoryListParams {
  type?: 'income' | 'expense';
}

export interface CategoryListResponse {
  categories: CategoryResponse[];
}

export interface ChartDataResponse {
  months: MonthlyChartData[];
}

export const TRANSACTION_TYPE_OPTIONS = ['income', 'expense'] as const;
export type TransactionType = typeof TRANSACTION_TYPE_OPTIONS[number];

export const CATEGORY_TYPE_OPTIONS = ['income', 'expense'] as const;
export type CategoryType = typeof CATEGORY_TYPE_OPTIONS[number];