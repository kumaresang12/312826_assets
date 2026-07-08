export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total: number;
  pages: number;
}

export interface StudentResultResponse {
  roll_number: string;
  name: string;
  physics_score: number;
  chemistry_score: number;
  biology_score: number;
  total_score: number;
  percentile: number;
  all_india_rank: number;
  state_rank: number;
  category_rank: number;
  qualification_status: 'QUALIFIED' | 'NOT_QUALIFIED';
}

export interface ResultPublicationRequest {
  title: string;
  description?: string;
  exam_date: string;
  cutoff_general?: number;
  cutoff_obc?: number;
  cutoff_sc?: number;
  cutoff_st?: number;
}

export interface ResultPublicationResponse {
  id: string;
  title: string;
  description?: string;
  exam_date: string;
  status: 'DRAFT' | 'VALIDATED' | 'SCHEDULED' | 'PUBLISHED' | 'UNPUBLISHED';
  total_students: number;
  validation_errors?: number;
  cutoff_general?: number;
  cutoff_obc?: number;
  cutoff_sc?: number;
  cutoff_st?: number;
  published_at: string | null;
  scheduled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ValidationResponse {
  status: 'VALIDATING' | 'COMPLETED' | 'FAILED';
  total_records: number;
  valid_records: number;
  error_count: number;
  errors?: Array<{
    row?: number;
    column?: string;
    message?: string;
  }>;
}

export interface AuditLogResponse {
  id: string;
  timestamp: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'PUBLISH' | 'UNPUBLISH' | 'LOOKUP';
  entity_type: 'result_publication' | 'student_lookup';
  entity_id: string;
  ip_address: string;
  user_agent?: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface StudentLookupRequest {
  roll_number: string;
  date_of_birth: string;
}

export interface PublishRequest {
  scheduled_at?: string;
}

export interface ResultsListParams {
  status?: 'DRAFT' | 'VALIDATED' | 'SCHEDULED' | 'PUBLISHED' | 'UNPUBLISHED';
  page?: number;
  page_size?: number;
}

export interface ResultsListResponse {
  data: ResultPublicationResponse[];
  pagination: PaginationResponse;
}

export interface AuditLogsParams {
  action?: 'CREATE' | 'UPDATE' | 'DELETE' | 'PUBLISH' | 'UNPUBLISH' | 'LOOKUP';
  entity_type?: 'result_publication' | 'student_lookup';
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface AuditLogsResponse {
  data: AuditLogResponse[];
  pagination: PaginationResponse;
}

export const STATUS_OPTIONS = ['DRAFT', 'VALIDATED', 'SCHEDULED', 'PUBLISHED', 'UNPUBLISHED'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'PUBLISH', 'UNPUBLISH', 'LOOKUP'] as const;
export type Action = typeof ACTION_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['result_publication', 'student_lookup'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const QUALIFICATION_STATUS_OPTIONS = ['QUALIFIED', 'NOT_QUALIFIED'] as const;
export type QualificationStatus = typeof QUALIFICATION_STATUS_OPTIONS[number];

export const VALIDATION_STATUS_OPTIONS = ['VALIDATING', 'COMPLETED', 'FAILED'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];