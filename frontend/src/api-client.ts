import type {
  AnalyticsSummary,
  AnalyticsTrends,
  CategoriesResponse,
  Expense,
  ExpenseCreate,
  ExpenseFilters,
  ExpenseListResponse,
  ExpenseUpdate,
  LoginRequest,
  LoginResponse,
  MarkPaidRequest,
  MarkPaidResponse,
  MessageResponse,
  RecurringExpense,
  RecurringExpenseCreate,
  RecurringExpenseListResponse,
  RecurringExpenseUpdate,
  RegisterRequest,
  RegisterResponse,
  RemindersListResponse,
  SkipResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Token management
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
  if (token) {
    localStorage.setItem("auth_token", token);
  } else {
    localStorage.removeItem("auth_token");
  }
}

export function getAuthToken(): string | null {
  if (!authToken) {
    authToken = localStorage.getItem("auth_token");
  }
  return authToken;
}

function getHeaders(includeAuth: boolean = true): HeadersInit {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (includeAuth) {
    const token = getAuthToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return headers;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  return response.json();
}

// --- Auth API ---
export async function register(data: RegisterRequest): Promise<RegisterResponse> {
  const response = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: getHeaders(false),
    body: JSON.stringify(data),
  });
  return handleResponse<RegisterResponse>(response);
}

export async function login(data: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: getHeaders(false),
    body: JSON.stringify(data),
  });
  const result = await handleResponse<LoginResponse>(response);
  setAuthToken(result.access_token);
  return result;
}

export async function logout(): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/auth/logout`, {
    method: "POST",
    headers: getHeaders(),
  });
  const result = await handleResponse<MessageResponse>(response);
  setAuthToken(null);
  return result;
}

export async function forgotPassword(email: string): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/auth/forgot-password`, {
    method: "POST",
    headers: getHeaders(false),
    body: JSON.stringify({ email }),
  });
  return handleResponse<MessageResponse>(response);
}

export async function resetPassword(
  token: string,
  password: string,
  password_confirmation: string
): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/auth/reset-password`, {
    method: "POST",
    headers: getHeaders(false),
    body: JSON.stringify({ token, password, password_confirmation }),
  });
  return handleResponse<MessageResponse>(response);
}

// --- Categories API ---
export async function getCategories(): Promise<CategoriesResponse> {
  const response = await fetch(`${BASE}/api/categories`, {
    headers: getHeaders(),
  });
  return handleResponse<CategoriesResponse>(response);
}

// --- Expenses API ---
export async function getExpenses(filters?: ExpenseFilters): Promise<ExpenseListResponse> {
  const params = new URLSearchParams();
  if (filters) {
    if (filters.date_from) params.append("date_from", filters.date_from);
    if (filters.date_to) params.append("date_to", filters.date_to);
    if (filters.category_id) params.append("category_id", filters.category_id);
    if (filters.sort_by) params.append("sort_by", filters.sort_by);
    if (filters.sort_order) params.append("sort_order", filters.sort_order);
    if (filters.page) params.append("page", filters.page.toString());
    if (filters.limit) params.append("limit", filters.limit.toString());
  }
  const url = params.toString() ? `${BASE}/api/expenses?${params}` : `${BASE}/api/expenses`;
  const response = await fetch(url, {
    headers: getHeaders(),
  });
  return handleResponse<ExpenseListResponse>(response);
}

export async function getExpense(id: string): Promise<Expense> {
  const response = await fetch(`${BASE}/api/expenses/${id}`, {
    headers: getHeaders(),
  });
  return handleResponse<Expense>(response);
}

export async function createExpense(data: ExpenseCreate): Promise<Expense> {
  const response = await fetch(`${BASE}/api/expenses`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<Expense>(response);
}

export async function updateExpense(id: string, data: ExpenseUpdate): Promise<Expense> {
  const response = await fetch(`${BASE}/api/expenses/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<Expense>(response);
}

export async function deleteExpense(id: string): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/expenses/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  return handleResponse<MessageResponse>(response);
}

// --- Recurring Expenses API ---
export async function getRecurringExpenses(): Promise<RecurringExpenseListResponse> {
  const response = await fetch(`${BASE}/api/recurring-expenses`, {
    headers: getHeaders(),
  });
  return handleResponse<RecurringExpenseListResponse>(response);
}

export async function createRecurringExpense(data: RecurringExpenseCreate): Promise<RecurringExpense> {
  const response = await fetch(`${BASE}/api/recurring-expenses`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<RecurringExpense>(response);
}

export async function updateRecurringExpense(
  id: string,
  data: RecurringExpenseUpdate
): Promise<RecurringExpense> {
  const response = await fetch(`${BASE}/api/recurring-expenses/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<RecurringExpense>(response);
}

export async function deleteRecurringExpense(id: string): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/recurring-expenses/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  return handleResponse<MessageResponse>(response);
}

export async function markRecurringAsPaid(
  id: string,
  data: MarkPaidRequest
): Promise<MarkPaidResponse> {
  const response = await fetch(`${BASE}/api/recurring-expenses/${id}/mark-paid`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<MarkPaidResponse>(response);
}

export async function skipRecurringOccurrence(id: string): Promise<SkipResponse> {
  const response = await fetch(`${BASE}/api/recurring-expenses/${id}/skip`, {
    method: "POST",
    headers: getHeaders(),
  });
  return handleResponse<SkipResponse>(response);
}

// --- Reminders API ---
export async function getReminders(): Promise<RemindersListResponse> {
  const response = await fetch(`${BASE}/api/reminders`, {
    headers: getHeaders(),
  });
  return handleResponse<RemindersListResponse>(response);
}

// --- Analytics API ---
export async function getAnalyticsSummary(period: "week" | "month" = "month"): Promise<AnalyticsSummary> {
  const response = await fetch(`${BASE}/api/analytics/summary?period=${period}`, {
    headers: getHeaders(),
  });
  return handleResponse<AnalyticsSummary>(response);
}

export async function getAnalyticsTrends(days: number = 30): Promise<AnalyticsTrends> {
  const response = await fetch(`${BASE}/api/analytics/trends?days=${days}`, {
    headers: getHeaders(),
  });
  return handleResponse<AnalyticsTrends>(response);
}
