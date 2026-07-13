export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface CandidateRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  tier: CandidateTier;
  status?: CandidateStatus;
  position_id?: string;
  resume_url?: string;
  github_profile?: string;
  linkedin_profile?: string;
  screening_score?: number;
  portfolio_score?: number;
  notes?: string;
}

export interface CandidateResponse extends CandidateRequest {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface PositionRequest {
  title: string;
  department: string;
  tier: PositionTier;
  status?: PositionStatus;
  hiring_manager: string;
  description?: string;
  requirements?: string;
  salary_min?: number;
  salary_max?: number;
  target_hire_date?: string;
  headcount?: number;
}

export interface PositionResponse extends PositionRequest {
  id: string;
  created_at: string;
  updated_at: string;
  candidate_count?: number;
}

export interface InterviewRequest {
  candidate_id: string;
  interviewer_name: string;
  interviewer_email?: string;
  scheduled_at: string;
  interview_type: InterviewType;
  status?: InterviewStatus;
  meeting_link?: string;
  feedback?: string;
  score?: number;
  recommendation?: InterviewRecommendation;
}

export interface InterviewResponse extends InterviewRequest {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardMetrics {
  total_candidates: number;
  active_positions: number;
  interviews_this_week: number;
  avg_cycle_time_days: number;
  candidates_by_status: Record<string, number>;
  positions_by_tier: Record<string, number>;
}

export interface CandidateListParams {
  status?: CandidateStatus;
  tier?: CandidateTier;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface CandidateListResponse {
  candidates: CandidateResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PositionListParams {
  status?: PositionStatus;
  tier?: PositionTier;
  department?: string;
  page?: number;
  page_size?: number;
}

export interface PositionListResponse {
  positions: PositionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface InterviewListParams {
  status?: InterviewStatus;
  interviewer_id?: string;
  candidate_id?: string;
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

export const CANDIDATE_STATUS_OPTIONS = ['new', 'screening', 'assessment', 'interview', 'offer', 'hired', 'rejected'] as const;
export type CandidateStatus = typeof CANDIDATE_STATUS_OPTIONS[number];

export const CANDIDATE_TIER_OPTIONS = ['entry', 'senior', 'surge'] as const;
export type CandidateTier = typeof CANDIDATE_TIER_OPTIONS[number];

export const POSITION_STATUS_OPTIONS = ['open', 'paused', 'filled', 'cancelled'] as const;
export type PositionStatus = typeof POSITION_STATUS_OPTIONS[number];

export const POSITION_TIER_OPTIONS = ['entry', 'senior', 'surge'] as const;
export type PositionTier = typeof POSITION_TIER_OPTIONS[number];

export const INTERVIEW_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type InterviewStatus = typeof INTERVIEW_STATUS_OPTIONS[number];

export const INTERVIEW_TYPE_OPTIONS = ['phone_screen', 'technical', 'behavioral', 'panel', 'final'] as const;
export type InterviewType = typeof INTERVIEW_TYPE_OPTIONS[number];

export const INTERVIEW_RECOMMENDATION_OPTIONS = ['strong_hire', 'hire', 'no_hire', 'strong_no_hire'] as const;
export type InterviewRecommendation = typeof INTERVIEW_RECOMMENDATION_OPTIONS[number];