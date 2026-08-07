export const ROLE_OPTIONS = ['Employee', 'Manager', 'Admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const STATUS_OPTIONS = ['Draft', 'Pending Approval', 'Approved', 'Rejected', 'Paid'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const SORT_BY_OPTIONS = ['expense_date', 'amount', 'created_at', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export const CONTENT_TYPE_OPTIONS = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export type ContentType = typeof CONTENT_TYPE_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserResponse;
}
export interface UserCreateRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: Role;
  manager_id: string | null;
}
export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  role?: Role;
  manager_id?: string | null;
  is_active?: boolean;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: Role;
  manager_id: string | null;
  manager_name: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserListParams {
  role?: Role;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface CategoryCreateRequest {
  name: string;
  description?: string | null;
  is_active?: boolean;
}
export interface CategoryUpdateRequest {
  name?: string;
  description?: string | null;
  is_active?: boolean;
}
export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  expense_count: number;
  created_at: string;
  updated_at: string;
}
export interface CategoryListResponse {
  items: CategoryResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CategoryListParams {
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface CategoryAnalyticsResponse {
  category_id: string;
  category_name: string;
  total_expenses: number;
  total_amount: number;
  approved_count: number;
  rejected_count: number;
  pending_count: number;
  average_amount: number;
}
export interface ExpenseCreateRequest {
  expense_date: string;
  category_id: string;
  amount: number;
  description: string;
  business_purpose: string;
  receipt_url?: string | null;
  receipt_filename?: string | null;
  is_draft?: boolean;
}
export interface ExpenseUpdateRequest {
  expense_date?: string;
  category_id?: string;
  amount?: number;
  description?: string;
  business_purpose?: string;
  receipt_url?: string | null;
  receipt_filename?: string | null;
}
export interface ExpenseResponse {
  id: string;
  expense_number: string;
  expense_date: string;
  category_id: string;
  category_name: string;
  amount: number;
  description: string;
  business_purpose: string;
  receipt_url: string | null;
  receipt_filename: string | null;
  status: Status;
  submitter_id: string;
  submitter_name: string;
  reviewer_id: string | null;
  reviewer_name: string | null;
  reviewer_comment: string | null;
  rejection_reason: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExpenseListResponse {
  items: ExpenseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ExpenseListParams {
  status?: Status;
  category_id?: string;
  date_from?: string;
  date_to?: string;
  submitter_id?: string;
  search?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface ApprovalRequest {
  comment?: string | null;
}
export interface RejectionRequest {
  rejection_reason: string;
}
export interface PresignedUrlRequest {
  filename: string;
  content_type: ContentType;
}
export interface PresignedUrlResponse {
  upload_url: string;
  file_key: string;
  expires_in: number;
}