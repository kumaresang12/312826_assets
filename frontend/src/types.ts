export const CUSTOMER_STATUS_OPTIONS = ['active', 'inactive', 'blocked'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];
export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business', 'professional', 'retired', 'student', 'homemaker'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed', 'closed'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const CHANNEL_OPTIONS = ['web', 'mobile', 'api'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];
export const PURPOSE_OPTIONS = ['medical', 'education', 'wedding', 'travel', 'home_renovation', 'debt_consolidation', 'business', 'other'] as const;
export type Purpose = typeof PURPOSE_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['pan_card', 'aadhaar_card', 'salary_slip', 'bank_statement', 'address_proof', 'photo', 'signature', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const RISK_GRADE_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
export type RiskGrade = typeof RISK_GRADE_OPTIONS[number];
export const RECOMMENDATION_OPTIONS = ['approve', 'review', 'reject'] as const;
export type Recommendation = typeof RECOMMENDATION_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'escalated', 'conditional'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export const APPROVAL_LEVEL_OPTIONS = ['auto', 'manager', 'director', 'committee'] as const;
export type ApprovalLevel = typeof APPROVAL_LEVEL_OPTIONS[number];
export const DECISION_OPTIONS = ['approved', 'rejected', 'conditional'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export const DISBURSEMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed', 'reversed'] as const;
export type DisbursementStatus = typeof DISBURSEMENT_STATUS_OPTIONS[number];
export const DISBURSEMENT_CHANNEL_OPTIONS = ['neft', 'rtgs', 'imps'] as const;
export type DisbursementChannel = typeof DISBURSEMENT_CHANNEL_OPTIONS[number];
export const EMI_SCHEDULE_STATUS_OPTIONS = ['active', 'completed', 'defaulted'] as const;
export type EmiScheduleStatus = typeof EMI_SCHEDULE_STATUS_OPTIONS[number];
export const INSTALLMENT_STATUS_OPTIONS = ['pending', 'paid', 'overdue', 'partially_paid'] as const;
export type InstallmentStatus = typeof INSTALLMENT_STATUS_OPTIONS[number];
export const NACH_STATUS_OPTIONS = ['pending', 'active', 'cancelled', 'failed'] as const;
export type NachStatus = typeof NACH_STATUS_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'reversed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const PAYMENT_TYPE_OPTIONS = ['emi', 'prepayment', 'foreclosure', 'penalty'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];
export const PAYMENT_MODE_OPTIONS = ['nach', 'upi', 'neft', 'rtgs', 'cash', 'cheque'] as const;
export type PaymentMode = typeof PAYMENT_MODE_OPTIONS[number];
export const ACTIVE_LOAN_STATUS_OPTIONS = ['active', 'closed', 'defaulted', 'written_off'] as const;
export type ActiveLoanStatus = typeof ACTIVE_LOAN_STATUS_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['customer', 'loan_application', 'risk_assessment', 'approval', 'disbursement', 'payment'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const ACTION_OPTIONS = ['create', 'update', 'delete', 'status_change', 'view'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['payment_reminder', 'payment_overdue', 'application_status', 'approval_required', 'disbursement_complete'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_STATUS_OPTIONS = ['pending', 'sent', 'failed', 'read'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];
export const NOTIFICATION_CHANNEL_OPTIONS = ['email', 'sms', 'push', 'in_app'] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNEL_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['admin', 'manager', 'director', 'officer', 'viewer'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const PERIOD_OPTIONS = ['daily', 'weekly', 'monthly'] as const;
export type Period = typeof PERIOD_OPTIONS[number];
export const DELINQUENCY_BUCKET_OPTIONS = ['0-30', '31-60', '61-90', '90+'] as const;
export type DelinquencyBucket = typeof DELINQUENCY_BUCKET_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  mobile_number_masked: string;
  date_of_birth: string;
  gender: Gender | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  employment_type: EmploymentType | null;
  employer_name: string | null;
  monthly_income: number | null;
  status: CustomerStatus;
  kyc_status: KycStatus;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreate {
  full_name: string;
  email: string;
  mobile_number: string;
  date_of_birth: string;
  gender?: Gender;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  employer_name?: string;
  monthly_income?: number;
}
export interface CustomerUpdate {
  full_name?: string;
  email?: string;
  mobile_number?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  employer_name?: string;
  monthly_income?: number;
  status?: CustomerStatus;
}
export interface KycResponse {
  id: string;
  customer_id: string;
  pan_number_masked: string;
  aadhaar_number_masked: string;
  pan_name: string | null;
  aadhaar_name: string | null;
  pan_verified: boolean;
  aadhaar_verified: boolean;
  verification_status: VerificationStatus;
  rejection_reason: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface KycCreate {
  pan_number: string;
  aadhaar_number: string;
  pan_name?: string;
  aadhaar_name?: string;
  address_as_per_aadhaar?: string;
}
export interface KycUpdate {
  pan_name?: string;
  aadhaar_name?: string;
  address_as_per_aadhaar?: string;
}
export interface KycVerify {
  verification_status: 'verified' | 'rejected';
  rejection_reason?: string;
}
export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  requested_amount: number;
  approved_amount: number | null;
  tenure_months: number;
  interest_rate: number | null;
  purpose: Purpose;
  purpose_details: string | null;
  channel: Channel;
  status: LoanStatus;
  rejection_reason: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  documents_count: number;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreate {
  customer_id: string;
  requested_amount: number;
  tenure_months: number;
  purpose: Purpose;
  purpose_details?: string;
  channel: Channel;
  is_draft?: boolean;
}
export interface LoanApplicationUpdate {
  requested_amount?: number;
  tenure_months?: number;
  purpose?: Purpose;
  purpose_details?: string;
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
  rejection_reason: string | null;
  uploaded_at: string;
}
export interface DocumentCreate {
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type?: 'application/pdf' | 'image/jpeg' | 'image/png';
}
export interface RiskAssessmentResponse {
  id: string;
  application_id: string;
  application_number: string;
  credit_score: number | null;
  credit_score_source: string | null;
  risk_score: number | null;
  risk_grade: RiskGrade | null;
  debt_to_income_ratio: number | null;
  existing_obligations: number | null;
  fraud_flag: boolean;
  fraud_indicators: string[];
  duplicate_application_flag: boolean;
  income_verified: boolean;
  employment_verified: boolean;
  recommendation: Recommendation | null;
  recommended_amount: number | null;
  recommended_rate: number | null;
  risk_factors: string[];
  assessment_notes: string | null;
  assessed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface RiskAssessmentCreate {
  application_id: string;
}
export interface ApprovalResponse {
  id: string;
  application_id: string;
  application_number: string;
  customer_name: string;
  requested_amount: number;
  approval_level: ApprovalLevel;
  status: ApprovalStatus;
  assigned_to: string | null;
  assigned_to_name: string | null;
  approved_amount: number | null;
  approved_rate: number | null;
  approved_tenure: number | null;
  conditions: string[];
  rejection_reason: string | null;
  decision_notes: string | null;
  sla_due_date: string | null;
  sla_breached: boolean;
  decided_at: string | null;
  decided_by: string | null;
  decided_by_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApprovalDecision {
  decision: Decision;
  approved_amount?: number;
  approved_rate?: number;
  approved_tenure?: number;
  conditions?: string[];
  rejection_reason?: string;
  decision_notes?: string;
}
export interface EscalateApproval {
  escalation_reason: string;
  target_level?: 'manager' | 'director' | 'committee';
}
export interface AssignApproval {
  assigned_to: string;
}
export interface DisbursementResponse {
  id: string;
  disbursement_number: string;
  application_id: string;
  application_number: string;
  customer_name: string;
  amount: number;
  channel: DisbursementChannel;
  beneficiary_account_masked: string;
  beneficiary_ifsc: string;
  beneficiary_name: string;
  status: DisbursementStatus;
  bank_reference_number: string | null;
  failure_reason: string | null;
  reversal_reason: string | null;
  scheduled_date: string | null;
  processed_at: string | null;
  aml_check_passed: boolean;
  account_verified: boolean;
  created_at: string;
  updated_at: string;
}
export interface DisbursementCreate {
  application_id: string;
  amount: number;
  channel: DisbursementChannel;
  beneficiary_account_number: string;
  beneficiary_ifsc: string;
  beneficiary_name: string;
  scheduled_date?: string;
}
export interface ReverseDisbursement {
  reversal_reason: string;
}
export interface AccountVerificationResponse {
  verified: boolean;
  account_holder_name: string;
  verification_status: 'verified' | 'failed' | 'pending';
}
export interface EmiScheduleResponse {
  id: string;
  application_id: string;
  loan_number: string;
  customer_name: string;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  total_interest: number;
  total_payment: number;
  start_date: string;
  end_date: string;
  emi_day: number;
  status: EmiScheduleStatus;
  emis_paid: number;
  emis_remaining: number;
  principal_paid: number;
  interest_paid: number;
  principal_outstanding: number;
  nach_mandate_id: string | null;
  nach_status: NachStatus | null;
  created_at: string;
  updated_at: string;
}
export interface EmiScheduleCreate {
  application_id: string;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  start_date: string;
  emi_day?: number;
}
export interface EmiInstallmentResponse {
  id: string;
  schedule_id: string;
  installment_number: number;
  due_date: string;
  emi_amount: number;
  principal_component: number;
  interest_component: number;
  opening_balance: number;
  closing_balance: number;
  amount_paid: number;
  penalty_amount: number;
  status: InstallmentStatus;
  paid_date: string | null;
  days_overdue: number;
}
export interface EmiCalculateRequest {
  principal: number;
  interest_rate: number;
  tenure_months: number;
}
export interface EmiCalculateResponse {
  emi_amount: number;
  total_interest: number;
  total_payment: number;
}
export interface PaymentResponse {
  id: string;
  payment_number: string;
  application_id: string;
  loan_number: string;
  customer_name: string;
  schedule_id: string | null;
  installment_id: string | null;
  installment_number: number | null;
  amount: number;
  principal_component: number | null;
  interest_component: number | null;
  penalty_component: number | null;
  payment_type: PaymentType;
  payment_mode: PaymentMode;
  payment_reference: string | null;
  status: PaymentStatus;
  failure_reason: string | null;
  payment_date: string;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  application_id: string;
  schedule_id?: string;
  installment_id?: string;
  amount: number;
  payment_type: PaymentType;
  payment_mode: PaymentMode;
  payment_reference?: string;
  payment_date: string;
}
export interface PaymentReceiptResponse {
  receipt_number: string;
  payment_id: string;
  loan_number: string;
  customer_name: string;
  payment_date: string;
  amount: number;
  payment_mode: PaymentMode;
  payment_reference: string | null;
  principal_component: number | null;
  interest_component: number | null;
  penalty_component: number | null;
  outstanding_after_payment: number | null;
  generated_at: string;
}
export interface LoanResponse {
  id: string;
  loan_number: string;
  application_id: string;
  customer_id: string;
  customer_name: string;
  disbursed_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  disbursement_date: string;
  first_emi_date: string;
  last_emi_date: string;
  status: ActiveLoanStatus;
  principal_outstanding: number;
  interest_outstanding: number;
  penalty_outstanding: number;
  total_outstanding: number;
  emis_paid: number;
  emis_remaining: number;
  next_emi_date: string | null;
  next_emi_amount: number | null;
  dpd: number;
  created_at: string;
  updated_at: string;
}
export interface LoanStatementResponse {
  loan_id: string;
  loan_number: string;
  customer_name: string;
  statement_from: string;
  statement_to: string;
  opening_balance: number;
  closing_balance: number;
  total_debits: number;
  total_credits: number;
  transactions: Array<{
    date: string;
    description: string;
    debit: number;
    credit: number;
    balance: number;
    reference: string;
  }>;
  generated_at: string;
}
export interface ForeclosureQuoteResponse {
  loan_id: string;
  quote_date: string;
  principal_outstanding: number;
  interest_due: number;
  penalty_due: number;
  foreclosure_charges: number;
  total_amount: number;
  valid_until: string;
}
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: Action;
  performed_by: string;
  performed_by_name: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}
export interface DashboardStats {
  total_applications: number;
  pending_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_disbursed_amount: number;
  total_outstanding: number;
  total_collections_mtd: number;
  active_loans: number;
  delinquent_loans: number;
  npa_amount: number;
  approval_rate: number;
  average_ticket_size: number;
  average_processing_time_hours: number;
  pending_approvals: number;
  pending_disbursements: number;
  overdue_emis: number;
}
export interface ApplicationsTrendData {
  period: string;
  applications: number;
  approved: number;
  rejected: number;
  disbursed_amount: number;
}
export interface RiskDistributionData {
  grade: string;
  count: number;
  percentage: number;
}
export interface NotificationResponse {
  id: string;
  recipient_id: string;
  recipient_name: string;
  type: NotificationType;
  channel: NotificationChannel;
  subject: string;
  content: string;
  status: NotificationStatus;
  failure_reason: string | null;
  scheduled_at: string | null;
  sent_at: string | null;
  read_at: string | null;
  created_at: string;
}
export interface NotificationCreate {
  recipient_id: string;
  type: NotificationType;
  channel: NotificationChannel;
  subject: string;
  content: string;
  scheduled_at?: string;
}
export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  department: string | null;
  mobile_number: string | null;
  status: UserStatus;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  email: string;
  full_name: string;
  role: UserRole;
  department?: string;
  mobile_number?: string;
}
export interface UserUpdate {
  full_name?: string;
  role?: UserRole;
  department?: string;
  mobile_number?: string;
  status?: UserStatus;
}
export interface DisbursementSummaryReport {
  from_date: string;
  to_date: string;
  total_disbursements: number;
  total_amount: number;
  by_channel: Array<{ channel: string; count: number; amount: number }>;
  by_period: Array<{ period: string; count: number; amount: number }>;
}
export interface CollectionSummaryReport {
  from_date: string;
  to_date: string;
  total_collections: number;
  total_amount: number;
  principal_collected: number;
  interest_collected: number;
  penalty_collected: number;
  by_mode: Array<{ mode: string; count: number; amount: number }>;
  by_period: Array<{ period: string; count: number; amount: number }>;
}
export interface DelinquencyReport {
  as_of_date: string;
  total_delinquent_loans: number;
  total_delinquent_amount: number;
  by_bucket: Array<{
    bucket: string;
    loan_count: number;
    principal_outstanding: number;
    percentage_of_portfolio: number;
  }>;
}
export interface PortfolioSummaryReport {
  as_of_date: string;
  total_loans: number;
  active_loans: number;
  total_portfolio_value: number;
  total_outstanding: number;
  average_loan_size: number;
  average_interest_rate: number;
  average_tenure_months: number;
  npa_percentage: number;
  collection_efficiency: number;
}
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  kyc_status?: KycStatus;
  sort_by?: 'created_at' | 'full_name' | 'email';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LoanApplicationListParams {
  search?: string;
  status?: LoanStatus;
  channel?: Channel;
  customer_id?: string;
  min_amount?: number;
  max_amount?: number;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at' | 'application_number' | 'requested_amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RiskAssessmentListParams {
  application_id?: string;
  risk_grade?: RiskGrade;
  recommendation?: Recommendation;
  fraud_flag?: boolean;
  min_score?: number;
  max_score?: number;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at' | 'risk_score' | 'credit_score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApprovalListParams {
  application_id?: string;
  status?: ApprovalStatus;
  approval_level?: ApprovalLevel;
  assigned_to?: string;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at' | 'sla_due_date' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DisbursementListParams {
  application_id?: string;
  status?: DisbursementStatus;
  channel?: DisbursementChannel;
  from_date?: string;
  to_date?: string;
  min_amount?: number;
  max_amount?: number;
  sort_by?: 'created_at' | 'amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EmiScheduleListParams {
  application_id?: string;
  customer_id?: string;
  status?: EmiScheduleStatus;
  sort_by?: 'created_at' | 'start_date' | 'emi_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InstallmentListParams {
  status?: InstallmentStatus;
  from_date?: string;
  to_date?: string;
}
export interface PaymentListParams {
  application_id?: string;
  customer_id?: string;
  schedule_id?: string;
  status?: PaymentStatus;
  payment_type?: PaymentType;
  payment_mode?: PaymentMode;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at' | 'payment_date' | 'amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LoanListParams {
  customer_id?: string;
  status?: ActiveLoanStatus;
  search?: string;
  min_outstanding?: number;
  max_outstanding?: number;
  sort_by?: 'created_at' | 'loan_number' | 'outstanding_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  entity_id?: string;
  action?: Action;
  performed_by?: string;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface NotificationListParams {
  recipient_id?: string;
  type?: NotificationType;
  status?: NotificationStatus;
  channel?: NotificationChannel;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  page?: number;
  page_size?: number;
}