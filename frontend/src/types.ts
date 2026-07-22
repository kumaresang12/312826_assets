export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface UserRegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

export const ROLE_OPTIONS = ['admin', 'manager', 'user'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  two_factor_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  totp_code?: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: UserResponse;
  expires_in: number;
}

export interface TwoFactorSetupResponse {
  secret: string;
  qr_code_url: string;
  backup_codes: string[];
}

export interface TwoFactorVerifyRequest {
  totp_code: string;
}

export interface ExpenseCreateRequest {
  amount: number;
  category: string;
  description?: string;
  date: string;
  merchant?: string;
  workspace_id?: string;
}

export interface ExpenseUpdateRequest {
  amount?: number;
  category?: string;
  description?: string;
  date?: string;
  merchant?: string;
}

export interface ExpenseResponse {
  id: string;
  amount: number;
  category: string;
  description: string | null;
  date: string;
  merchant: string | null;
  user_id: string;
  workspace_id: string;
  receipt_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExpenseListParams {
  category?: string;
  date_from?: string;
  date_to?: string;
  min_amount?: number;
  max_amount?: number;
  sort_by?: 'date' | 'amount' | 'category';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ExpenseListResponse {
  items: ExpenseResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export const OCR_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type OcrStatus = typeof OCR_STATUS_OPTIONS[number];

export interface ReceiptResponse {
  id: string;
  filename: string;
  file_size: number;
  content_type: string;
  s3_url: string;
  ocr_status: OcrStatus;
  ocr_data: object | null;
  expense_id: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export const OCR_RESULT_STATUS_OPTIONS = ['processing', 'completed', 'failed'] as const;
export type OcrResultStatus = typeof OCR_RESULT_STATUS_OPTIONS[number];

export interface OcrResponse {
  status: OcrResultStatus;
  extracted_data: object | null;
}

export interface CategoryCreateRequest {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
}

export interface CategoryUpdateRequest {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryListResponse {
  items: CategoryResponse[];
}

export interface WorkspaceCreateRequest {
  name: string;
  description?: string;
}

export interface WorkspaceResponse {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceListResponse {
  items: WorkspaceResponse[];
}

export interface WorkspaceMemberCreateRequest {
  email: string;
  role: Role;
}

export interface WorkspaceMemberResponse {
  id: string;
  user_id: string;
  workspace_id: string;
  role: Role;
  user: UserResponse;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMemberListResponse {
  items: WorkspaceMemberResponse[];
}