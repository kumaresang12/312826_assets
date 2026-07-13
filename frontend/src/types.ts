export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface Currency {
  code: string;
  name: string;
  symbol: string;
}

export interface ExchangeRate {
  base: string;
  target: string;
  rate: number;
  updated_at: string;
}

export interface ConversionRequest {
  amount: number;
  from_currency: string;
  to_currency: string;
}

export interface ConversionResponse {
  original_amount: number;
  converted_amount: number;
  from_currency: string;
  to_currency: string;
  rate: number;
  converted_at: string;
}

export const TRIP_STATUS_OPTIONS = ['upcoming', 'active', 'completed'] as const;
export type TripStatus = typeof TRIP_STATUS_OPTIONS[number];

export interface Trip {
  id: string;
  name: string;
  destination: string;
  start_date: string;
  end_date: string;
  base_currency: string;
  status: TripStatus;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface TripCreateRequest {
  name: string;
  destination: string;
  start_date: string;
  end_date: string;
  base_currency: string;
  description?: string | null;
}

export interface TripUpdateRequest {
  name?: string;
  destination?: string;
  start_date?: string;
  end_date?: string;
  base_currency?: string;
  status?: TripStatus;
  description?: string | null;
}

export const EXPENSE_CATEGORY_OPTIONS = ['accommodation', 'food', 'transport', 'activities', 'shopping', 'other'] as const;
export type ExpenseCategory = typeof EXPENSE_CATEGORY_OPTIONS[number];

export interface Expense {
  id: string;
  trip_id: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  description: string;
  date: string;
  receipt_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExpenseCreateRequest {
  trip_id: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  description: string;
  date: string;
  receipt_url?: string | null;
  notes?: string | null;
}

export interface ExpenseUpdateRequest {
  amount?: number;
  currency?: string;
  category?: ExpenseCategory;
  description?: string;
  date?: string;
  receipt_url?: string | null;
  notes?: string | null;
}

export interface Budget {
  id: string;
  trip_id: string;
  category: ExpenseCategory;
  amount: number;
  currency: string;
  spent_amount: number;
  created_at: string;
  updated_at: string;
}

export interface BudgetCreateRequest {
  trip_id: string;
  category: ExpenseCategory;
  amount: number;
  currency: string;
}

export interface BudgetUpdateRequest {
  amount?: number;
  currency?: string;
}

export interface TripListParams {
  status?: string;
  page?: number;
  page_size?: number;
}

export interface TripListResponse {
  data: Trip[];
  total: number;
  page: number;
  page_size: number;
}

export interface ExpenseListParams {
  trip_id?: string;
  category?: string;
  currency?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface ExpenseListResponse {
  data: Expense[];
  total: number;
  page: number;
  page_size: number;
}

export interface ExchangeRateParams {
  base?: string;
  target?: string;
}