export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'info_requested'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const RISK_TIER_OPTIONS = ['auto_approve', 'single_review', 'dual_approval', 'auto_reject'] as const;
export type RiskTier = typeof RISK_TIER_OPTIONS[number];
export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['debt_consolidation', 'home_improvement', 'major_purchase', 'medical', 'vehicle', 'other'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const LOAN_TERM_OPTIONS = [12, 24, 36, 48, 60] as const;
export type LoanTerm = typeof LOAN_TERM_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['government_id', 'income_proof', 'bank_statement', 'address_proof'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['pending', 'validated', 'failed', 'manual_review'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export const VALIDATION_FLAG_OPTIONS = ['green', 'amber', 'red'] as const;
export type ValidationFlag = typeof VALIDATION_FLAG_OPTIONS[number];
export const REVIEW_TYPE_OPTIONS = ['first_approval', 'second_approval'] as const;
export type ReviewType = typeof REVIEW_TYPE_OPTIONS[number];
export const REVIEW_STATUS_OPTIONS = ['pending', 'in_progress', 'completed'] as const;
export type ReviewStatus = typeof REVIEW_STATUS_OPTIONS[number];
export const REVIEW_DECISION_OPTIONS = ['approved', 'rejected', 'request_info'] as const;
export type ReviewDecision = typeof REVIEW_DECISION_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['application_submitted', 'document_validated', 'review_started', 'info_requested', 'decision_made'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface ApplicationCreate {
  applicant_first_name: string;
  applicant_last_name: string;
  applicant_email: string;
  applicant_phone: string;
  applicant_ssn: string;
  applicant_dob: string;
  applicant_address: string;
  applicant_city: string;
  applicant_state: string;
  applicant_zip: string;
  employment_status: EmploymentStatus;
  employer_name?: string | null;
  annual_income: number;
  monthly_expenses?: number | null;
  loan_amount: number;
  loan_purpose: LoanPurpose;
  loan_term_months?: LoanTerm;
  fcra_consent?: boolean;
  tila_acknowledged?: boolean;
}
export interface ApplicationUpdate {
  applicant_phone?: string;
  applicant_address?: string;
  applicant_city?: string;
  applicant_state?: string;
  applicant_zip?: string;
  employment_status?: EmploymentStatus;
  employer_name?: string | null;
  annual_income?: number;
  monthly_expenses?: number | null;
  loan_amount?: number;
  loan_purpose?: LoanPurpose;
  loan_term_months?: LoanTerm;
  fcra_consent?: boolean;
  tila_acknowledged?: boolean;
}
export interface ApplicationResponse {
  id: string;
  application_number: string;
  applicant_first_name: string;
  applicant_last_name: string;
  applicant_email: string;
  applicant_phone: string;
  applicant_ssn_masked: string;
  applicant_dob: string;
  applicant_address: string;
  applicant_city: string;
  applicant_state: string;
  applicant_zip: string;
  employment_status: EmploymentStatus;
  employer_name: string | null;
  annual_income: number;
  monthly_expenses: number | null;
  loan_amount: number;
  loan_purpose: LoanPurpose;
  loan_term_months: number;
  status: ApplicationStatus;
  risk_tier: RiskTier | null;
  risk_score: number | null;
  credit_score: number | null;
  dti_ratio: number | null;
  fcra_consent: boolean;
  tila_acknowledged: boolean;
  decision: 'approved' | 'rejected' | null;
  decision_reason: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationListParams {
  status?: ApplicationStatus;
  risk_tier?: RiskTier;
  applicant_email?: string;
  min_amount?: number;
  max_amount?: number;
  sort_by?: 'created_at' | 'loan_amount' | 'applicant_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DocumentCreate {
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
}
export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  validation_status: ValidationStatus;
  validation_score: number | null;
  validation_flag: ValidationFlag | null;
  validation_notes: string | null;
  validated_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentListParams {
  application_id?: string;
  document_type?: DocumentType;
  validation_status?: ValidationStatus;
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ReviewCreate {
  application_id: string;
  review_type: ReviewType;
  reviewer_id?: string | null;
  due_date?: string | null;
}
export interface ReviewUpdate {
  status?: ReviewStatus;
  decision?: ReviewDecision | null;
  decision_notes?: string | null;
  denial_reason_code?: string | null;
}
export interface ReviewResponse {
  id: string;
  application_id: string;
  review_type: ReviewType;
  reviewer_id: string | null;
  reviewer_name: string | null;
  status: ReviewStatus;
  decision: ReviewDecision | null;
  decision_notes: string | null;
  denial_reason_code: string | null;
  due_date: string | null;
  is_overdue: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReviewListParams {
  application_id?: string;
  reviewer_id?: string;
  status?: ReviewStatus;
  decision?: ReviewDecision;
  review_type?: ReviewType;
  is_overdue?: boolean;
  sort_by?: 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ReviewListResponse {
  items: ReviewResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface NotificationCreate {
  recipient_id: string;
  application_id?: string | null;
  notification_type: NotificationType;
  title: string;
  message: string;
}
export interface NotificationResponse {
  id: string;
  recipient_id: string;
  application_id: string | null;
  notification_type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}
export interface NotificationListParams {
  recipient_id: string;
  is_read?: boolean;
  notification_type?: NotificationType;
  page?: number;
  page_size?: number;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_applications: number;
  pending_review: number;
  approved_this_month: number;
  rejected_this_month: number;
  average_review_time_hours: number;
  overdue_reviews: number;
  applications_by_status: Record<string, number>;
  applications_by_risk_tier: Record<string, number>;
}