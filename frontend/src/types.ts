// Enums as string literal unions
export type UserRole = 'employee' | 'manager' | 'hr_admin';
export type UserStatus = 'active' | 'inactive';
export type CourseDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type CourseStatus = 'active' | 'archived';
export type EnrollmentStatus = 'not_started' | 'in_progress' | 'completed' | 'overdue';
export type AssignmentStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';
export type LessonType = 'video' | 'document' | 'quiz';
export type CertificationStatus = 'valid' | 'expiring_soon' | 'expired';
export type TargetType = 'role' | 'department';
export type OverdueFrequency = 'daily' | 'every_3_days' | 'weekly';
export type InstructorStatus = 'active' | 'inactive';

// Department
export interface Department {
  id: string;
  name: string;
}

// User
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department_id: string;
  department_name: string;
  avatar_url: string | null;
  status: UserStatus;
}

export interface UserLogin {
  email: string;
  password: string;
  role: UserRole;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}

// Category
export interface Category {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface CategoryWithCount extends Category {
  course_count: number;
}

export interface CategoryCreate {
  name: string;
  color: string;
}

export interface CategoryUpdate {
  name?: string;
  color?: string;
}

// Instructor
export interface Instructor {
  id: string;
  name: string;
  email: string;
  bio: string | null;
  avatar_url: string | null;
  status: InstructorStatus;
}

export interface InstructorWithCourseCount extends Instructor {
  course_count: number;
}

export interface InstructorCreate {
  name: string;
  email: string;
  bio?: string;
  avatar_url?: string;
  status?: InstructorStatus;
}

export interface InstructorUpdate {
  name?: string;
  email?: string;
  bio?: string;
  avatar_url?: string;
  status?: InstructorStatus;
}

// Lesson
export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  type: LessonType;
  duration_minutes: number;
  content_url: string | null;
  order_index: number;
  created_at: string;
}

export interface LessonWithProgress extends Lesson {
  is_completed: boolean;
  completed_at: string | null;
}

// Module
export interface Module {
  id: string;
  course_id: string;
  title: string;
  order_index: number;
  created_at: string;
}

export interface ModuleWithLessons extends Module {
  lessons: Lesson[];
}

export interface ModuleWithProgress extends Module {
  lessons: LessonWithProgress[];
  completed_count: number;
  total_count: number;
}

// Course
export interface CourseSummary {
  id: string;
  title: string;
  description: string;
  category_id: string;
  category_name: string;
  category_color: string;
  instructor_id: string;
  instructor_name: string;
  duration_minutes: number;
  difficulty: CourseDifficulty;
  thumbnail_url: string | null;
  status: CourseStatus;
  enrolled_count: number;
  is_enrolled: boolean;
}

export interface CourseDetail extends CourseSummary {
  banner_url: string | null;
  learning_objectives: string[];
  prerequisites: string[];
  target_audience: string[];
  created_at: string;
  updated_at: string;
}

export interface CourseWithCurriculum extends CourseDetail {
  modules: ModuleWithLessons[];
}

export interface CourseWithProgress extends CourseDetail {
  modules: ModuleWithProgress[];
  progress_percent: number;
  completed_lessons: number;
  total_lessons: number;
}

export interface CourseStatusUpdate {
  status: CourseStatus;
}

// Enrollment
export interface Enrollment {
  id: string;
  course_id: string;
  user_id: string;
  due_date: string | null;
  enrolled_at: string;
  completed_at: string | null;
  status: EnrollmentStatus;
  progress_percent: number;
}

export interface EnrollmentWithCourse extends Enrollment {
  course_title: string;
  course_thumbnail: string | null;
  course_category: string;
  course_category_color: string;
  course_duration: number;
  total_lessons: number;
  completed_lessons: number;
}

export interface EnrolleeInfo {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  department_name: string;
  enrolled_at: string;
  progress_percent: number;
  status: EnrollmentStatus;
}

// Lesson Progress
export interface LessonCompleteResponse {
  lesson_id: string;
  is_completed: boolean;
  completed_at: string;
  course_progress_percent: number;
}

// Assignment
export interface Assignment {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  department_name: string;
  course_id: string;
  course_title: string;
  assigned_by_id: string;
  assigned_by_name: string;
  due_date: string;
  note: string | null;
  status: AssignmentStatus;
  assigned_at: string;
}

export interface AssignmentCreate {
  employee_ids: string[];
  course_id: string;
  due_date: string;
  note?: string;
}

export interface AssignmentBulkResponse {
  created_count: number;
  assignment_ids: string[];
}

// Certification
export interface Certification {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  department_name: string;
  course_id: string;
  course_title: string;
  certificate_number: string;
  issued_at: string;
  expires_at: string | null;
  status: CertificationStatus;
  pdf_url: string | null;
}

// Activity
export interface ActivityLog {
  id: string;
  user_id: string;
  user_name: string;
  action: string;
  course_id: string | null;
  course_title: string | null;
  timestamp: string;
}

// Dashboard
export interface KPIMetrics {
  total_courses: number;
  enrolled_employees: number;
  completed_this_month: number;
  overdue_trainings: number;
}

export interface PendingCourse {
  id: string;
  course_id: string;
  course_title: string;
  due_date: string;
  days_remaining: number;
  progress_percent: number;
}

export interface DepartmentCompletion {
  department_id: string;
  department_name: string;
  completion_rate: number;
  total_enrollments: number;
  completed_enrollments: number;
}

export interface UpcomingDeadline {
  id: string;
  user_id: string;
  user_name: string;
  course_id: string;
  course_title: string;
  due_date: string;
  status: EnrollmentStatus;
}

// Mandatory Course
export interface MandatoryCourse {
  id: string;
  course_id: string;
  course_title: string;
  target_type: TargetType;
  target_id: string;
  target_name: string;
  auto_assign: boolean;
}

export interface MandatoryCourseCreate {
  course_id: string;
  target_type: TargetType;
  target_id: string;
  auto_assign: boolean;
}

export interface MandatoryCoursesConfig {
  by_role: Record<string, MandatoryCourse[]>;
  by_department: Record<string, MandatoryCourse[]>;
}

// Reminder Settings
export interface ReminderSettings {
  id: string;
  enabled: boolean;
  first_reminder_days: number;
  second_reminder_days: number;
  final_reminder_days: number;
  overdue_frequency: OverdueFrequency;
}

export interface ReminderSettingsUpdate {
  enabled?: boolean;
  first_reminder_days?: number;
  second_reminder_days?: number;
  final_reminder_days?: number;
  overdue_frequency?: OverdueFrequency;
}

// Employee Selection
export interface Employee {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  department_id: string;
  department_name: string;
  role: UserRole;
}

// Pagination
export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  errors?: { code: string; field?: string; message: string }[];
}

// Filter types
export interface CourseFilters {
  search?: string;
  category_id?: string;
  duration_range?: string;
  difficulty?: string;
  status?: string;
  page?: number;
  per_page?: number;
}

export interface MyLearningFilters {
  status?: string;
  page?: number;
  per_page?: number;
}

export interface AssignmentFilters {
  search?: string;
  course_id?: string;
  status?: string;
  page?: number;
  per_page?: number;
}

export interface CertificationFilters {
  course_id?: string;
  department_id?: string;
  status?: string;
  page?: number;
  per_page?: number;
}
