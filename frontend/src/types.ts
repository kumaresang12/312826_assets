export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface StudentRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  university: string;
  major: string;
  graduation_year: number;
  gpa: number | null;
  skills: string[];
  bio: string | null;
  resume_url: string | null;
  portfolio_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
}

export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  university: string;
  major: string;
  graduation_year: number;
  gpa: number | null;
  skills: string[];
  bio: string | null;
  resume_url: string | null;
  portfolio_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  search?: string;
  graduation_year?: number;
  major?: string;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const COMPANY_SIZE_OPTIONS = ['startup', 'small', 'medium', 'large', 'enterprise'] as const;
export type CompanySize = typeof COMPANY_SIZE_OPTIONS[number];

export interface CompanyRequest {
  name: string;
  email: string;
  industry: string;
  size: CompanySize;
  location: string;
  website: string | null;
  description: string | null;
  logo_url: string | null;
  founded_year: number | null;
}

export interface CompanyResponse {
  id: string;
  name: string;
  email: string;
  industry: string;
  size: CompanySize;
  location: string;
  website: string | null;
  description: string | null;
  logo_url: string | null;
  founded_year: number | null;
  created_at: string;
  updated_at: string;
}

export interface CompanyListParams {
  search?: string;
  industry?: string;
  size?: CompanySize;
  page?: number;
  page_size?: number;
}

export interface CompanyListResponse {
  companies: CompanyResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const JOB_TYPE_OPTIONS = ['full_time', 'part_time', 'internship', 'contract'] as const;
export type JobType = typeof JOB_TYPE_OPTIONS[number];

export const JOB_STATUS_OPTIONS = ['active', 'closed', 'draft'] as const;
export type JobStatus = typeof JOB_STATUS_OPTIONS[number];

export const EXPERIENCE_LEVEL_OPTIONS = ['entry', 'mid', 'senior', 'lead'] as const;
export type ExperienceLevel = typeof EXPERIENCE_LEVEL_OPTIONS[number];

export interface JobRequest {
  company_id: string;
  title: string;
  job_type: JobType;
  location: string;
  description: string;
  requirements: string | null;
  salary_min: number | null;
  salary_max: number | null;
  experience_level: ExperienceLevel | null;
  remote_allowed: boolean;
  application_deadline: string | null;
  status: JobStatus;
}

export interface JobResponse {
  id: string;
  company_id: string;
  company_name: string;
  title: string;
  job_type: JobType;
  location: string;
  description: string;
  requirements: string | null;
  salary_min: number | null;
  salary_max: number | null;
  experience_level: ExperienceLevel | null;
  remote_allowed: boolean;
  application_deadline: string | null;
  status: JobStatus;
  applications_count: number;
  created_at: string;
  updated_at: string;
}

export interface JobListParams {
  search?: string;
  company_id?: string;
  job_type?: JobType;
  location?: string;
  status?: JobStatus;
  page?: number;
  page_size?: number;
}

export interface JobListResponse {
  jobs: JobResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const APPLICATION_STATUS_OPTIONS = ['pending', 'under_review', 'shortlisted', 'interview_scheduled', 'rejected', 'hired'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export interface ApplicationRequest {
  student_id: string;
  job_id: string;
  cover_letter: string | null;
  additional_documents: string[];
}

export interface ApplicationUpdateRequest {
  status: ApplicationStatus;
  recruiter_notes: string | null;
}

export interface ApplicationResponse {
  id: string;
  student_id: string;
  student_name: string;
  job_id: string;
  job_title: string;
  company_name: string;
  status: ApplicationStatus;
  cover_letter: string | null;
  additional_documents: string[];
  recruiter_notes: string | null;
  applied_at: string;
  updated_at: string;
}

export interface ApplicationListParams {
  student_id?: string;
  job_id?: string;
  company_id?: string;
  status?: string[];
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  applications: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const INTERVIEW_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'rescheduled'] as const;
export type InterviewStatus = typeof INTERVIEW_STATUS_OPTIONS[number];

export const INTERVIEW_TYPE_OPTIONS = ['phone', 'video', 'in_person', 'technical'] as const;
export type InterviewType = typeof INTERVIEW_TYPE_OPTIONS[number];

export interface InterviewRequest {
  application_id: string;
  scheduled_at: string;
  duration_minutes: number;
  interview_type: InterviewType;
  location: string | null;
  meeting_link: string | null;
  interviewer_name: string | null;
  interviewer_email: string | null;
  notes: string | null;
}

export interface InterviewResponse {
  id: string;
  application_id: string;
  student_name: string;
  job_title: string;
  company_name: string;
  scheduled_at: string;
  duration_minutes: number;
  interview_type: InterviewType;
  location: string | null;
  meeting_link: string | null;
  interviewer_name: string | null;
  interviewer_email: string | null;
  notes: string | null;
  status: InterviewStatus;
  feedback: string | null;
  created_at: string;
  updated_at: string;
}

export interface InterviewListParams {
  application_id?: string;
  student_id?: string;
  company_id?: string;
  status?: InterviewStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface InterviewListResponse {
  interviews: InterviewResponse[];
  total: number;
  page: number;
  page_size: number;
}