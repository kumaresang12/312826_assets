export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface UserResponse {
  id: string;
  email: string;
  email_verified: boolean;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpdateUserRequest {
  email?: string;
}

export const GRADE_LEVEL_OPTIONS = ['elementary', 'middle', 'high', 'college', 'graduate'] as const;
export type GradeLevel = typeof GRADE_LEVEL_OPTIONS[number];

export interface StudentProfileResponse {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  country: string;
  timezone: string;
  grade_level: GradeLevel;
  school: string;
  learning_goals: string[];
  created_at: string;
  updated_at: string;
}

export interface CreateStudentProfileRequest {
  user_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  country: string;
  timezone: string;
  grade_level?: GradeLevel;
  school?: string;
  learning_goals?: string[];
}

export interface UpdateStudentProfileRequest {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  country?: string;
  timezone?: string;
  grade_level?: GradeLevel;
  school?: string;
  learning_goals?: string[];
}

export interface OnboardingProgressResponse {
  id: string;
  user_id: string;
  current_phase: number;
  completed_phases: number[];
  phase_data: Record<string, unknown>;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const LEARNING_STYLE_OPTIONS = ['visual', 'auditory', 'kinesthetic', 'reading'] as const;
export type LearningStyle = typeof LEARNING_STYLE_OPTIONS[number];

export interface CommunicationPreferences {
  email_notifications: boolean;
  sms_notifications: boolean;
  push_notifications: boolean;
}

export interface UserPreferencesResponse {
  id: string;
  user_id: string;
  preferred_subjects: string[];
  learning_style: LearningStyle;
  communication_preferences: CommunicationPreferences;
  created_at: string;
  updated_at: string;
}

export interface UpdateUserPreferencesRequest {
  preferred_subjects?: string[];
  learning_style?: LearningStyle;
  communication_preferences?: CommunicationPreferences;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: UserResponse;
}

export interface UpdateOnboardingProgressRequest {
  current_phase: number;
  completed_phases: number[];
  phase_data?: Record<string, unknown>;
}

export interface HealthResponse {
  status: string;
}