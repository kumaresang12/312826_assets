export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const GENDER_OPTIONS = ['MALE', 'FEMALE', 'OTHER'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const KYC_STATUS_OPTIONS = ['PENDING', 'VERIFIED', 'REJECTED'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];
export const ADDRESS_TYPE_OPTIONS = ['PERMANENT', 'CURRENT', 'OFFICE'] as const;
export type AddressType = typeof ADDRESS_TYPE_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['SALARIED', 'SELF_EMPLOYED', 'BUSINESS', 'PROFESSIONAL', 'RETIRED', 'UNEMPLOYED'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['MEDICAL', 'EDUCATION', 'WEDDING', 'HOME_RENOVATION', 'TRAVEL', 'DEBT_CONSOLIDATION', 'BUSINESS', 'OTHER'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const CHANNEL_OPTIONS = ['WEB', 'MOBILE', 'API', 'BRANCH'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'PENDING_DOCUMENTS', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['PAN_CARD', 'AADHAAR_CARD', 'SALARY_SLIP', 'BANK_STATEMENT', 'ITR', 'ADDRESS_PROOF', 'PHOTO', 'OTHER'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['PENDING', 'VERIFIED', 'REJECTED'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const RISK_GRADE_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
export type RiskGrade = typeof RISK_GRADE_OPTIONS[number];
export const ASSESSMENT_STATUS_OPTIONS = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED'] as const;
export type AssessmentStatus = typeof ASSESSMENT_STATUS_OPTIONS[number];
export const RECOMMENDATION_OPTIONS = ['APPROVE', 'REJECT', 'MANUAL_REVIEW'] as const;
export type Recommendation = typeof RECOMMENDATION_OPTIONS[number];
export const BUREAU_OPTIONS = ['EQUIFAX', 'EXPERIAN', 'CIBIL', 'CRIF'] as const;
export type Bureau = typeof BUREAU_OPTIONS[number];
export const SCORE_BAND_OPTIONS = ['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'VERY_POOR'] as const;
export type ScoreBand = typeof SCORE_BAND_OPTIONS[number];
export const WORKFLOW_STATUS_OPTIONS = ['PENDING', 'IN_PROGRESS', 'APPROVED', 'REJECTED', 'ESCALATED', 'CANCELLED'] as const;
export type WorkflowStatus = typeof WORKFLOW_STATUS_OPTIONS[number];
export const APPROVAL_LEVEL_OPTIONS = ['AUTO', 'JUNIOR_OFFICER', 'SENIOR_OFFICER', 'BRANCH_MANAGER', 'REGIONAL_HEAD'] as const;
export type ApprovalLevel = typeof APPROVAL_LEVEL_OPTIONS[number];
export const STEP_STATUS_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED', 'SKIPPED'] as const;
export type StepStatus = typeof STEP_STATUS_OPTIONS[number];
export const REJECTION_REASON_OPTIONS = ['LOW_CREDIT_SCORE', 'HIGH_DEBT_BURDEN', 'INSUFFICIENT_INCOME', 'EMPLOYMENT_INSTABILITY', 'FRAUD_DETECTED', 'INCOMPLETE_DOCUMENTS', 'POLICY_VIOLATION', 'OTHER'] as const;
export type RejectionReason = typeof REJECTION_REASON_OPTIONS[number];
export const DISBURSEMENT_STATUS_OPTIONS = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REVERSED'] as const;
export type DisbursementStatus = typeof DISBURSEMENT_STATUS_OPTIONS[number];
export const DISBURSEMENT_CHANNEL_OPTIONS = ['NEFT', 'RTGS', 'IMPS'] as const;
export type DisbursementChannel = typeof DISBURSEMENT_CHANNEL_OPTIONS[number];
export const ACCOUNT_TYPE_OPTIONS = ['SAVINGS', 'CURRENT'] as const;
export type AccountType = typeof ACCOUNT_TYPE_OPTIONS[number];
export const BENEFICIARY_VERIFICATION_OPTIONS = ['PENDING', 'VERIFIED', 'FAILED'] as const;
export type BeneficiaryVerification = typeof BENEFICIARY_VERIFICATION_OPTIONS[number];
export const EMI_STATUS_OPTIONS = ['SCHEDULED', 'PENDING', 'PROCESSING', 'PAID', 'FAILED', 'OVERDUE', 'WAIVED'] as const;
export type EmiStatus = typeof EMI_STATUS_OPTIONS[number];
export const PAYMENT_MODE_OPTIONS = ['NACH', 'UPI', 'NETBANKING', 'CASH', 'CHEQUE'] as const;
export type PaymentMode = typeof PAYMENT_MODE_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['INITIATED', 'PROCESSING', 'SUCCESS', 'FAILED', 'REVERSED'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['ACTIVE', 'CLOSED', 'DEFAULTED', 'WRITTEN_OFF'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const PREPAYMENT_TYPE_OPTIONS = ['PARTIAL', 'FULL'] as const;
export type PrepaymentType = typeof PREPAYMENT_TYPE_OPTIONS[number];
export const PREPAYMENT_STATUS_OPTIONS = ['PROCESSING', 'COMPLETED', 'FAILED'] as const;
export type PrepaymentStatus = typeof PREPAYMENT_STATUS_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['EMAIL', 'SMS', 'PUSH', 'IN_APP'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_STATUS_OPTIONS = ['PENDING', 'SENT', 'DELIVERED', 'FAILED', 'READ'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['LOAN_APPLICATION', 'APPROVAL_WORKFLOW', 'DISBURSEMENT', 'EMI_PAYMENT', 'CUSTOMER'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'STATUS_CHANGE', 'APPROVAL', 'REJECTION'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const CHECK_STATUS_OPTIONS = ['PENDING', 'PASSED', 'FAILED'] as const;
export type CheckStatus = typeof CHECK_STATUS_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  mobile_number_masked: string;
  date_of_birth: string;
  pan_number_masked: string;
  gender: Gender;
  kyc_status: KycStatus;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreateRequest {
  full_name: string;
  email: string;
  mobile_number: string;
  date_of_birth: string;
  pan_number: string;
  aadhaar_number_hash?: string;
  gender?: Gender;
}
export interface CustomerUpdateRequest {
  full_name?: string;
  email?: string;
  mobile_number?: string;
  gender?: Gender;
  kyc_status?: KycStatus;
}
export interface CustomerListResponse {
  items: CustomerResponse[];
  pagination: PaginationMeta;
}
export interface CustomerListParams {
  search?: string;
  kyc_status?: KycStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface CustomerAddressResponse {
  id: string;
  customer_id: string;
  address_type: AddressType;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  pincode: string;
  is_primary: boolean;
  created_at: string;
}
export interface CustomerAddressCreateRequest {
  address_type: AddressType;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  pincode: string;
  is_primary?: boolean;
}
export interface CustomerEmploymentResponse {
  id: string;
  customer_id: string;
  employment_type: EmploymentType;
  employer_name: string;
  designation: string | null;
  employment_start_date: string | null;
  monthly_income: number;
  office_email: string | null;
  office_phone: string | null;
  years_in_current_job: number;
  created_at: string;
  updated_at: string;
}
export interface CustomerEmploymentCreateRequest {
  employment_type: EmploymentType;
  employer_name: string;
  designation?: string;
  employment_start_date?: string;
  monthly_income: number;
  office_email?: string;
  office_phone?: string;
}
export interface CustomerEmploymentUpdateRequest {
  employment_type?: EmploymentType;
  employer_name?: string;
  designation?: string;
  employment_start_date?: string;
  monthly_income?: number;
  office_email?: string;
  office_phone?: string;
}
export interface CustomerFinancialDetailsResponse {
  id: string;
  customer_id: string;
  bank_name: string;
  account_number_masked: string;
  ifsc_code: string;
  existing_loans_count: number;
  existing_emi_amount: number;
  credit_card_limit: number | null;
  credit_card_outstanding: number | null;
  debt_to_income_ratio: number;
  created_at: string;
  updated_at: string;
}
export interface CustomerFinancialDetailsCreateRequest {
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  existing_loans_count?: number;
  existing_emi_amount?: number;
  credit_card_limit?: number;
  credit_card_outstanding?: number;
}
export interface CustomerFinancialDetailsUpdateRequest {
  bank_name?: string;
  account_number?: string;
  ifsc_code?: string;
  existing_loans_count?: number;
  existing_emi_amount?: number;
  credit_card_limit?: number;
  credit_card_outstanding?: number;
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
  purpose: LoanPurpose;
  channel: Channel;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreateRequest {
  customer_id: string;
  requested_amount: number;
  tenure_months: number;
  purpose: LoanPurpose;
  channel: Channel;
  is_draft?: boolean;
}
export interface LoanApplicationUpdateRequest {
  requested_amount?: number;
  tenure_months?: number;
  purpose?: LoanPurpose;
}
export interface LoanApplicationDocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size: number;
  content_type: string;
  s3_key: string;
  verification_status: VerificationStatus;
  upload_url: string | null;
  created_at: string;
}
export interface RiskAssessmentResponse {
  id: string;
  application_id: string;
  risk_score: number;
  risk_grade: RiskGrade;
  credit_score_component: number;
  income_stability_component: number;
  debt_burden_component: number;
  behavioral_component: number;
  fraud_risk_component: number;
  fraud_flag: boolean;
  duplicate_application_flag: boolean;
  assessment_status: AssessmentStatus;
  recommendation: Recommendation;
  created_at: string;
}
export interface LoanApplicationDetailResponse {
  id: string;
  application_number: string;
  customer: CustomerResponse;
  requested_amount: number;
  approved_amount: number | null;
  tenure_months: number;
  interest_rate: number | null;
  calculated_emi: number | null;
  purpose: string;
  channel: string;
  status: string;
  rejection_reason: string | null;
  documents: LoanApplicationDocumentResponse[];
  risk_assessment: RiskAssessmentResponse;
  approval_workflow: ApprovalWorkflowResponse;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationListResponse {
  items: LoanApplicationResponse[];
  pagination: PaginationMeta;
}
export interface LoanApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  channel?: Channel;
  min_amount?: number;
  max_amount?: number;
  from_date?: string;
  to_date?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface LoanApplicationDocumentCreateRequest {
  document_type: DocumentType;
  file_name: string;
  file_size: number;
  content_type: string;
}
export interface RiskAssessmentCreateRequest {
  application_id: string;
}
export interface RiskAssessmentDetailResponse {
  id: string;
  application_id: string;
  application_number: string;
  customer_name: string;
  risk_score: number;
  risk_grade: string;
  credit_score_component: number;
  income_stability_component: number;
  debt_burden_component: number;
  behavioral_component: number;
  fraud_risk_component: number;
  fraud_flag: boolean;
  fraud_indicators: string[];
  duplicate_application_flag: boolean;
  assessment_status: string;
  recommendation: string;
  credit_score: CreditScoreResponse;
  created_at: string;
}
export interface RiskAssessmentListResponse {
  items: RiskAssessmentResponse[];
  pagination: PaginationMeta;
}
export interface RiskAssessmentListParams {
  application_id?: string;
  risk_grade?: RiskGrade;
  min_score?: number;
  max_score?: number;
  fraud_flag?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface CreditScoreResponse {
  id: string;
  customer_id: string;
  bureau: Bureau;
  score: number;
  score_band: ScoreBand;
  active_accounts: number;
  total_outstanding: number;
  overdue_accounts: number;
  enquiries_last_6_months: number;
  fetched_at: string;
  expires_at: string;
  created_at: string;
}
export interface CreditScoreFetchRequest {
  customer_id: string;
  bureau: Bureau;
}
export interface CreditScoreListResponse {
  items: CreditScoreResponse[];
  pagination: PaginationMeta;
}
export interface CreditScoreListParams {
  customer_id?: string;
  bureau?: Bureau;
  min_score?: number;
  max_score?: number;
  page?: number;
  page_size?: number;
}
export interface ApprovalWorkflowResponse {
  id: string;
  application_id: string;
  application_number: string;
  requested_amount: number;
  status: WorkflowStatus;
  current_level: ApprovalLevel;
  required_level: ApprovalLevel;
  approved_amount: number | null;
  approved_interest_rate: number | null;
  created_at: string;
  updated_at: string;
}
export interface ApprovalStepResponse {
  id: string;
  workflow_id: string;
  step_number: number;
  approval_level: ApprovalLevel;
  status: StepStatus;
  approver_id: string | null;
  approver_name: string | null;
  comments: string | null;
  decided_at: string | null;
  created_at: string;
}
export interface ApprovalWorkflowDetailResponse {
  id: string;
  application_id: string;
  application_number: string;
  customer_name: string;
  requested_amount: number;
  status: string;
  current_level: string;
  required_level: string;
  approved_amount: number | null;
  approved_interest_rate: number | null;
  steps: ApprovalStepResponse[];
  risk_assessment: RiskAssessmentResponse;
  created_at: string;
  updated_at: string;
}
export interface ApprovalWorkflowListResponse {
  items: ApprovalWorkflowResponse[];
  pagination: PaginationMeta;
}
export interface ApprovalWorkflowListParams {
  application_id?: string;
  status?: WorkflowStatus;
  current_level?: ApprovalLevel;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ApprovalWorkflowCreateRequest {
  application_id: string;
}
export interface ApprovalDecisionRequest {
  approver_id: string;
  approved_amount?: number;
  approved_interest_rate?: number;
  comments?: string;
}
export interface RejectionRequest {
  approver_id: string;
  rejection_reason: RejectionReason;
  comments?: string;
}
export interface EscalationRequest {
  escalated_by: string;
  escalation_reason: string;
}
export interface ApprovalRuleResponse {
  id: string;
  rule_name: string;
  description: string | null;
  approval_level: ApprovalLevel;
  min_amount: number;
  max_amount: number;
  min_credit_score: number | null;
  max_risk_grade: string | null;
  is_active: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
}
export interface ApprovalRuleCreateRequest {
  rule_name: string;
  description?: string;
  approval_level: ApprovalLevel;
  min_amount: number;
  max_amount: number;
  min_credit_score?: number;
  max_risk_grade?: RiskGrade;
  is_active?: boolean;
  priority?: number;
}
export interface ApprovalRuleUpdateRequest {
  rule_name?: string;
  description?: string;
  min_amount?: number;
  max_amount?: number;
  min_credit_score?: number;
  max_risk_grade?: RiskGrade;
  is_active?: boolean;
  priority?: number;
}
export interface ApprovalRuleListResponse {
  items: ApprovalRuleResponse[];
  pagination: PaginationMeta;
}
export interface ApprovalRuleListParams {
  is_active?: boolean;
  approval_level?: ApprovalLevel;
  page?: number;
  page_size?: number;
}
export interface DisbursementResponse {
  id: string;
  transaction_reference: string;
  application_id: string;
  application_number: string;
  beneficiary_id: string;
  amount: number;
  channel: DisbursementChannel;
  status: DisbursementStatus;
  bank_reference_number: string | null;
  failure_reason: string | null;
  retry_count: number;
  initiated_at: string;
  completed_at: string | null;
  created_at: string;
}
export interface BeneficiaryResponse {
  id: string;
  customer_id: string;
  account_holder_name: string;
  account_number_masked: string;
  ifsc_code: string;
  bank_name: string;
  branch_name: string | null;
  account_type: AccountType;
  is_verified: boolean;
  verification_status: BeneficiaryVerification;
  verified_at: string | null;
  created_at: string;
}
export interface DisbursementDetailResponse {
  id: string;
  transaction_reference: string;
  application_id: string;
  application_number: string;
  customer_name: string;
  beneficiary: BeneficiaryResponse;
  amount: number;
  channel: string;
  status: string;
  bank_reference_number: string | null;
  failure_reason: string | null;
  retry_count: number;
  aml_check_status: CheckStatus;
  kyc_check_status: CheckStatus;
  initiated_at: string;
  completed_at: string | null;
  created_at: string;
}
export interface DisbursementListResponse {
  items: DisbursementResponse[];
  pagination: PaginationMeta;
}
export interface DisbursementListParams {
  application_id?: string;
  status?: DisbursementStatus;
  channel?: DisbursementChannel;
  from_date?: string;
  to_date?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DisbursementCreateRequest {
  application_id: string;
  beneficiary_id: string;
  amount: number;
  preferred_channel?: DisbursementChannel;
}
export interface BeneficiaryCreateRequest {
  customer_id: string;
  account_holder_name: string;
  account_number: string;
  ifsc_code: string;
  bank_name: string;
  branch_name?: string;
  account_type?: AccountType;
}
export interface BeneficiaryUpdateRequest {
  account_holder_name?: string;
  branch_name?: string;
}
export interface BeneficiaryListResponse {
  items: BeneficiaryResponse[];
  pagination: PaginationMeta;
}
export interface BeneficiaryListParams {
  customer_id?: string;
  is_verified?: boolean;
  page?: number;
  page_size?: number;
}
export interface EMIScheduleResponse {
  id: string;
  loan_id: string;
  installment_number: number;
  due_date: string;
  emi_amount: number;
  principal_component: number;
  interest_component: number;
  outstanding_principal: number;
  status: EmiStatus;
  paid_amount: number | null;
  paid_date: string | null;
  penalty_amount: number;
  days_overdue: number;
  created_at: string;
}
export interface EMIScheduleGenerateRequest {
  loan_id: string;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  start_date: string;
}
export interface EMIScheduleListResponse {
  items: EMIScheduleResponse[];
  pagination: PaginationMeta;
}
export interface EMIScheduleListParams {
  loan_id?: string;
  status?: EmiStatus;
  from_date?: string;
  to_date?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface EMIPaymentResponse {
  id: string;
  schedule_id: string;
  loan_id: string;
  amount: number;
  payment_mode: PaymentMode;
  payment_reference: string | null;
  status: PaymentStatus;
  failure_reason: string | null;
  payment_date: string;
  created_at: string;
}
export interface EMIPaymentCreateRequest {
  schedule_id: string;
  amount: number;
  payment_mode: PaymentMode;
  payment_reference?: string;
}
export interface EMIPaymentListResponse {
  items: EMIPaymentResponse[];
  pagination: PaginationMeta;
}
export interface EMIPaymentListParams {
  schedule_id?: string;
  loan_id?: string;
  status?: PaymentStatus;
  payment_mode?: PaymentMode;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}
export interface LoanResponse {
  id: string;
  loan_number: string;
  application_id: string;
  customer_id: string;
  customer_name: string;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  outstanding_balance: number;
  status: LoanStatus;
  disbursement_date: string;
  next_emi_date: string | null;
  emis_paid: number;
  emis_remaining: number;
  created_at: string;
}
export interface LoanDetailResponse {
  id: string;
  loan_number: string;
  application_id: string;
  customer: CustomerResponse;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  total_interest_payable: number;
  total_amount_payable: number;
  outstanding_balance: number;
  principal_paid: number;
  interest_paid: number;
  status: string;
  disbursement_date: string;
  maturity_date: string;
  next_emi_date: string | null;
  emis_paid: number;
  emis_remaining: number;
  overdue_amount: number;
  dpd: number;
  emi_schedule: EMIScheduleResponse[];
  created_at: string;
}
export interface LoanListResponse {
  items: LoanResponse[];
  pagination: PaginationMeta;
}
export interface LoanListParams {
  customer_id?: string;
  status?: LoanStatus;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface PrepaymentRequest {
  amount: number;
  payment_mode: PaymentMode;
  payment_reference?: string;
  prepayment_type?: PrepaymentType;
}
export interface PrepaymentResponse {
  id: string;
  loan_id: string;
  amount: number;
  prepayment_type: string;
  principal_reduced: number;
  new_outstanding_balance: number;
  new_emi_amount: number | null;
  new_tenure_months: number | null;
  foreclosure_charges: number;
  status: PrepaymentStatus;
  created_at: string;
}
export interface LoanStatusHistoryResponse {
  id: string;
  loan_id: string;
  from_status: string | null;
  to_status: string;
  reason: string | null;
  changed_by: string | null;
  created_at: string;
}
export interface NotificationResponse {
  id: string;
  customer_id: string;
  type: NotificationType;
  template_code: string;
  subject: string | null;
  content: string;
  status: NotificationStatus;
  is_read: boolean;
  read_at: string | null;
  sent_at: string | null;
  created_at: string;
}
export interface NotificationCreateRequest {
  customer_id: string;
  type: NotificationType;
  template_code: string;
  subject?: string;
  variables?: Record<string, string>;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
}
export interface NotificationListParams {
  customer_id?: string;
  type?: NotificationType;
  status?: NotificationStatus;
  is_read?: boolean;
  page?: number;
  page_size?: number;
}
export interface DashboardSummaryResponse {
  total_applications: number;
  pending_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_disbursed_amount: number;
  total_outstanding_amount: number;
  total_active_loans: number;
  total_customers: number;
  average_loan_amount: number;
  approval_rate: number;
  npa_percentage: number;
  collection_efficiency: number;
  pending_disbursements: number;
  overdue_emis: number;
}
export interface ApplicationTrendDataPoint {
  date: string;
  total_applications: number;
  approved: number;
  rejected: number;
  pending: number;
}
export interface ApplicationTrendsResponse {
  period: string;
  data_points: ApplicationTrendDataPoint[];
}
export interface ChannelStats {
  channel: string;
  amount: number;
  count: number;
}
export interface DisbursementDataPoint {
  date: string;
  amount: number;
  count: number;
}
export interface DisbursementStatsResponse {
  period: string;
  total_disbursed: number;
  total_transactions: number;
  average_disbursement: number;
  by_channel: ChannelStats[];
  data_points: DisbursementDataPoint[];
}
export interface DPDBucket {
  bucket: string;
  count: number;
  amount: number;
}
export interface CollectionPerformanceResponse {
  period: string;
  total_due: number;
  total_collected: number;
  collection_rate: number;
  overdue_amount: number;
  dpd_buckets: DPDBucket[];
}
export interface StatusBreakdown {
  status: string;
  count: number;
  amount: number;
}
export interface TenureBreakdown {
  tenure_range: string;
  count: number;
  amount: number;
}
export interface LoanPortfolioReportResponse {
  as_of_date: string;
  total_portfolio_value: number;
  total_active_loans: number;
  average_loan_size: number;
  weighted_average_rate: number;
  by_status: StatusBreakdown[];
  by_tenure: TenureBreakdown[];
}
export interface DelinquencyBucket {
  bucket: string;
  loans_count: number;
  principal_outstanding: number;
  overdue_amount: number;
}
export interface DelinquencyReportResponse {
  as_of_date: string;
  total_delinquent_loans: number;
  total_delinquent_amount: number;
  delinquency_rate: number;
  npa_loans: number;
  npa_amount: number;
  npa_rate: number;
  dpd_buckets: DelinquencyBucket[];
}
export interface DisbursementByChannel {
  channel: string;
  count: number;
  amount: number;
  avg_processing_time_seconds: number;
}
export interface DisbursementReportResponse {
  from_date: string;
  to_date: string;
  total_disbursements: number;
  total_amount: number;
  successful_disbursements: number;
  failed_disbursements: number;
  by_channel: DisbursementByChannel[];
}
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: AuditAction;
  actor_id: string | null;
  actor_name: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  pagination: PaginationMeta;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  entity_id?: string;
  action?: AuditAction;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}