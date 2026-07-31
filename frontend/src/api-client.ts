// API client for Daily Expense Tracker

import type {
  AuthResponse,
  BalancesResponse,
  CategoryCreate,
  CategoryListResponse,
  CategoryResponse,
  CategoryUpdate,
  ExpenseCreate,
  ExpenseFilters,
  ExpenseListResponse,
  ExpenseResponse,
  ExpenseUpdate,
  GroupCreate,
  GroupInvite,
  GroupJoin,
  GroupListResponse,
  GroupResponse,
  GroupUpdate,
  MessageResponse,
  SettlementCreate,
  SettlementListResponse,
  SettlementResponse,
  UserLogin,
  UserRegister,
  UserResponse,
  UserUpdate,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Token management
export function getAccessToken(): string | null {
  return localStorage.getItem("access_token");
}

export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem("access_token", accessToken);
  localStorage.setItem("refresh_token", refreshToken);
}

export function clearTokens(): void {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

function getAuthHeaders(): Record<string, string> {
  const token = getAccessToken();
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...getAuthHeaders(),
    ...(options.headers as Record<string, string> || {}),
  };

  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail?.message || error.detail || "Request failed");
  }

  return response.json();
}

// Auth API
export async function register(data: UserRegister): Promise<AuthResponse> {
  const response = await request<AuthResponse>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
  setTokens(response.access_token, response.refresh_token);
  return response;
}

export async function login(data: UserLogin): Promise<AuthResponse> {
  const response = await request<AuthResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
  setTokens(response.access_token, response.refresh_token);
  return response;
}

export async function logout(): Promise<MessageResponse> {
  const response = await request<MessageResponse>("/api/v1/auth/logout", {
    method: "POST",
  });
  clearTokens();
  return response;
}

// User API
export async function getCurrentUser(): Promise<UserResponse> {
  return request<UserResponse>("/api/v1/users/me");
}

export async function updateCurrentUser(data: UserUpdate): Promise<UserResponse> {
  return request<UserResponse>("/api/v1/users/me", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// Category API
export async function getCategories(): Promise<CategoryListResponse> {
  return request<CategoryListResponse>("/api/v1/categories");
}

export async function createCategory(data: CategoryCreate): Promise<CategoryResponse> {
  return request<CategoryResponse>("/api/v1/categories", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCategory(id: string, data: CategoryUpdate): Promise<CategoryResponse> {
  return request<CategoryResponse>(`/api/v1/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(id: string): Promise<MessageResponse> {
  return request<MessageResponse>(`/api/v1/categories/${id}`, {
    method: "DELETE",
  });
}

// Expense API
export async function getExpenses(filters?: ExpenseFilters): Promise<ExpenseListResponse> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, String(value));
      }
    });
  }
  const query = params.toString();
  return request<ExpenseListResponse>(`/api/v1/expenses${query ? `?${query}` : ""}`);
}

export async function getExpense(id: string): Promise<ExpenseResponse> {
  return request<ExpenseResponse>(`/api/v1/expenses/${id}`);
}

export async function createExpense(data: ExpenseCreate): Promise<ExpenseResponse> {
  return request<ExpenseResponse>("/api/v1/expenses", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateExpense(id: string, data: ExpenseUpdate): Promise<ExpenseResponse> {
  return request<ExpenseResponse>(`/api/v1/expenses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteExpense(id: string): Promise<MessageResponse> {
  return request<MessageResponse>(`/api/v1/expenses/${id}`, {
    method: "DELETE",
  });
}

// Group API
export async function getGroups(): Promise<GroupListResponse> {
  return request<GroupListResponse>("/api/v1/groups");
}

export async function getGroup(id: string): Promise<GroupResponse> {
  return request<GroupResponse>(`/api/v1/groups/${id}`);
}

export async function createGroup(data: GroupCreate): Promise<GroupResponse> {
  return request<GroupResponse>("/api/v1/groups", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateGroup(id: string, data: GroupUpdate): Promise<GroupResponse> {
  return request<GroupResponse>(`/api/v1/groups/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteGroup(id: string): Promise<MessageResponse> {
  return request<MessageResponse>(`/api/v1/groups/${id}`, {
    method: "DELETE",
  });
}

export async function joinGroup(groupId: string, data: GroupJoin): Promise<GroupResponse> {
  return request<GroupResponse>(`/api/v1/groups/${groupId}/join`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function inviteToGroup(groupId: string, data: GroupInvite): Promise<MessageResponse> {
  return request<MessageResponse>(`/api/v1/groups/${groupId}/invite`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function removeMember(groupId: string, memberId: string): Promise<MessageResponse> {
  return request<MessageResponse>(`/api/v1/groups/${groupId}/members/${memberId}`, {
    method: "DELETE",
  });
}

export async function getGroupBalances(groupId: string): Promise<BalancesResponse> {
  return request<BalancesResponse>(`/api/v1/groups/${groupId}/balances`);
}

export async function getGroupSettlements(groupId: string): Promise<SettlementListResponse> {
  return request<SettlementListResponse>(`/api/v1/groups/${groupId}/settlements`);
}

export async function createSettlement(groupId: string, data: SettlementCreate): Promise<SettlementResponse> {
  return request<SettlementResponse>(`/api/v1/groups/${groupId}/settlements`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}
