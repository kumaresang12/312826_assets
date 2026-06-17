export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}
export const USER_ROLE_OPTIONS = ['admin', 'user', 'viewer'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export interface UserCreate {
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string | null;
}
export interface UserUpdate {
  full_name?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_url?: string | null;
}
export interface UserListResponse {
  items: User[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  sort_by?: 'created_at' | 'full_name' | 'email';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Document {
  id: string;
  title: string;
  description: string | null;
  file_name: string;
  file_url: string;
  file_size: number;
  file_type: string;
  category: DocumentCategory;
  status: DocumentStatus;
  uploaded_by: string;
  uploader_name: string;
  created_at: string;
  updated_at: string;
}
export const DOCUMENT_CATEGORY_OPTIONS = ['report', 'contract', 'invoice', 'policy', 'other'] as const;
export type DocumentCategory = typeof DOCUMENT_CATEGORY_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['draft', 'pending_review', 'approved', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export interface DocumentCreate {
  title: string;
  description?: string | null;
  file_name: string;
  file_url: string;
  file_size: number;
  file_type: string;
  category: DocumentCategory;
  uploaded_by: string;
}
export interface DocumentUpdate {
  title?: string;
  description?: string | null;
  category?: DocumentCategory;
  status?: DocumentStatus;
}
export interface DocumentListResponse {
  items: Document[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentListParams {
  search?: string;
  category?: DocumentCategory;
  status?: DocumentStatus;
  uploaded_by?: string;
  sort_by?: 'created_at' | 'title' | 'file_size';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  reference_id: string | null;
  reference_type: 'document' | 'user' | null;
  created_at: string;
  updated_at: string;
}
export const NOTIFICATION_TYPE_OPTIONS = ['document_uploaded', 'document_approved', 'document_rejected', 'user_registered', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface NotificationCreate {
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  reference_id?: string | null;
  reference_type?: 'document' | 'user' | null;
}
export interface NotificationUpdate {
  is_read?: boolean;
}
export interface NotificationListResponse {
  items: Notification[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface NotificationListParams {
  user_id?: string;
  is_read?: boolean;
  type?: NotificationType;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_users: number;
  active_users: number;
  pending_users: number;
  total_documents: number;
  documents_pending_review: number;
  documents_approved: number;
  documents_rejected: number;
  unread_notifications: number;
}
export interface HealthCheck {
  status: string;
  timestamp: string;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}