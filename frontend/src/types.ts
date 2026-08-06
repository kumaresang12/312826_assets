export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'pending_approval', 'approved', 'rejected'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const RISK_TIER_OPTIONS = ['low', 'medium', 'high', 'very_high'] as const;
export type RiskTier = typeof RISK_TIER_OPTIONS[number];
export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['debt_consolidation', 'home_improvement', 'major_purchase', 'medical', 'education', 'other'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const LOAN_TERM_OPTIONS = [12, 24, 36, 48, 60] as const;
export type LoanTerm = typeof LOAN_TERM_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['id_document', 'proof_of_income', 'bank_statement', 'proof_of_address', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['pending', 'validated', 'failed', 'manual_review'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export const REVIEW_TYPE_OPTIONS = ['single', 'dual_first', 'dual_second'] as const;
export type ReviewType = typeof REVIEW_TYPE_OPTIONS[number];
export const REVIEW_STATUS_OPTIONS = ['pending', 'in_progress', 'completed'] as const;
export type ReviewStatus = typeof REVIEW_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const DECISION_TYPE_OPTIONS = ['approve', 'reject', 'request_info'] as const;
export type DecisionType = typeof DECISION_TYPE_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['applicant', 'underwriter', 'senior_underwriter', 'manager', 'compliance_officer'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['status_change', 'assignment', 'sla_warning', 'decision', 'document_required'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const REFERENCE_TYPE_OPTIONS = ['application', 'review', 'document'] as const;
export type ReferenceType = typeof REFERENCE_TYPE_OPTIONS[number];
export const RULE_TYPE_OPTIONS = ['approval_threshold', 'routing', 'sla', 'validation'] as const;
export type RuleType = typeof RULE_TYPE_OPTIONS[number];
export interface ApplicationCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn: string;
  address_street: string;
  address_city: string;
  address_state: string;
  address_zip: string;
  employment_status: EmploymentStatus;
  employer_name?: string | null;
  job_title?: string | null;
  years_employed?: number | null;
  annual_income: number;
  monthly_expenses?: number | null;
  loan_amount: number;
  loan_purpose: LoanPurpose;
  loan_term_months: LoanTerm;
}
export interface ApplicationUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address_street?: string;
  address_city?: string;
  address_state?: string;
  address_zip?: string;
  employment_status?: EmploymentStatus;
  employer_name?: string | null;
  job_title?: string | null;
  years_employed?: number | null;
  annual_income?: number;
  monthly_expenses?: number | null;
  loan_amount?: number;
  loan_purpose?: LoanPurpose;
  loan_term_months?: LoanTerm;
}
export interface ApplicationResponse {
  id: string;
  application_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_masked: string;
  address_street: string;
  address_city: string;
  address_state: string;
  address_zip: string;
  employment_status: EmploymentStatus;
  employer_name: string | null;
  job_title: string | null;
  years_employed: number | null;
  annual_income: number;
  monthly_expenses: number | null;
  loan_amount: number;
  loan_purpose: LoanPurpose;
  loan_term_months: number;
  status: ApplicationStatus;
  risk_tier: RiskTier | null;
  credit_score: number | null;
  dti_ratio: number | null;
  assigned_reviewer_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationListParams {
  status?: ApplicationStatus;
  risk_tier?: RiskTier;
  assigned_to?: string;
  search?: string;
  sort_by?: 'created_at' | 'loan_amount' | 'applicant_name' | 'status';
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
  validation_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
}
export interface ReviewResponse {
  id: string;
  application_id: string;
  application: ApplicationResponse;
  review_type: ReviewType;
  status: ReviewStatus;
  priority: Priority;
  reviewer_id: string | null;
  reviewer_name: string | null;
  sla_due_at: string;
  is_sla_breached: boolean;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReviewUpdate {
  status?: ReviewStatus;
  priority?: Priority;
}
export interface ReviewListParams {
  status?: ReviewStatus;
  reviewer_id?: string;
  priority?: Priority;
  sort_by?: 'sla_due_at' | 'created_at' | 'priority';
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
export interface ReviewDecisionCreate {
  decision_type: DecisionType;
  notes: string;
  conditions?: string | null;
  rejection_reasons?: string[] | null;
}
export interface DecisionResponse {
  id: string;
  application_id: string;
  review_id: string;
  decision_type: DecisionType;
  notes: string;
  conditions: string | null;
  rejection_reasons: string[] | null;
  decided_by_id: string;
  decided_by_name: string;
  created_at: string;
}
export interface DecisionListParams {
  decision_type?: DecisionType;
  application_id?: string;
  page?: number;
  page_size?: number;
}
export interface DecisionListResponse {
  items: DecisionResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
}
export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  is_active?: boolean;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface UserListParams {
  role?: UserRole;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface NotificationResponse {
  id: string;
  user_id: string;
  notification_type: NotificationType;
  title: string;
  message: string;
  reference_type: ReferenceType;
  reference_id: string;
  is_read: boolean;
  created_at: string;
}
export interface NotificationListParams {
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
export interface BusinessRuleCreate {
  name: string;
  description?: string | null;
  rule_type: RuleType;
  condition: string;
  action: string;
  priority?: number;
  is_active?: boolean;
}
export interface BusinessRuleUpdate {
  name?: string;
  description?: string | null;
  rule_type?: RuleType;
  condition?: string;
  action?: string;
  priority?: number;
  is_active?: boolean;
}
export interface BusinessRuleResponse {
  id: string;
  name: string;
  description: string | null;
  rule_type: RuleType;
  condition: string;
  action: string;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface BusinessRuleListParams {
  rule_type?: RuleType;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface BusinessRuleListResponse {
  items: BusinessRuleResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface StatusCount {
  status: string;
  count: number;
}
export interface RiskTierCount {
  risk_tier: string;
  count: number;
}
export interface DashboardStats {
  total_applications: number;
  pending_review: number;
  approved_today: number;
  rejected_today: number;
  average_processing_time_hours: number;
  sla_breach_count: number;
  applications_by_status: StatusCount[];
  applications_by_risk_tier: RiskTierCount[];
}