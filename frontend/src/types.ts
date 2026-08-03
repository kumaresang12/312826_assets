// --- Auth Types ---
export type UserStatus = "pending_verification" | "active" | "suspended";

export interface User {
  id: string;
  email: string;
  status: UserStatus;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  expires_at: string;
  user: User;
}

export interface RegisterRequest {
  email: string;
  password: string;
  password_confirmation: string;
}

export interface RegisterResponse {
  user_id: string;
  email: string;
  status: UserStatus;
}

export interface MessageResponse {
  message: string;
}

// --- Category Types ---
export interface Category {
  id: string;
  name: string;
  color: string;
  is_default: boolean;
  expense_count_this_month: number;
}

export interface CategoriesResponse {
  data: Category[];
}

// --- Expense Types ---
export interface Expense {
  id: string;
  amount: string;
  category_id: string;
  category_name: string;
  date: string;
  note: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface ExpenseCreate {
  amount: number;
  category_id: string;
  date: string;
  note?: string;
}

export interface ExpenseUpdate {
  amount?: number;
  category_id?: string;
  date?: string;
  note?: string;
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ExpenseListResponse {
  data: Expense[];
  pagination: PaginationInfo;
}

export interface ExpenseFilters {
  date_from?: string;
  date_to?: string;
  category_id?: string;
  sort_by?: "date" | "amount";
  sort_order?: "asc" | "desc";
  page?: number;
  limit?: number;
}

// --- Recurring Expense Types ---
export type RecurrenceType = "daily" | "weekly" | "monthly";

export interface RecurringExpense {
  id: string;
  name: string;
  amount: string;
  category_id: string;
  category_name: string;
  recurrence_type: RecurrenceType;
  day_of_week: number | null;
  day_of_month: number | null;
  start_date: string;
  end_date: string | null;
  next_occurrence_date: string;
  note: string | null;
  is_active: boolean;
  upcoming_occurrences: string[];
}

export interface RecurringExpenseCreate {
  name: string;
  amount: number;
  category_id: string;
  recurrence_type: RecurrenceType;
  day_of_week?: number;
  day_of_month?: number;
  start_date: string;
  end_date?: string;
  note?: string;
}

export interface RecurringExpenseUpdate {
  name?: string;
  amount?: number;
  category_id?: string;
  recurrence_type?: RecurrenceType;
  day_of_week?: number;
  day_of_month?: number;
  end_date?: string;
  note?: string;
  is_active?: boolean;
}

export interface RecurringExpenseListResponse {
  data: RecurringExpense[];
}

export interface MarkPaidRequest {
  occurrence_date: string;
}

export interface MarkPaidResponse {
  expense: Expense;
  recurring_expense: RecurringExpense;
}

export interface SkipResponse {
  id: string;
  next_occurrence_date: string;
}

// --- Reminder Types ---
export interface Reminder {
  recurring_expense_id: string;
  name: string;
  amount: string;
  category_name: string;
  due_date: string;
  is_overdue: boolean;
  days_until_due: number;
}

export interface RemindersListResponse {
  data: Reminder[];
}

// --- Analytics Types ---
export interface CategoryBreakdown {
  category_id: string;
  category_name: string;
  total: string;
  percentage: number;
}

export interface PeriodComparison {
  previous_period_total: string;
  change_percentage: number;
}

export interface AnalyticsSummary {
  total_spent: string;
  expense_count: number;
  daily_average: string;
  category_breakdown: CategoryBreakdown[];
  comparison: PeriodComparison;
}

export interface DailyTotal {
  date: string;
  total: string;
}

export interface AnalyticsTrends {
  daily_totals: DailyTotal[];
  weekly_change_percentage: number;
  monthly_change_percentage: number;
}

// --- Auth Context ---
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}
