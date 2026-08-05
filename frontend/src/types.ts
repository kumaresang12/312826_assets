export const STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'withdrawn'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const INTAKE_CHANNEL_OPTIONS = ['manual_entry', 'self_service', 'document_upload', 'common_app', 'state_clearinghouse'] as const;
export type IntakeChannel = typeof INTAKE_CHANNEL_OPTIONS[number];
export const GPA_SCALE_OPTIONS = ['4.0', '5.0', '100'] as const;
export type GpaScale = typeof GPA_SCALE_OPTIONS[number];
export const ELIGIBILITY_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'needs_review'] as const;
export type EligibilityStatus = typeof ELIGIBILITY_STATUS_OPTIONS[number];
export const HOLD_REASON_OPTIONS = ['duplicate_detected', 'eligibility_conflict', 'credit_dispute', 'missing_information'] as const;
export type HoldReason = typeof HOLD_REASON_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const REVIEW_STATUS_OPTIONS = ['pending', 'in_progress', 'resolved'] as const;
export type ReviewStatus = typeof REVIEW_STATUS_OPTIONS[number];
export const RESOLUTION_DECISION_OPTIONS = ['approved', 'rejected', 'merged', 'escalated'] as const;
export type ResolutionDecision = typeof RESOLUTION_DECISION_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['pending', 'validated', 'rejected', 'needs_review'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export const RULE_STATUS_OPTIONS = ['passed', 'failed', 'warning'] as const;
export type RuleStatus = typeof RULE_STATUS_OPTIONS[number];
export interface ApplicationCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  ssn_last_four?: string | null;
  date_of_birth: string;
  intake_channel: IntakeChannel;
  previous_institution?: string | null;
  previous_gpa?: number | null;
  gpa_scale?: GpaScale | null;
  intended_major?: string | null;
  notes?: string | null;
}
export interface ApplicationUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  ssn_last_four?: string | null;
  date_of_birth?: string;
  previous_institution?: string | null;
  previous_gpa?: number | null;
  gpa_scale?: GpaScale | null;
  intended_major?: string | null;
  notes?: string | null;
}
export interface ApplicationResponse {
  id: string;
  application_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  ssn_last_four: string | null;
  date_of_birth: string;
  intake_channel: IntakeChannel;
  status: Status;
  previous_institution: string | null;
  previous_gpa: number | null;
  gpa_scale: string | null;
  normalized_gpa: number | null;
  intended_major: string | null;
  total_transfer_credits: number;
  duplicate_flag: boolean;
  eligibility_status: EligibilityStatus | null;
  notes: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationListParams {
  search?: string;
  status?: Status;
  intake_channel?: IntakeChannel;
  sort_by?: 'created_at' | 'submitted_at' | 'last_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EligibilityRule {
  rule_code: string;
  rule_name: string;
  status: RuleStatus;
  message: string;
}
export interface EligibilityResultResponse {
  application_id: string;
  overall_status: 'passed' | 'failed' | 'needs_review';
  rules_checked: EligibilityRule[];
  checked_at: string;
}
export interface ReviewItemResponse {
  id: string;
  application_id: string;
  application_number: string;
  applicant_name: string;
  hold_reason: HoldReason;
  priority: Priority;
  status: ReviewStatus;
  assigned_to: string | null;
  assigned_to_name: string | null;
  details: string | null;
  resolution_notes: string | null;
  resolution_decision: ResolutionDecision | null;
  sla_due_date: string;
  is_overdue: boolean;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReviewItemUpdate {
  priority?: Priority;
  assigned_to?: string | null;
  details?: string | null;
}
export interface ReviewResolution {
  decision: ResolutionDecision;
  resolution_notes: string;
}
export interface ReviewListParams {
  hold_reason?: HoldReason;
  priority?: Priority;
  assigned_to?: string;
  sort_by?: 'created_at' | 'priority' | 'sla_due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ReviewListResponse {
  items: ReviewItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TransferCreditCreate {
  application_id: string;
  source_institution: string;
  course_code: string;
  course_name: string;
  credit_hours: number;
  grade?: string | null;
  equivalent_course_code?: string | null;
  equivalent_course_name?: string | null;
}
export interface TransferCreditUpdate {
  source_institution?: string;
  course_code?: string;
  course_name?: string;
  credit_hours?: number;
  grade?: string | null;
  equivalent_course_code?: string | null;
  equivalent_course_name?: string | null;
  validation_status?: ValidationStatus;
}
export interface TransferCreditResponse {
  id: string;
  application_id: string;
  source_institution: string;
  course_code: string;
  course_name: string;
  credit_hours: number;
  grade: string | null;
  equivalent_course_code: string | null;
  equivalent_course_name: string | null;
  validation_status: ValidationStatus;
  validation_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TransferCreditListParams {
  application_id?: string;
  validation_status?: ValidationStatus;
  page?: number;
  page_size?: number;
}
export interface TransferCreditListResponse {
  items: TransferCreditResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StatusBreakdown {
  draft: number;
  submitted: number;
  under_review: number;
  approved: number;
  rejected: number;
  withdrawn: number;
}
export interface IntakeChannelBreakdown {
  manual_entry: number;
  self_service: number;
  document_upload: number;
  common_app: number;
  state_clearinghouse: number;
}
export interface DashboardStats {
  total_applications: number;
  applications_this_month: number;
  pending_review: number;
  overdue_reviews: number;
  approved_this_month: number;
  rejected_this_month: number;
  average_processing_days: number;
  status_breakdown: StatusBreakdown;
  intake_channel_breakdown: IntakeChannelBreakdown;
}