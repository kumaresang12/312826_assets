export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface MemberRegistrationRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
  address?: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}
export const MEMBERSHIP_STATUS_OPTIONS = ['active', 'suspended', 'expired'] as const;
export type MembershipStatus = typeof MEMBERSHIP_STATUS_OPTIONS[number];
export interface MemberResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  address: string | null;
  member_number: string;
  membership_status: MembershipStatus;
  created_at: string;
  updated_at: string;
}
export interface MemberUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  address?: string;
}
export interface AuthResponse {
  member: MemberResponse;
  token: string;
}
export const BORROWING_STATUS_OPTIONS = ['active', 'returned', 'overdue'] as const;
export type BorrowingStatus = typeof BORROWING_STATUS_OPTIONS[number];
export const BORROWING_SORT_OPTIONS = ['borrowed_at', 'due_date', 'book_title'] as const;
export type BorrowingSortBy = typeof BORROWING_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface BorrowingResponse {
  id: string;
  member_id: string;
  book_title: string;
  book_author: string;
  book_isbn: string;
  borrowed_at: string;
  due_date: string;
  returned_at: string | null;
  status: BorrowingStatus;
  renewal_count: number;
  created_at: string;
  updated_at: string;
}
export interface BorrowingListResponse {
  items: BorrowingResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface BorrowingListParams {
  status?: BorrowingStatus;
  sort_by?: BorrowingSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export const NOTIFICATION_TYPE_OPTIONS = ['due_reminder', 'overdue_alert', 'system', 'renewal_success'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface NotificationResponse {
  id: string;
  member_id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
  unread_count: number;
}
export interface NotificationListParams {
  is_read?: boolean;
  page?: number;
  page_size?: number;
}