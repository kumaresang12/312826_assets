/**
 * TypeScript types for Loan Management Platform
 * Matches backend Pydantic schemas
 */

// =============================================================================
// Enums as string literal unions
// =============================================================================

export type UserRole =
  | "CUSTOMER"
  | "LOAN_OFFICER"
  | "SENIOR_LOAN_OFFICER"
  | "RISK_ANALYST"
  | "RISK_MANAGER"
  | "OPERATIONS_EXECUTIVE"
  | "OPERATIONS_MANAGER"
  | "FINANCE_ANALYST"
  | "FINANCE_MANAGER"
  | "SYSTEM_ADMIN";

export type UserStatus =
  | "PENDING_VERIFICATION"
  | "ACTIVE"
  | "SUSPENDED"
  | "DEACTIVATED";

export type KYCDocumentType =
  | "PASSPORT"
  | "NATIONAL_ID"
  | "DRIVERS_LICENSE"
  | "UTILITY_BILL"
  | "BANK_STATEMENT"
  | "RENTAL_AGREEMENT"
  | "SALARY_SLIP"
  | "IT_RETURN"
  | "BUSINESS_REGISTRATION"
  | "FINANCIAL_STATEMENT";

export type KYCDocumentStatus =
  | "PENDING"
  | "UNDER_REVIEW"
  | "VERIFIED"
  | "REJECTED"
  | "RESUBMISSION_REQUIRED";

export type KYCStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "VERIFIED"
  | "EXPIRED"
  | "REJECTED";

export type LoanType = "PERSONAL" | "HOME" | "AUTO" | "SME";

export type ApplicationStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "KYC_PENDING"
  | "KYC_VERIFIED"
  | "CREDIT_CHECK_PENDING"
  | "CREDIT_CHECK_COMPLETED"
  | "RISK_ASSESSMENT_PENDING"
  | "RISK_ASSESSED"
  | "APPROVAL_PENDING"
  | "APPROVED"
  | "REJECTED"
  | "REFERRED"
  | "DOCUMENTATION_PENDING"
  | "DISBURSEMENT_PENDING"
  | "DISBURSED"
  | "ACTIVE"
  | "CLOSED";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";

export type ApprovalAction =
  | "APPROVE"
  | "REJECT"
  | "REFER"
  | "RETURN"
  | "CONDITIONAL_APPROVE";

export type LoanStatus =
  | "ACTIVE"
  | "OVERDUE"
  | "CLOSED"
  | "WRITTEN_OFF"
  | "RESTRUCTURED";

export type PaymentStatus =
  | "INITIATED"
  | "PROCESSING"
  | "SUCCESS"
  | "FAILED"
  | "REVERSED";

export type PaymentMethod =
  | "NACH"
  | "NEFT"
  | "RTGS"
  | "IMPS"
  | "UPI"
  | "CARD"
  | "CASH"
  | "CHEQUE";

export type EmploymentType =
  | "SALARIED"
  | "SELF_EMPLOYED"
  | "BUSINESS_OWNER"
  | "RETIRED"
  | "UNEMPLOYED";

// =============================================================================
// User & Auth Types
// =============================================================================

export interface User {
  id: string;
  email: string;
  mobile: string;
  full_name: string;
  date_of_birth: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
  mfa_enabled: boolean;
  last_login: string | null;
}

