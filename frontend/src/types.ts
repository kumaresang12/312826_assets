export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  student_id?: string;
}

export interface EmailVerifyRequest {
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  student_id: string | null;
  email_verified: boolean;
  profile_complete?: boolean;
  created_at: string;
  updated_at: string;
}

export const ENROLLMENT_STATUS_OPTIONS = ['full_time', 'part_time', 'not_enrolled'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export const PRIVACY_SETTING_OPTIONS = ['public', 'instructors_only', 'private'] as const;
export type PrivacySetting = typeof PRIVACY_SETTING_OPTIONS[number];

export interface UserProfile {
  id: string;
  user_id: string;
  phone: string | null;
  date_of_birth: string | null;
  pronouns: string | null;
  program: string | null;
  major: string | null;
  graduation_date: string | null;
  enrollment_status: EnrollmentStatus | null;
  profile_photo_url: string | null;
  privacy_setting: PrivacySetting;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateProfileRequest {
  phone?: string | null;
  date_of_birth?: string | null;
  pronouns?: string | null;
  program?: string | null;
  major?: string | null;
  graduation_date?: string | null;
  enrollment_status?: EnrollmentStatus | null;
  profile_photo_url?: string | null;
  privacy_setting?: PrivacySetting;
  bio?: string | null;
}

export const LANGUAGE_OPTIONS = ['en', 'es', 'fr', 'de', 'zh'] as const;
export type Language = typeof LANGUAGE_OPTIONS[number];

export const THEME_OPTIONS = ['light', 'dark', 'auto'] as const;
export type Theme = typeof THEME_OPTIONS[number];

export interface UserPreferences {
  id: string;
  user_id: string;
  email_notifications: boolean;
  sms_notifications: boolean;
  push_notifications: boolean;
  language: Language;
  timezone: string;
  theme: Theme;
  accessibility_large_text: boolean;
  accessibility_high_contrast: boolean;
  two_factor_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpdatePreferencesRequest {
  email_notifications?: boolean;
  sms_notifications?: boolean;
  push_notifications?: boolean;
  language?: Language;
  timezone?: string;
  theme?: Theme;
  accessibility_large_text?: boolean;
  accessibility_high_contrast?: boolean;
  two_factor_enabled?: boolean;
}

export const SEMESTER_OPTIONS = ['fall', 'spring', 'summer'] as const;
export type Semester = typeof SEMESTER_OPTIONS[number];

export interface Course {
  id: string;
  course_code: string;
  title: string;
  description: string | null;
  department: string;
  credits: number;
  semester: Semester;
  year?: number;
  instructor_name: string | null;
  max_enrollment?: number;
  current_enrollment?: number;
  schedule: string | null;
  location: string | null;
  prerequisites: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoursesResponse {
  courses: Course[];
  total: number;
  page: number;
  page_size: number;
}

export const STATUS_OPTIONS = ['enrolled', 'completed', 'dropped', 'waitlisted'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export interface Enrollment {
  id: string;
  user_id: string;
  course_id: string;
  status: Status;
  grade: string | null;
  enrolled_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateEnrollmentRequest {
  user_id: string;
  course_id: string;
}

export interface EnrollmentsResponse {
  enrollments: Array<Enrollment & { course?: Course }>;
}

export interface DashboardData {
  user: User;
  stats: {
    total_courses: number;
    active_enrollments: number;
    completed_courses: number;
    total_credits: number;
  };
  recent_enrollments: Array<Enrollment & { course?: Course }>;
  upcoming_deadlines: Array<{
    id: string;
    title: string;
    due_date: string;
    course_title: string;
  }>;
}