export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface CourseRequest {
  title: string;
  description?: string;
  instructor_id: string;
  status?: CourseStatus;
  duration_hours?: number | null;
  price?: number | null;
}

export interface CourseResponse {
  id: string;
  title: string;
  description?: string;
  instructor_id: string;
  instructor_name: string;
  status: CourseStatus;
  duration_hours: number | null;
  price: number | null;
  module_count: number;
  lesson_count: number;
  created_at: string;
  updated_at: string;
}

export const COURSE_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];

export const SORT_BY_COURSE_OPTIONS = ['title', 'created_at', 'updated_at'] as const;
export type SortByCourse = typeof SORT_BY_COURSE_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface CourseListParams {
  search?: string;
  status?: CourseStatus;
  instructor_id?: string;
  sort_by?: SortByCourse;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface CourseListResponse {
  courses: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ModuleRequest {
  title: string;
  description?: string;
  course_id: string;
  order_index?: number;
}

export interface ModuleResponse {
  id: string;
  title: string;
  description?: string;
  course_id: string;
  course_title: string;
  order_index: number;
  lesson_count: number;
  created_at: string;
  updated_at: string;
}

export const SORT_BY_MODULE_OPTIONS = ['title', 'order_index', 'created_at'] as const;
export type SortByModule = typeof SORT_BY_MODULE_OPTIONS[number];

export interface ModuleListParams {
  course_id?: string;
  search?: string;
  sort_by?: SortByModule;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface ModuleListResponse {
  modules: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LessonRequest {
  title: string;
  content?: string;
  module_id: string;
  order_index?: number;
  duration_minutes?: number | null;
}

export interface LessonResponse {
  id: string;
  title: string;
  content?: string;
  module_id: string;
  module_title: string;
  course_title: string;
  order_index: number;
  duration_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export const SORT_BY_LESSON_OPTIONS = ['title', 'order_index', 'created_at'] as const;
export type SortByLesson = typeof SORT_BY_LESSON_OPTIONS[number];

export interface LessonListParams {
  module_id?: string;
  course_id?: string;
  search?: string;
  sort_by?: SortByLesson;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface LessonListResponse {
  lessons: LessonResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserRequest {
  name: string;
  email: string;
  role: UserRole;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export const USER_ROLE_OPTIONS = ['admin', 'instructor', 'student'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const SORT_BY_USER_OPTIONS = ['name', 'email', 'created_at'] as const;
export type SortByUser = typeof SORT_BY_USER_OPTIONS[number];

export interface UserListParams {
  search?: string;
  role?: UserRole;
  sort_by?: SortByUser;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  users: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface HealthResponse {
  status: string;
}