export interface UserCreate {
  email: string;
  mobile: string;
  full_name: string;
  date_of_birth: string;
  password: string;
  role?: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

// =============================================================================
// Address & Customer Types
// =============================================================================

export interface Address {
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface Customer {
  id: string;
  user_id: string;
  permanent_address: Address | null;
  current_address: Address | null;
  employment_type: EmploymentType | null;
  employer_name: string | null;
  monthly_income: number | null;
  pan_number: string | null;
  kyc_status: KYCStatus;
  kyc_verified_at: string | null;
  kyc_expiry_date: string | null;
  credit_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerCreate {
  user_id: string;
  permanent_address?: Address | null;
  current_address?: Address | null;
  employment_type?: EmploymentType | null;
  employer_name?: string | null;
  monthly_income?: number | null;
  pan_number?: string | null;
}

// =============================================================================
// KYC Types
// =============================================================================

export interface KYCDocument {
  id: string;
  customer_id: string;
  document_type: KYCDocumentType;
  document_number: string | null;
  file_name: string;
  file_size: number;
  file_url: string;
  status: KYCDocumentStatus;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  created_at: string;
}

export interface KYCDocumentCreate {
  customer_id: string;
  document_type: KYCDocumentType;
  document_number?: string | null;
  file_name: string;
  file_size: number;
  file_url: string;
}

export interface KYCStatusResponse {
  customer_id: string;
  kyc_status: KYCStatus;
  kyc_verified_at: string | null;
  kyc_expiry_date: string | null;
  documents: KYCDocument[];
}

// =============================================================================
// Loan Product Types
// =============================================================================

export interface LoanProduct {
  id: string;
  loan_type: LoanType;
  name: string;
  min_amount: number;
  max_amount: number;
  min_tenure_months: number;
  max_tenure_months: number;
  min_interest_rate: number;
  max_interest_rate: number;
  processing_fee_percent: number;
  requires_collateral: boolean;
  description: string | null;
}

// =============================================================================
// Loan Application Types
// =============================================================================

export interface PropertyDetails {
  property_type: string;
  property_address: Address;
  property_value: number;
  builder_name?: string | null;
  construction_status?: string | null;
}

export interface VehicleDetails {
  vehicle_type: string;
  make: string;
  model: string;
  year: number;
  dealer_name?: string | null;
  ex_showroom_price: number;
  on_road_price: number;
}

export interface BusinessDetails {
  business_name: string;
  business_type: string;
  registration_number: string;
  years_in_operation: number;
  annual_turnover: number;
  net_profit?: number | null;
}

export interface CoApplicant {
  full_name: string;
  relationship: string;
  date_of_birth: string;
  pan_number: string;
  monthly_income: number;
  employment_type: EmploymentType;
}

export interface LoanApplication {
  id: string;
  application_number: string;
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  tenure_months: number;
  purpose: string | null;
  employment_type: EmploymentType | null;
  monthly_income: number | null;
  property_details: PropertyDetails | null;
  vehicle_details: VehicleDetails | null;
  business_details: BusinessDetails | null;
  co_applicant: CoApplicant | null;
  status: ApplicationStatus;
  assigned_officer_id: string | null;
  interest_rate: number | null;
  processing_fee: number | null;
  emi_amount: number | null;
  risk_score: number | null;
  risk_level: RiskLevel | null;
  credit_score: number | null;
  current_approval_level: number;
  required_approval_levels: number;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  approved_at: string | null;
  rejected_at: string | null;
  disbursed_at: string | null;
}

export interface LoanApplicationCreate {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  tenure_months: number;
  purpose?: string | null;
  employment_type?: EmploymentType | null;
  monthly_income?: number | null;
  property_details?: PropertyDetails | null;
  vehicle_details?: VehicleDetails | null;
  business_details?: BusinessDetails | null;
  co_applicant?: CoApplicant | null;
}

export interface LoanApplicationUpdate {
  requested_amount?: number | null;
  tenure_months?: number | null;
  purpose?: string | null;
  employment_type?: EmploymentType | null;
  monthly_income?: number | null;
  property_details?: PropertyDetails | null;
  vehicle_details?: VehicleDetails | null;
  business_details?: BusinessDetails | null;
  co_applicant?: CoApplicant | null;
}

export interface ApplicationNote {
  id: string;
  application_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface ApplicationNoteCreate {
  content: string;
}

// =============================================================================
// Risk Assessment Types
// =============================================================================

export interface RiskAssessment {
  id: string;
  application_id: string;
  overall_score: number;
  risk_level: RiskLevel;
  credit_score_component: number;
  dti_component: number;
  employment_component: number;
  ltv_component: number;
  banking_component: number;
  demographics_component: number;
  knockout_flags: string[];
  recommendation: string;
  assessed_by: string | null;
  assessed_at: string;
  override_reason: string | null;
}

export interface RiskOverrideRequest {
  new_risk_level: RiskLevel;
  reason: string;
}

export interface RiskRule {
  id: string;
  rule_name: string;
  rule_type: string;
  condition: string;
  action: string;
  message: string;
  is_active: boolean;
  created_at: string;
}

export interface RiskRuleCreate {
  rule_name: string;
  rule_type: string;
  condition: string;
  action: string;
  message: string;
}

// =============================================================================
// Approval Types
// =============================================================================

export interface ApprovalRecord {
  id: string;
  application_id: string;
  level: number;
  approver_id: string;
  approver_name: string;
  action: ApprovalAction;
  comments: string | null;
  conditions: string | null;
  created_at: string;
}

export interface ApprovalRequest {
  action: ApprovalAction;
  comments?: string | null;
  conditions?: string | null;
}

export interface PendingApproval {
  application: LoanApplication;
  customer_name: string;
  pending_since: string;
  sla_remaining_hours: number;
}

// =============================================================================
// Loan & EMI Types
// =============================================================================

export interface EMIScheduleEntry {
  emi_number: number;
  due_date: string;
  emi_amount: number;
  principal_component: number;
  interest_component: number;
  outstanding_principal: number;
  status: string;
}

export interface Loan {
  id: string;
  loan_number: string;
  application_id: string;
  customer_id: string;
  loan_type: LoanType;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  total_interest: number;
  total_payable: number;
  outstanding_principal: number;
  outstanding_interest: number;
  dpd: number;
  status: LoanStatus;
  disbursement_date: string;
  first_emi_date: string;
  last_emi_date: string;
  next_emi_date: string | null;
  created_at: string;
}

export interface LoanWithSchedule extends Loan {
  emi_schedule: EMIScheduleEntry[];
}

export interface PrepaymentRequest {
  amount: number;
  payment_method: PaymentMethod;
}

// =============================================================================
// Payment Types
// =============================================================================

export interface Payment {
  id: string;
  payment_reference: string;
  loan_id: string;
  amount: number;
  payment_method: PaymentMethod;
  emi_number: number | null;
  principal_component: number;
  interest_component: number;
  charges_component: number;
  status: PaymentStatus;
  payment_date: string | null;
  bank_reference: string | null;
  failure_reason: string | null;
  created_at: string;
}

export interface PaymentCreate {
  loan_id: string;
  amount: number;
  payment_method: PaymentMethod;
}

// =============================================================================
// Dashboard & Reporting Types
// =============================================================================

export interface DashboardMetrics {
  total_applications: number;
  pending_applications: number;
  approved_today: number;
  rejected_today: number;
  total_disbursed_amount: number;
  total_outstanding: number;
  npa_count: number;
  npa_amount: number;
  collection_today: number;
  applications_by_status: Record<string, number>;
  applications_by_type: Record<string, number>;
  monthly_disbursement_trend: Record<string, number>[];
  risk_distribution: Record<string, number>;
}

export interface LoanOfficerStats {
  officer_id: string;
  officer_name: string;
  assigned_applications: number;
  completed_today: number;
  pending_kyc: number;
  pending_approval: number;
  avg_processing_days: number;
}

export interface CollectionReport {
  date: string;
  total_due: number;
  total_collected: number;
  collection_rate: number;
  overdue_buckets: Record<string, number>;
}

export interface NPAReport {
  total_npa_accounts: number;
  total_npa_amount: number;
  npa_by_loan_type: Record<string, number>;
  aging_analysis: Record<string, number>;
}

export interface EMICalculationResult {
  principal: number;
  annual_rate: number;
  tenure_months: number;
  emi: number;
  total_amount: number;
  total_interest: number;
}

// =============================================================================
// Audit Types
// =============================================================================

export interface AuditLog {
  id: string;
  timestamp: string;
  user_id: string;
  user_role: string;
  ip_address: string | null;
  action: string;
  resource_type: string;
  resource_id: string;
  details: Record<string, unknown> | null;
  outcome: string;
}

// =============================================================================
// Paginated Response Types
// =============================================================================

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export type ApplicationListResponse = PaginatedResponse<LoanApplication>;
export type CustomerListResponse = PaginatedResponse<Customer>;
export type LoanListResponse = PaginatedResponse<Loan>;
export type PaymentListResponse = PaginatedResponse<Payment>;
