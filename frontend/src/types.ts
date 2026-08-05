export interface JobRequisitionRequest {
  title: string;
  department: string;
  location: string;
  employment_type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
  salary_min: number;
  salary_max: number;
  description: string;
  requirements?: string;
  hiring_manager_id?: string;
  recruiter_id?: string;
  target_start_date?: string;
}

export interface JobRequisitionResponse {
  id: string;
  atn_number?: string;
  title: string;
  department: string;
  location: string;
  employment_type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
  salary_min: number;
  salary_max: number;
  description: string;
  requirements?: string;
  status: 'DRAFT' | 'HM_REVIEW' | 'HR_REVIEW' | 'RECRUITER_REVIEW' | 'PUBLISHED' | 'CLOSED';
  hiring_manager_id?: string;
  recruiter_id?: string;
  target_start_date?: string;
  published_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ApplicationRequest {
  job_requisition_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone?: string;
  resume_url?: string;
  cover_letter?: string;
}

export interface ApplicationResponse {
  id: string;
  job_requisition_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone?: string;
  resume_url?: string;
  cover_letter?: string;
  screening_status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PENDING_INFO';
  screening_score?: number;
  screening_comments?: string;
  screened_by?: string;
  screened_at?: string;
  created_at: string;
  updated_at: string;
}

export interface InterviewRequest {
  application_id: string;
  interview_type: 'PHONE' | 'VIDEO' | 'IN_PERSON' | 'TECHNICAL' | 'PANEL';
  scheduled_at: string;
  duration_minutes: number;
  interviewer_id?: string;
  meeting_url?: string;
  location?: string;
  notes?: string;
}

export interface InterviewResponse {
  id: string;
  application_id: string;
  interview_type: 'PHONE' | 'VIDEO' | 'IN_PERSON' | 'TECHNICAL' | 'PANEL';
  scheduled_at: string;
  duration_minutes: number;
  interviewer_id?: string;
  meeting_url?: string;
  location?: string;
  notes?: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  technical_rating?: number;
  communication_rating?: number;
  problem_solving_rating?: number;
  cultural_fit_rating?: number;
  overall_rating?: number;
  recommendation?: 'STRONG_PASS' | 'PASS' | 'BORDERLINE' | 'WEAK' | 'STRONG_REJECT';
  feedback_comments?: string;
  evidence?: string;
  feedback_submitted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface OfferRequest {
  application_id: string;
  salary: number;
  bonus?: number;
  equity?: string;
  benefits?: string;
  start_date: string;
  offer_expires_at: string;
  notes?: string;
}

export interface OfferResponse {
  id: string;
  application_id: string;
  salary: number;
  bonus?: number;
  equity?: string;
  benefits?: string;
  start_date: string;
  offer_expires_at: string;
  notes?: string;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'EXTENDED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  approval_decision?: 'APPROVED' | 'REJECTED' | 'CONDITIONAL';
  approval_comments?: string;
  approval_conditions?: string;
  approved_by?: string;
  approved_at?: string;
  candidate_response?: 'ACCEPTED' | 'DECLINED';
  candidate_comments?: string;
  responded_at?: string;
  extended_at?: string;
  created_at: string;
  updated_at: string;
}

export interface JobRequisitionListParams {
  status?: 'DRAFT' | 'HM_REVIEW' | 'HR_REVIEW' | 'RECRUITER_REVIEW' | 'PUBLISHED' | 'CLOSED';
  department?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface JobRequisitionListResponse {
  items: JobRequisitionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApplicationListParams {
  job_requisition_id?: string;
  screening_status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PENDING_INFO';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface InterviewListParams {
  application_id?: string;
  status?: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  interviewer_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface InterviewListResponse {
  items: InterviewResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface OfferListParams {
  application_id?: string;
  status?: 'PENDING_APPROVAL' | 'APPROVED' | 'EXTENDED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  page?: number;
  page_size?: number;
}

export interface OfferListResponse {
  items: OfferResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const JOB_STATUS_OPTIONS = ['DRAFT', 'HM_REVIEW', 'HR_REVIEW', 'RECRUITER_REVIEW', 'PUBLISHED', 'CLOSED'] as const;
export type JobStatus = typeof JOB_STATUS_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const SCREENING_STATUS_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED', 'PENDING_INFO'] as const;
export type ScreeningStatus = typeof SCREENING_STATUS_OPTIONS[number];

export const INTERVIEW_TYPE_OPTIONS = ['PHONE', 'VIDEO', 'IN_PERSON', 'TECHNICAL', 'PANEL'] as const;
export type InterviewType = typeof INTERVIEW_TYPE_OPTIONS[number];

export const INTERVIEW_STATUS_OPTIONS = ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'] as const;
export type InterviewStatus = typeof INTERVIEW_STATUS_OPTIONS[number];

export const RECOMMENDATION_OPTIONS = ['STRONG_PASS', 'PASS', 'BORDERLINE', 'WEAK', 'STRONG_REJECT'] as const;
export type Recommendation = typeof RECOMMENDATION_OPTIONS[number];

export const OFFER_STATUS_OPTIONS = ['PENDING_APPROVAL', 'APPROVED', 'EXTENDED', 'ACCEPTED', 'DECLINED', 'EXPIRED'] as const;
export type OfferStatus = typeof OFFER_STATUS_OPTIONS[number];

export const APPROVAL_DECISION_OPTIONS = ['APPROVED', 'REJECTED', 'CONDITIONAL'] as const;
export type ApprovalDecision = typeof APPROVAL_DECISION_OPTIONS[number];

export const CANDIDATE_RESPONSE_OPTIONS = ['ACCEPTED', 'DECLINED'] as const;
export type CandidateResponse = typeof CANDIDATE_RESPONSE_OPTIONS[number];