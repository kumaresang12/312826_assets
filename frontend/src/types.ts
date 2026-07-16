export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  date_of_birth: string | null;
  account_state: 'registered' | 'verified' | 'onboarding' | 'active';
  profile_picture_url: string | null;
  bio: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  institution: string | null;
  program: string | null;
  graduation_year: number | null;
  learning_goals: string[] | null;
  learning_pace: 'slow' | 'moderate' | 'fast' | null;
  language: string | null;
  timezone: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  bio?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  institution?: string;
  program?: string;
  graduation_year?: number;
  learning_goals?: string[];
  learning_pace?: 'slow' | 'moderate' | 'fast';
  language?: string;
  timezone?: string;
}

export interface AuthResponse {
  user: UserResponse;
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export interface OnboardingProgressResponse {
  id: string;
  user_id: string;
  current_stage: number;
  completed_stages: number[];
  stage_data: Record<string, unknown>;
  is_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface OnboardingStageRequest {
  stage_data?: Record<string, unknown>;
}

export interface CourseResponse {
  id: string;
  title: string;
  description: string;
  category: 'programming' | 'design' | 'business' | 'science' | 'language';
  level: 'beginner' | 'intermediate' | 'advanced';
  duration_weeks: number;
  instructor_name: string;
  enrollment_count: number;
  rating: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentResponse {
  id: string;
  user_id: string;
  course_id: string;
  course: CourseResponse;
  status: 'active' | 'completed' | 'dropped';
  progress_percentage: number;
  enrolled_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CourseListParams {
  search?: string;
  category?: 'programming' | 'design' | 'business' | 'science' | 'language';
  level?: 'beginner' | 'intermediate' | 'advanced';
  page?: number;
  page_size?: number;
}

export interface CourseListResponse {
  courses: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EnrollmentListParams {
  status?: 'active' | 'completed' | 'dropped';
  page?: number;
  page_size?: number;
}

export interface EnrollmentListResponse {
  enrollments: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateEnrollmentRequest {
  course_id: string;
}

export interface UpdateEnrollmentRequest {
  status: 'active' | 'completed' | 'dropped';
}

export interface RegisterUserRequest {
  email: string;
  password: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface OAuthCallbackRequest {
  code: string;
  state?: string;
}

export const ACCOUNT_STATE_OPTIONS = ['registered', 'verified', 'onboarding', 'active'] as const;
export type AccountState = typeof ACCOUNT_STATE_OPTIONS[number];

export const LEARNING_PACE_OPTIONS = ['slow', 'moderate', 'fast'] as const;
export type LearningPace = typeof LEARNING_PACE_OPTIONS[number];

export const COURSE_CATEGORY_OPTIONS = ['programming', 'design', 'business', 'science', 'language'] as const;
export type CourseCategory = typeof COURSE_CATEGORY_OPTIONS[number];

export const COURSE_LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;
export type CourseLevel = typeof COURSE_LEVEL_OPTIONS[number];

export const ENROLLMENT_STATUS_OPTIONS = ['active', 'completed', 'dropped'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export const OAUTH_PROVIDER_OPTIONS = ['google', 'microsoft', 'apple'] as const;
export type OAuthProvider = typeof OAUTH_PROVIDER_OPTIONS[number];