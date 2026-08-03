export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: UserResponse;
}

export interface CreateSubmissionRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  phone: string;
  program_interest: string;
  enrollment_term: 'fall_2024' | 'spring_2025' | 'summer_2025' | 'fall_2025';
}

export const ENROLLMENT_TERM_OPTIONS = ['fall_2024', 'spring_2025', 'summer_2025', 'fall_2025'] as const;
export type EnrollmentTerm = typeof ENROLLMENT_TERM_OPTIONS[number];

export interface UpdateSubmissionRequest {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  email?: string;
  phone?: string;
  program_interest?: string;
  enrollment_term?: 'fall_2024' | 'spring_2025' | 'summer_2025' | 'fall_2025';
  status?: 'submitted' | 'reviewing' | 'flagged' | 'complete';
}

export const STATUS_OPTIONS = ['submitted', 'reviewing', 'flagged', 'complete'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export interface SubmissionResponse {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  phone: string;
  program_interest: string;
  enrollment_term: 'fall_2024' | 'spring_2025' | 'summer_2025' | 'fall_2025';
  status: 'submitted' | 'reviewing' | 'flagged' | 'complete';
  created_at: string;
  updated_at: string;
}

export interface SubmissionListResponse {
  items: SubmissionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CreateNoteRequest {
  submission_id: string;
  content: string;
}

export interface NoteResponse {
  id: string;
  submission_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface CreateUserRequest {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role: 'student' | 'staff' | 'admin';
}

export const ROLE_OPTIONS = ['student', 'staff', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  role?: 'student' | 'staff' | 'admin';
  is_active?: boolean;
}

export interface UserResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: 'student' | 'staff' | 'admin';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SubmissionListParams {
  search?: string;
  status?: string;
  program?: string;
  enrollment_term?: string;
  sort_by?: 'created_at' | 'first_name' | 'last_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface UserListParams {
  search?: string;
  role?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface BatchUpdateRequest {
  submission_ids: string[];
  status: 'submitted' | 'reviewing' | 'flagged' | 'complete';
}

export interface BatchUpdateResponse {
  updated_count: number;
}