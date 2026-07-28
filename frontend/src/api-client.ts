/**
 * API client for backend communication
 */

import type {
  Item,
  ItemCreate,
  ItemListResponse,
  ItemStatus,
  ItemUpdate,
  LoginRequest,
  SuccessResponse,
  TokenResponse,
  User,
  UserCreate,
  UserUpdate,
} from "./types";

// Base URL from Vite environment
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Token storage keys
const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";

/**
 * Get stored access token
 */
export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

/**
 * Get stored refresh token
 */
export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

/**
 * Store tokens in localStorage
 */
export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

/**
 * Clear stored tokens
 */
export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

/**
 * Make authenticated API request
 */
async function fetchWithAuth<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAccessToken();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    // Try to parse error message
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const errorData = await response.json();
      errorMessage = errorData.detail || errorData.message || errorMessage;
    } catch {
      // Ignore JSON parse error
    }

    // Handle 401 - token expired
    if (response.status === 401) {
      // Try to refresh token
      const refreshToken = getRefreshToken();
      if (refreshToken && !url.includes("/auth/refresh")) {
        try {
          const newTokens = await refreshAccessToken({ refresh_token: refreshToken });
          setTokens(newTokens.access_token, newTokens.refresh_token);
          // Retry original request with new token
          return fetchWithAuth<T>(url, options);
        } catch {
          clearTokens();
          throw new Error("Session expired. Please login again.");
        }
      }
      clearTokens();
    }

    throw new Error(errorMessage);
  }

  return response.json();
}

// ============== Auth API ==============

/**
 * Register a new user
 */
export async function register(data: UserCreate): Promise<TokenResponse> {
  const response = await fetch(`${BASE}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    let errorMessage = "Registration failed";
    try {
      const errorData = await response.json();
      errorMessage = errorData.detail || errorMessage;
    } catch {
      // Ignore JSON parse error
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

/**
 * Login with email and password
 */
export async function login(data: LoginRequest): Promise<TokenResponse> {
  const response = await fetch(`${BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    let errorMessage = "Invalid email or password";
    try {
      const errorData = await response.json();
      errorMessage = errorData.detail || errorMessage;
    } catch {
      // Ignore JSON parse error
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

/**
 * Logout and invalidate tokens
 */
export async function logout(): Promise<SuccessResponse> {
  const refreshToken = getRefreshToken();
  const result = await fetchWithAuth<SuccessResponse>("/api/v1/auth/logout", {
    method: "POST",
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  clearTokens();
  return result;
}

/**
 * Refresh access token
 */
export async function refreshAccessToken(data: { refresh_token: string }): Promise<TokenResponse> {
  const response = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Token refresh failed");
  }

  return response.json();
}

// ============== User API ==============

/**
 * Get current user profile
 */
export async function getProfile(): Promise<User> {
  return fetchWithAuth<User>("/api/v1/users/me");
}

/**
 * Update current user profile
 */
export async function updateProfile(data: UserUpdate): Promise<User> {
  return fetchWithAuth<User>("/api/v1/users/me", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

/**
 * Delete current user account
 */
export async function deleteAccount(): Promise<SuccessResponse> {
  const result = await fetchWithAuth<SuccessResponse>("/api/v1/users/me", {
    method: "DELETE",
  });
  clearTokens();
  return result;
}

// ============== Items API ==============

export interface ListItemsParams {
  page?: number;
  limit?: number;
  status?: ItemStatus;
  search?: string;
}

/**
 * List user's items with pagination and filtering
 */
export async function listItems(params: ListItemsParams = {}): Promise<ItemListResponse> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());
  if (params.status) searchParams.set("status", params.status);
  if (params.search) searchParams.set("search", params.search);

  const queryString = searchParams.toString();
  const url = `/api/v1/items${queryString ? `?${queryString}` : ""}`;

  return fetchWithAuth<ItemListResponse>(url);
}

/**
 * Create a new item
 */
export async function createItem(data: ItemCreate): Promise<Item> {
  return fetchWithAuth<Item>("/api/v1/items", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/**
 * Get a single item by ID
 */
export async function getItem(id: string): Promise<Item> {
  return fetchWithAuth<Item>(`/api/v1/items/${id}`);
}

/**
 * Update an item
 */
export async function updateItem(id: string, data: ItemUpdate): Promise<Item> {
  return fetchWithAuth<Item>(`/api/v1/items/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

/**
 * Delete an item
 */
export async function deleteItem(id: string): Promise<SuccessResponse> {
  return fetchWithAuth<SuccessResponse>(`/api/v1/items/${id}`, {
    method: "DELETE",
  });
}
