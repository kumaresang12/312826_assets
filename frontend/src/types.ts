export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface RegistrationResponse {
  registration_id: string;
  email: string;
  message: string;
}

export interface VerificationResponse {
  verified: boolean;
  message: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    status: 'active' | 'pending' | 'suspended';
    profile_completion?: number;
  };
  token: string;
}

export interface ProfileResponse {
  id: string;
  user_id: string;
  personal_info: {
    first_name?: string;
    last_name?: string;
    date_of_birth?: string;
    country?: string;
    profile_photo_url?: string | null;
    bio?: string;
  };
  contact_info: {
    phone_number?: string;
    phone_verified?: boolean;
  };
  education: {
    education_level?: 'high_school' | 'bachelors' | 'masters' | 'phd' | 'other';
    institution?: string;
    field_of_study?: string;
    graduation_year?: number;
  };
  learning_objectives?: Array<'career_change' | 'skill_upgrade' | 'certification' | 'personal_interest' | 'academic_requirement'>;
  preferences: {
    timezone?: string;
    language?: 'en' | 'es' | 'fr' | 'de' | 'zh';
  };
  completion_status: {
    percentage: number;
    completed_sections: string[];
    remaining_sections: string[];
  };
  created_at: string;
  updated_at: string;
}

export interface ProfileUpdateRequest {
  personal_info?: {
    first_name?: string;
    last_name?: string;
    date_of_birth?: string;
    country?: string;
    bio?: string;
  };
  contact_info?: {
    phone_number?: string;
  };
  education?: {
    education_level?: 'high_school' | 'bachelors' | 'masters' | 'phd' | 'other';
    institution?: string;
    field_of_study?: string;
    graduation_year?: number;
  };
  learning_objectives?: Array<'career_change' | 'skill_upgrade' | 'certification' | 'personal_interest' | 'academic_requirement'>;
}

export interface UploadUrlResponse {
  upload_url: string;
  upload_id: string;
  expires_at: string;
}

export interface CompletionResponse {
  percentage: number;
  completed_sections: string[];
  remaining_sections: string[];
  next_steps: string[];
}

export interface StudentsListResponse {
  students: StudentListItem[];
  pagination: {
    total: number;
    page: number;
    page_size: number;
    pages: number;
  };
}

export interface StudentListItem {
  id: string;
  email: string;
  full_name: string;
  status: 'active' | 'pending' | 'suspended';
  country: string;
  education_level: 'high_school' | 'bachelors' | 'masters' | 'phd' | 'other';
  completion_percentage: number;
  last_login?: string | null;
  created_at: string;
}

export interface StudentDetailResponse {
  id: string;
  email: string;
  status: 'active' | 'pending' | 'suspended';
  profile: ProfileResponse;
  registration_date: string;
  last_login?: string | null;
  login_count?: number;
  status_history?: Array<{
    status: 'active' | 'pending' | 'suspended';
    reason?: string;
    changed_at: string;
    changed_by?: string;
  }>;
}

export interface StudentListParams {
  search?: string;
  status?: 'active' | 'pending' | 'suspended';
  country?: string;
  education_level?: 'high_school' | 'bachelors' | 'masters' | 'phd' | 'other';
  sort_by?: 'name' | 'email' | 'created_at' | 'last_login';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export const STATUS_OPTIONS = ['active', 'pending', 'suspended'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const EDUCATION_LEVEL_OPTIONS = ['high_school', 'bachelors', 'masters', 'phd', 'other'] as const;
export type EducationLevel = typeof EDUCATION_LEVEL_OPTIONS[number];

export const LEARNING_OBJECTIVE_OPTIONS = ['career_change', 'skill_upgrade', 'certification', 'personal_interest', 'academic_requirement'] as const;
export type LearningObjective = typeof LEARNING_OBJECTIVE_OPTIONS[number];

export const LANGUAGE_OPTIONS = ['en', 'es', 'fr', 'de', 'zh'] as const;
export type Language = typeof LANGUAGE_OPTIONS[number];

export const CONTENT_TYPE_OPTIONS = ['image/jpeg', 'image/png'] as const;
export type ContentType = typeof CONTENT_TYPE_OPTIONS[number];