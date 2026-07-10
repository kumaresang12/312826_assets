export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const REGISTRATION_STATUS_OPTIONS = ['draft', 'pending', 'approved', 'rejected'] as const;
export type RegistrationStatus = typeof REGISTRATION_STATUS_OPTIONS[number];

export const EDUCATION_LEVEL_OPTIONS = ['high_school', 'bachelors', 'masters', 'doctorate'] as const;
export type EducationLevel = typeof EDUCATION_LEVEL_OPTIONS[number];

export const PROGRAM_CATEGORY_OPTIONS = ['undergraduate', 'graduate', 'certificate'] as const;
export type ProgramCategory = typeof PROGRAM_CATEGORY_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'id_document', 'resume', 'personal_statement'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'updated_at', 'last_name'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface RegistrationCreateRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  education_level?: EducationLevel;
  previous_institution?: string;
  gpa?: number;
  program_id?: string;
  interests?: string[];
  career_goals?: string;
  work_experience?: string;
}

export interface RegistrationUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  education_level?: EducationLevel;
  previous_institution?: string;
  gpa?: number;
  program_id?: string;
  interests?: string[];
  career_goals?: string;
  work_experience?: string;
  status?: RegistrationStatus;
}

export interface DocumentResponse {
  id: string;
  registration_id: string;
  document_type: DocumentType;
  filename: string;
  file_size: number;
  mime_type: string;
  upload_url: string;
  is_verified: boolean;
  created_at: string;
}

export interface ProgramResponse {
  id: string;
  name: string;
  description: string | null;
  category: ProgramCategory;
  duration_months: number;
  tuition_amount: number;
  requirements: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RegistrationResponse {
  id: string;
  registration_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
  education_level: EducationLevel | null;
  previous_institution: string | null;
  gpa: number | null;
  program_id: string | null;
  program: ProgramResponse | null;
  interests: string[];
  career_goals: string | null;
  work_experience: string | null;
  status: RegistrationStatus;
  email_verified: boolean;
  documents: DocumentResponse[];
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProgramCreateRequest {
  name: string;
  description?: string;
  category: ProgramCategory;
  duration_months: number;
  tuition_amount: number;
  requirements?: string[];
  is_active?: boolean;
}

export interface ProgramUpdateRequest {
  name?: string;
  description?: string;
  category?: ProgramCategory;
  duration_months?: number;
  tuition_amount?: number;
  requirements?: string[];
  is_active?: boolean;
}

export interface RegistrationListParams {
  status?: RegistrationStatus;
  program_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
  sort_by?: SortBy;
  order?: Order;
}

export interface RegistrationListResponse {
  data: RegistrationResponse[];
  pagination: PaginationResponse;
}

export interface ProgramListParams {
  active?: boolean;
  category?: ProgramCategory[];
  search?: string;
}

export interface ProgramListResponse {
  data: ProgramResponse[];
}

export interface DashboardResponse {
  total_registrations: number;
  pending_registrations: number;
  approved_registrations: number;
  rejected_registrations: number;
  completion_rate: number;
  avg_processing_time_hours: number;
  recent_registrations: RegistrationResponse[];
  popular_programs: {
    program: ProgramResponse;
    registration_count: number;
  }[];
}

export interface DuplicateCheckRequest {
  email: string;
  first_name: string;
  last_name: string;
}

export interface DuplicateCheckResponse {
  is_duplicate: boolean;
  existing_registration: RegistrationResponse | null;
}

export interface ApproveRequest {
  notes?: string;
}

export interface RejectRequest {
  reason: string;
  notes?: string;
}

export interface HealthResponse {
  status: string;
}

export interface RecommendationRequest {
  interests: string[];
  education_level: 'high_school' | 'bachelors' | 'masters';
  experience_years?: number;
  career_goals?: string;
}

export interface RecommendationResponse {
  recommendations: {
    program: ProgramResponse;
    match_score: number;
    match_reasons: string[];
  }[];
}