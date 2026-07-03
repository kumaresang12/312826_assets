export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'student' | 'company' | 'coordinator';
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentRequest {
  phone?: string;
  university?: string;
  degree?: string;
  graduation_year?: number;
  gpa?: number;
  skills?: string[];
  experience_level?: 'entry' | 'mid' | 'senior';
  bio?: string;
  location?: string;
  profile_visibility?: 'public' | 'private' | 'coordinator_only';
}

export interface StudentResponse extends UserResponse, StudentRequest {
  profile_completion: number;
  resume_url: string | null;
}

export interface JobRequest {
  title: string;
  description: string;
  job_type: 'full_time' | 'part_time' | 'internship' | 'contract';
  location: string;
  required_skills?: string[];
  preferred_skills?: string[];
  experience_required?: 'entry' | 'mid' | 'senior';
  salary_min?: number;
  salary_max?: number;
  application_deadline?: string;
  status?: 'draft' | 'published' | 'closed' | 'archived';
}

export interface JobResponse extends JobRequest {
  id: string;
  company_id: string;
  company_name: string;
  application_count: number;
  created_at: string;
  updated_at: string;
}

export interface ApplicationRequest {
  job_id: string;
  cover_letter: string;
  custom_answers?: Record<string, string>;
}

export interface ApplicationResponse extends ApplicationRequest {
  id: string;
  student_id: string;
  student_name: string;
  job_title: string;
  company_name: string;
  status: 'submitted' | 'reviewed' | 'shortlisted' | 'interview' | 'accepted' | 'rejected' | 'withdrawn';
  notes: string;
  applied_at: string;
  updated_at: string;
}

export interface CompanyRequest {
  company_name?: string;
  description?: string;
  industry?: string;
  website?: string;
  location?: string;
  size?: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  logo_url?: string;
  cover_image_url?: string;
}

export interface CompanyResponse extends UserResponse, CompanyRequest {
  verification_status: 'pending' | 'verified' | 'rejected';
  job_count: number;
  application_count: number;
}

export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  type: 'application_status' | 'new_job' | 'profile_update' | 'system';
  is_read: boolean;
  created_at: string;
}

export interface StudentListParams {
  search?: string;
  skills?: string;
  experience_level?: 'entry' | 'mid' | 'senior';
  graduation_year?: number;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface JobListParams {
  search?: string;
  job_type?: 'full_time' | 'part_time' | 'internship' | 'contract';
  location?: string;
  company_id?: string;
  skills?: string;
  status?: 'draft' | 'published' | 'closed' | 'archived';
  page?: number;
  page_size?: number;
}

export interface JobListResponse {
  jobs: JobResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApplicationListParams {
  student_id?: string;
  job_id?: string;
  company_id?: string;
  status?: 'submitted' | 'reviewed' | 'shortlisted' | 'interview' | 'accepted' | 'rejected' | 'withdrawn';
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  applications: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CompanyListParams {
  search?: string;
  verification_status?: 'pending' | 'verified' | 'rejected';
  page?: number;
  page_size?: number;
}

export interface CompanyListResponse {
  companies: CompanyResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface NotificationListResponse {
  notifications: NotificationResponse[];
  total: number;
  unread_count: number;
}

export interface DashboardAnalytics {
  total_students: number;
  total_companies: number;
  total_jobs: number;
  total_applications: number;
  applications_by_status: Record<string, number>;
  recent_applications: ApplicationResponse[];
  top_companies: CompanyResponse[];
  placement_rate: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
}

export interface RegisterRequest {
  email: string;
  password: string;
  role: 'student' | 'company' | 'coordinator';
  first_name: string;
  last_name: string;
  company_name?: string;
}

export const ROLE_OPTIONS = ['student', 'company', 'coordinator'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const EXPERIENCE_LEVEL_OPTIONS = ['entry', 'mid', 'senior'] as const;
export type ExperienceLevel = typeof EXPERIENCE_LEVEL_OPTIONS[number];

export const JOB_TYPE_OPTIONS = ['full_time', 'part_time', 'internship', 'contract'] as const;
export type JobType = typeof JOB_TYPE_OPTIONS[number];

export const JOB_STATUS_OPTIONS = ['draft', 'published', 'closed', 'archived'] as const;
export type JobStatus = typeof JOB_STATUS_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['submitted', 'reviewed', 'shortlisted', 'interview', 'accepted', 'rejected', 'withdrawn'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];

export const COMPANY_SIZE_OPTIONS = ['startup', 'small', 'medium', 'large', 'enterprise'] as const;
export type CompanySize = typeof COMPANY_SIZE_OPTIONS[number];

export const PROFILE_VISIBILITY_OPTIONS = ['public', 'private', 'coordinator_only'] as const;
export type ProfileVisibility = typeof PROFILE_VISIBILITY_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['application_status', 'new_job', 'profile_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];