export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed', 'closed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const CHANNEL_OPTIONS = ['web', 'mobile', 'api'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const MARITAL_STATUS_OPTIONS = ['single', 'married', 'divorced', 'widowed'] as const;
export type MaritalStatus = typeof MARITAL_STATUS_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business', 'professional', 'retired', 'student'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['medical', 'education', 'wedding', 'travel', 'home_improvement', 'debt_consolidation', 'business', 'other'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['pan_card', 'aadhaar_card', 'address_proof', 'income_proof', 'bank_statement', 'salary_slip', 'employment_letter', 'photo', 'signature', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const RISK_GRADE_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
export type RiskGrade = typeof RISK_GRADE_OPTIONS[number];
export const ASSESSMENT_STATUS_OPTIONS = ['pending', 'completed', 'manual_review', 'failed'] as const;
export type AssessmentStatus = typeof ASSESSMENT_STATUS_OPTIONS[number];
export const CREDIT_SCORE_SOURCE_OPTIONS = ['equifax', 'manual'] as const;
export type CreditScoreSource = typeof CREDIT_SCORE_SOURCE_OPTIONS[number];
export const MANUAL_REVIEW_DECISION_OPTIONS = ['approve', 'reject', 'escalate'] as const;
export type ManualReviewDecision = typeof MANUAL_REVIEW_DECISION_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'escalated', 'appealed'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export const APPROVAL_LEVEL_OPTIONS = ['auto', 'manager', 'director', 'committee'] as const;
export type ApprovalLevel = typeof APPROVAL_LEVEL_OPTIONS[number];
export const APPROVAL_DECISION_OPTIONS = ['approve', 'reject', 'conditional_approve'] as const;
export type ApprovalDecisionType = typeof APPROVAL_DECISION_OPTIONS[number];
export const DISBURSEMENT_CHANNEL_OPTIONS = ['neft', 'rtgs', 'imps'] as const;
export type DisbursementChannel = typeof DISBURSEMENT_CHANNEL_OPTIONS[number];
export const DISBURSEMENT_STATUS_OPTIONS = ['pending', 'scheduled', 'processing', 'completed', 'failed', 'reversed'] as const;
export type DisbursementStatus = typeof DISBURSEMENT_STATUS_OPTIONS[number];
export const AML_KYC_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'review'] as const;
export type AmlKycStatus = typeof AML_KYC_STATUS_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['active', 'closed', 'defaulted', 'written_off'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const EMI_STATUS_OPTIONS = ['upcoming', 'due', 'paid', 'partially_paid', 'overdue'] as const;
export type EmiStatus = typeof EMI_STATUS_OPTIONS[number];
export const PAYMENT_MODE_OPTIONS = ['auto_debit', 'neft', 'rtgs', 'imps', 'upi', 'cash', 'cheque'] as const;
export type PaymentMode = typeof PAYMENT_MODE_OPTIONS[number];
export const PAYMENT_TYPE_OPTIONS = ['emi', 'partial_prepayment', 'full_closure', 'penalty'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'reversed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const PREPAYMENT_TYPE_OPTIONS = ['partial', 'full_closure'] as const;
export type PrepaymentType = typeof PREPAYMENT_TYPE_OPTIONS[number];
export const REMINDER_TYPE_OPTIONS = ['upcoming', 'due', 'overdue'] as const;
export type ReminderType = typeof REMINDER_TYPE_OPTIONS[number];
export const REMINDER_CHANNEL_OPTIONS = ['email', 'sms', 'push', 'all'] as const;
export type ReminderChannel = typeof REMINDER_CHANNEL_OPTIONS[number];
export const REMINDER_STATUS_OPTIONS = ['pending', 'sent', 'failed'] as const;
export type ReminderStatus = typeof REMINDER_STATUS_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['application', 'risk_assessment', 'approval', 'disbursement', 'loan', 'payment'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'update', 'delete', 'submit', 'approve', 'reject', 'disburse', 'payment'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['admin', 'manager', 'director', 'officer', 'customer'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'locked'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['application', 'approval', 'disbursement', 'payment', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_STATUS_OPTIONS = ['unread', 'read'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];
export interface LoanApplicationCreate {
  applicant_name: string;
  pan_number: string;
  aadhaar_number: string;
  mobile_number: string;
  email: string;
  date_of_birth: string;
  gender?: Gender;
  marital_status?: MaritalStatus;
  current_address?: string;
  current_city?: string;
  current_state?: string;
  current_pincode?: string;
  permanent_address?: string;
  permanent_city?: string;
  permanent_state?: string;
  permanent_pincode?: string;
  employment_type: EmploymentType;
  employer_name?: string;
  designation?: string;
  work_experience_years?: number;
  monthly_income: number;
  other_income?: number;
  existing_emi_amount?: number;
  requested_amount: number;
  tenure_months: number;
  loan_purpose: LoanPurpose;
  channel: Channel;
  bank_name?: string;
  bank_account_number?: string;
  ifsc_code?: string;
  is_draft?: boolean;
}
export interface LoanApplicationUpdate {
  applicant_name?: string;
  mobile_number?: string;
  email?: string;
  gender?: Gender;
  marital_status?: MaritalStatus;
  current_address?: string;
  current_city?: string;
  current_state?: string;
  current_pincode?: string;
  permanent_address?: string;
  permanent_city?: string;
  permanent_state?: string;
  permanent_pincode?: string;
  employment_type?: EmploymentType;
  employer_name?: string;
  designation?: string;
  work_experience_years?: number;
  monthly_income?: number;
  other_income?: number;
  existing_emi_amount?: number;
  requested_amount?: number;
  tenure_months?: number;
  loan_purpose?: LoanPurpose;
  bank_name?: string;
  bank_account_number?: string;
  ifsc_code?: string;
}
export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  applicant_name: string;
  pan_number_masked: string;
  aadhaar_number_masked: string;
  mobile_number: string;
  email: string;
  date_of_birth: string;
  gender: Gender | null;
  marital_status: MaritalStatus | null;
  current_address: string | null;
  current_city: string | null;
  current_state: string | null;
  current_pincode: string | null;
  permanent_address: string | null;
  permanent_city: string | null;
  permanent_state: string | null;
  permanent_pincode: string | null;
  employment_type: EmploymentType;
  employer_name: string | null;
  designation: string | null;
  work_experience_years: number | null;
  monthly_income: number;
  other_income: number | null;
  existing_emi_amount: number | null;
  requested_amount: number;
  approved_amount: number | null;
  tenure_months: number;
  interest_rate: number | null;
  emi_amount: number | null;
  loan_purpose: LoanPurpose;
  channel: Channel;
  status: ApplicationStatus;
  bank_name: string | null;
  bank_account_number_masked: string | null;
  ifsc_code: string | null;
  rejection_reason: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationListResponse {
  items: LoanApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LoanApplicationListParams {
  status?: ApplicationStatus;
  channel?: Channel;
  applicant_name?: string;
  pan_number?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'applicant_name' | 'requested_amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DocumentCreate {
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type?: string;
}
export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string | null;
  verification_status: VerificationStatus;
  verification_notes: string | null;
  uploaded_at: string;
  created_at: string;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
}
export interface RiskAssessmentCreate {
  application_id: string;
}
export interface ManualReviewCreate {
  decision: ManualReviewDecision;
  reviewer_notes: string;
  adjusted_risk_score?: number;
  adjusted_risk_grade?: RiskGrade;
}
export interface RiskAssessmentResponse {
  id: string;
  application_id: string;
  credit_score: number | null;
  credit_score_source: CreditScoreSource | null;
  credit_report_id: string | null;
  risk_score: number;
  risk_grade: RiskGrade;
  debt_to_income_ratio: number;
  employment_stability_score: number;
  fraud_flags: string[];
  fraud_score: number;
  is_duplicate: boolean;
  duplicate_application_ids: string[];
  income_verified: boolean;
  employment_verified: boolean;
  assessment_status: AssessmentStatus;
  manual_review_required: boolean;
  manual_review_reason: string | null;
  reviewed_by: string | null;
  reviewer_notes: string | null;
  assessed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface RiskAssessmentListResponse {
  items: RiskAssessmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RiskAssessmentListParams {
  application_id?: string;
  risk_grade?: RiskGrade;
  fraud_flag?: boolean;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'risk_score' | 'credit_score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApprovalDecision {
  decision: ApprovalDecisionType;
  approved_amount?: number;
  approved_tenure_months?: number;
  interest_rate?: number;
  conditions?: string[];
  rejection_reason?: string;
  decision_notes?: string;
}
export interface EscalationRequest {
  escalation_reason: string;
  target_level?: ApprovalLevel;
}
export interface AppealRequest {
  appeal_reason: string;
  supporting_documents?: string[];
}
export interface ApprovalResponse {
  id: string;
  application_id: string;
  risk_assessment_id: string;
  approval_level: ApprovalLevel;
  status: ApprovalStatus;
  assigned_to: string | null;
  assigned_to_name: string | null;
  approved_amount: number | null;
  approved_tenure_months: number | null;
  interest_rate: number | null;
  emi_amount: number | null;
  conditions: string[];
  rejection_reason: string | null;
  decision_notes: string | null;
  escalation_reason: string | null;
  appeal_reason: string | null;
  sla_deadline: string;
  sla_breached: boolean;
  decided_at: string | null;
  decided_by: string | null;
  decided_by_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApprovalListResponse {
  items: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApprovalListParams {
  application_id?: string;
  status?: ApprovalStatus;
  approval_level?: ApprovalLevel;
  assigned_to?: string;
  sla_breached?: boolean;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'sla_deadline' | 'approval_level';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DisbursementCreate {
  application_id: string;
  channel: DisbursementChannel;
  beneficiary_account_number: string;
  beneficiary_ifsc: string;
  beneficiary_name: string;
  scheduled_date?: string;
}
export interface ReversalRequest {
  reversal_reason: string;
}
export interface DisbursementResponse {
  id: string;
  application_id: string;
  loan_id: string | null;
  disbursement_reference: string;
  amount: number;
  channel: DisbursementChannel;
  beneficiary_account_number_masked: string;
  beneficiary_ifsc: string;
  beneficiary_name: string;
  account_verified: boolean;
  aml_check_status: AmlKycStatus;
  kyc_check_status: AmlKycStatus;
  status: DisbursementStatus;
  scheduled_date: string | null;
  processed_date: string | null;
  bank_reference_number: string | null;
  failure_reason: string | null;
  reversal_reason: string | null;
  reversed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DisbursementListResponse {
  items: DisbursementResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DisbursementListParams {
  application_id?: string;
  status?: DisbursementStatus;
  channel?: DisbursementChannel;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'scheduled_date' | 'amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LoanResponse {
  id: string;
  application_id: string;
  loan_number: string;
  customer_name: string;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  total_interest: number;
  total_amount: number;
  outstanding_principal: number;
  outstanding_interest: number;
  outstanding_penalty: number;
  total_outstanding: number;
  emis_paid: number;
  emis_remaining: number;
  next_emi_date: string | null;
  next_emi_amount: number | null;
  last_payment_date: string | null;
  last_payment_amount: number | null;
  overdue_amount: number;
  overdue_days: number;
  is_overdue: boolean;
  status: LoanStatus;
  disbursement_date: string;
  first_emi_date: string;
  last_emi_date: string;
  closure_date: string | null;
  auto_debit_enabled: boolean;
  auto_debit_account_masked: string | null;
  auto_debit_ifsc: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanListResponse {
  items: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LoanListParams {
  application_id?: string;
  status?: LoanStatus;
  customer_name?: string;
  loan_number?: string;
  overdue?: boolean;
  sort_by?: 'created_at' | 'outstanding_balance' | 'next_emi_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EMIScheduleItemResponse {
  id: string;
  loan_id: string;
  emi_number: number;
  due_date: string;
  emi_amount: number;
  principal_component: number;
  interest_component: number;
  opening_balance: number;
  closing_balance: number;
  status: EmiStatus;
  paid_amount: number;
  paid_date: string | null;
  penalty_amount: number;
  waiver_amount: number;
}
export interface EMIScheduleResponse {
  items: EMIScheduleItemResponse[];
}
export interface PaymentCreate {
  amount: number;
  payment_mode: PaymentMode;
  payment_reference?: string;
  payment_date?: string;
  remarks?: string;
}
export interface PrepaymentRequest {
  amount: number;
  prepayment_type: PrepaymentType;
  payment_mode?: PaymentMode;
  payment_reference?: string;
  reduce_tenure?: boolean;
}
export interface PaymentResponse {
  id: string;
  loan_id: string;
  emi_schedule_id: string | null;
  payment_reference: string;
  amount: number;
  principal_component: number;
  interest_component: number;
  penalty_component: number;
  payment_mode: PaymentMode;
  payment_type: PaymentType;
  status: PaymentStatus;
  payment_date: string;
  processed_at: string | null;
  bank_reference: string | null;
  failure_reason: string | null;
  remarks: string | null;
  created_at: string;
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PaymentListParams {
  status?: PaymentStatus;
  page?: number;
  page_size?: number;
}
export interface ReminderCreate {
  loan_id: string;
  emi_schedule_id: string;
  reminder_type: ReminderType;
  scheduled_date: string;
  channel?: ReminderChannel;
}
export interface ReminderResponse {
  id: string;
  loan_id: string;
  emi_schedule_id: string;
  reminder_type: ReminderType;
  channel: ReminderChannel;
  status: ReminderStatus;
  scheduled_date: string;
  sent_at: string | null;
  failure_reason: string | null;
  created_at: string;
}
export interface ReminderListResponse {
  items: ReminderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ReminderListParams {
  loan_id?: string;
  status?: ReminderStatus;
  reminder_type?: ReminderType;
  page?: number;
  page_size?: number;
}
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: AuditAction;
  user_id: string | null;
  user_name: string | null;
  ip_address: string | null;
  user_agent: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  description: string;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  entity_id?: string;
  action?: AuditAction;
  user_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface UserCreate {
  email: string;
  full_name: string;
  mobile_number?: string;
  role: UserRole;
  department?: string;
  employee_id?: string;
}
export interface UserUpdate {
  full_name?: string;
  mobile_number?: string;
  role?: UserRole;
  department?: string;
  status?: UserStatus;
}
export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  mobile_number: string | null;
  role: UserRole;
  department: string | null;
  employee_id: string | null;
  status: UserStatus;
  last_login_at: string | null;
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
export interface UserListParams {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_applications: number;
  pending_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_disbursed_amount: number;
  total_outstanding_amount: number;
  total_collected_amount: number;
  active_loans: number;
  overdue_loans: number;
  npa_amount: number;
  avg_processing_time_hours: number;
  approval_rate_percentage: number;
  collection_efficiency_percentage: number;
}
export interface PipelineStatsResponse {
  draft: number;
  submitted: number;
  under_review: number;
  pending_approval: number;
  approved: number;
  pending_disbursement: number;
  disbursed: number;
  rejected: number;
}
export interface DisbursementReportResponse {
  date_from: string;
  date_to: string;
  total_disbursements: number;
  total_amount: number;
  by_channel: { channel: string; count: number; amount: number }[];
  by_date: { date: string; count: number; amount: number }[];
}
export interface CollectionReportResponse {
  date_from: string;
  date_to: string;
  total_collections: number;
  total_amount: number;
  principal_collected: number;
  interest_collected: number;
  penalty_collected: number;
  on_time_payments: number;
  late_payments: number;
  collection_efficiency: number;
  by_date: { date: string; count: number; amount: number }[];
}
export interface RiskAnalysisReportResponse {
  date_from: string;
  date_to: string;
  total_assessments: number;
  avg_credit_score: number;
  avg_risk_score: number;
  by_risk_grade: { grade: string; count: number; percentage: number }[];
  fraud_flags_count: number;
  duplicate_applications_count: number;
  manual_review_count: number;
}
export interface NotificationResponse {
  id: string;
  user_id: string;
  notification_type: NotificationType;
  title: string;
  message: string;
  entity_type: string | null;
  entity_id: string | null;
  status: NotificationStatus;
  read_at: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface NotificationListParams {
  user_id?: string;
  status?: NotificationStatus;
  notification_type?: NotificationType;
  page?: number;
  page_size?: number;
}