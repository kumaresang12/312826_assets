/**
 * TypeScript types matching backend schemas
 */

// Item status enum
export type ItemStatus = "active" | "archived" | "completed";

// User interfaces
export interface User {
  id: string;
  email: string;
  name: string | null;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  email: string;
  password: string;
  name?: string;
}

export interface UserUpdate {
  name?: string;
  email?: string;
}

// Auth interfaces
export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

// Item interfaces
export interface Item {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: ItemStatus;
  created_at: string;
  updated_at: string;
}

export interface ItemCreate {
  title: string;
  description?: string;
  status?: ItemStatus;
}

export interface ItemUpdate {
  title?: string;
  description?: string;
  status?: ItemStatus;
}

// Pagination
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

// API Response interfaces
export interface SuccessResponse {
  success: boolean;
  message?: string;
}

export interface ItemListResponse {
  success: boolean;
  data: Item[];
  meta: PaginationMeta;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}

// Auth state
export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
}
