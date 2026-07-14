export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface UserRequest {
  name: string;
  email: string;
  learning_goals?: string;
  preferences?: Record<string, unknown>;
  status?: UserStatus;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  learning_goals?: string;
  preferences?: Record<string, unknown>;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}

export interface CourseRequest {
  title: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  price: number;
  duration_hours: number;
  prerequisites?: string;
  status?: CourseStatus;
}

export interface CourseResponse {
  id: string;
  title: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  price: number;
  duration_hours: number;
  prerequisites?: string;
  status: CourseStatus;
  enrollment_count: number;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentRequest {
  user_id: string;
  course_id: string;
}

export interface EnrollmentUpdateRequest {
  status?: EnrollmentStatus;
  progress?: number;
}

export interface EnrollmentResponse {
  id: string;
  user_id: string;
  course_id: string;
  status: EnrollmentStatus;
  progress: number;
  enrolled_at: string;
  completed_at: string | null;
  course: CourseResponse;
  user: UserResponse;
}

export interface WishlistItemRequest {
  user_id: string;
  course_id: string;
}

export interface WishlistItemResponse {
  id: string;
  user_id: string;
  course_id: string;
  added_at: string;
  course: CourseResponse;
}

export interface MessageResponse {
  id: string;
  user_id: string;
  type: MessageType;
  title: string;
  content: string;
  read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface UsersListResponse {
  users: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CoursesListResponse {
  courses: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EnrollmentsListResponse {
  enrollments: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface WishlistListResponse {
  items: WishlistItemResponse[];
  total: number;
}

export interface MessagesListResponse {
  messages: MessageResponse[];
  total: number;
  unread_count: number;
}

export interface UsersListParams {
  search?: string;
  status?: UserStatus;
  sort_by?: 'name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CoursesListParams {
  search?: string;
  category?: CourseCategory;
  level?: CourseLevel;
  status?: CourseStatus;
  sort_by?: 'title' | 'price' | 'duration' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EnrollmentsListParams {
  user_id?: string;
  status?: EnrollmentStatus;
  sort_by?: 'enrolled_at' | 'progress';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface WishlistListParams {
  user_id: string;
  page?: number;
  page_size?: number;
}

export interface MessagesListParams {
  user_id: string;
  type?: MessageType;
  read?: boolean;
  page?: number;
  page_size?: number;
}

export const USER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];

export const COURSE_CATEGORY_OPTIONS = ['technology', 'business', 'design', 'data', 'marketing'] as const;
export type CourseCategory = typeof COURSE_CATEGORY_OPTIONS[number];

export const COURSE_LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;
export type CourseLevel = typeof COURSE_LEVEL_OPTIONS[number];

export const COURSE_STATUS_OPTIONS = ['active', 'draft', 'archived'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];

export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'completed', 'dropped', 'in_progress'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export const MESSAGE_TYPE_OPTIONS = ['notification', 'system', 'course_update'] as const;
export type MessageType = typeof MESSAGE_TYPE_OPTIONS[number];