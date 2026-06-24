export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface MessageResponse {
  message: string;
}
export interface UserRegisterRequest {
  email: string;
  password: string;
  full_name: string;
  phone: string | null;
  student_id: string;
}
export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  student_id: string;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}
export interface VerifyEmailRequest {
  token: string;
}
export interface VerifyEmailResponse {
  message: string;
  email_verified: boolean;
}
export interface ResendVerificationRequest {
  email: string;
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
export interface ForgotPasswordRequest {
  email: string;
}
export interface ResetPasswordRequest {
  token: string;
  new_password: string;
}
export interface UserProfileResponse {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  student_id: string;
  email_verified: boolean;
  onboarding_completed: boolean;
  onboarding_progress: number;
  created_at: string;
  updated_at: string;
}
export interface UpdateProfileRequest {
  full_name?: string;
  phone?: string | null;
}
export const CATEGORY_OPTIONS = ['account', 'verification', 'profile', 'orientation'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export interface OnboardingTaskResponse {
  id: string;
  title: string;
  description: string;
  category: Category;
  is_completed: boolean;
  completed_at: string | null;
  order: number;
}
export interface OnboardingChecklistResponse {
  progress_percentage: number;
  completed_count: number;
  total_count: number;
  tasks: OnboardingTaskResponse[];
}
export const NOTIFICATION_STATUS_OPTIONS = ['unread', 'read', 'all'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['info', 'success', 'warning', 'action_required'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  action_url: string | null;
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
  status?: NotificationStatus;
  page?: number;
  page_size?: number;
}