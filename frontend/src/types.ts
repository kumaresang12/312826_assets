/**
 * TypeScript interfaces for Loan Management Platform
 */

// ============== Enums ==============

export type LoanType = 'PERSONAL' | 'HOME' | 'AUTO' | 'SME';

export type ApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'DOCS_REQUESTED'
  | 'CREDIT_CHECK'
  | 'ESCALATED'
  | 'RISK_ASSESSED'
  | 'APPROVED'
  | 'REJECTED'
  | 'ACCEPTED'
  | 'DISBURSED'
  | 'ACTIVE'
  | 'CLOSED';

export type EmploymentType = 'SALARIED' | 'SELF_EMPLOYED' | 'BUSINESS';

export type DocumentCategory =
  | 'ID_PROOF'
  | 'ADDRESS_PROOF'
  | 'INCOME_PROOF'
  | 'BANK_STATEMENTS'
  | 'OTHERS';

export type DocumentStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export type ScoreBand = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';

export type RiskRecommendation = 'APPROVE' | 'MANUAL_REVIEW' | 'REJECT';

export type OfficerRole = 'JUNIOR' | 'SENIOR' | 'MANAGER';

export type RejectionReason =
  | 'INSUFFICIENT_INCOME'
  | 'POOR_CREDIT_HISTORY'
  | 'INCOMPLETE_DOCUMENTS'
  | 'FAILED_KYC'
  | 'HIGH_DEBT_RATIO'
  | 'EMPLOYMENT_INSTABILITY'
  | 'OTHER';

// ============== Customer Types ==============

export interface Customer {
  id: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  pan_number: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  employment_type: EmploymentType | null;
  employer_name: string | null;
  monthly_income: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  kyc_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerCreate {
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  password: string;
}

export interface CustomerUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  pan_number?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  employer_name?: string;
  monthly_income?: string;
}

export interface CustomerDashboard {
  total_applications: number;
  active_loans: number;
  pending_applications: number;
  total_outstanding: string;
}

// ============== Loan Officer Types ==============

export interface LoanOfficer {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: OfficerRole;
  active_applications: number;
  total_approved: number;
  total_rejected: number;
  created_at: string;
}

export interface OfficerDashboard {
  pending_applications: number;
  reviewed_today: number;
  approved_count: number;
  rejected_count: number;
  average_processing_days: number;
  applications_by_status: Record<string, number>;
}

// ============== Document Types ==============

export interface Document {
  id: string;
  application_id: string;
  category: DocumentCategory;
  filename: string;
  file_size: number;
  status: DocumentStatus;
  rejection_reason: string | null;
  verified_by: string | null;
  verified_at: string | null;
  uploaded_at: string;
}

export interface DocumentCreate {
  application_id: string;
  category: DocumentCategory;
  filename: string;
  file_size: number;
}

export interface DocumentUpdate {
  status: DocumentStatus;
  rejection_reason?: string;
  verified_by?: string;
}

export interface DocumentRequest {
  id: string;
  application_id: string;
  category: DocumentCategory;
  instructions: string;
  deadline: string;
  fulfilled: boolean;
  requested_by: string;
  requested_at: string;
}

export interface DocumentRequestCreate {
  category: DocumentCategory;
  instructions: string;
  deadline: string;
}

// ============== Application Types ==============

export interface Application {
  id: string;
  customer_id: string;
  loan_type: LoanType;
  requested_amount: string;
  requested_tenure_months: number;
  status: ApplicationStatus;
  assigned_officer_id: string | null;
  purpose: string | null;
  indicative_rate: string | null;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
}

export interface ApplicationCreate {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  requested_tenure_months: number;
}

export interface ApplicationUpdate {
  loan_type?: LoanType;
  requested_amount?: number;
  requested_tenure_months?: number;
  purpose?: string;
}

export interface ApplicationDetail extends Application {
  customer: Customer | null;
  documents: Document[];
  document_requests: DocumentRequest[];
  notes: Note[];
  status_logs: StatusLog[];
  credit_check: CreditCheck | null;
  sla_deadline?: string | null;
}

export interface ApplicationListItem {
  id: string;
  customer_name: string;
  customer_email: string;
  loan_type: LoanType;
  requested_amount: string;
  status: ApplicationStatus;
  created_at: string;
  submitted_at: string | null;
  assigned_officer_id: string | null;
  sla_deadline: string | null;
}

// ============== Status Log Types ==============

export interface StatusLog {
  id: string;
  application_id: string;
  from_status: ApplicationStatus | null;
  to_status: ApplicationStatus;
  changed_by: string;
  comments: string | null;
  changed_at: string;
}

// ============== Note Types ==============

export interface Note {
  id: string;
  application_id: string;
  content: string;
  created_by: string;
  created_at: string;
}

export interface NoteCreate {
  application_id: string;
  content: string;
  created_by: string;
}

// ============== Credit Check Types ==============

export interface CreditCheck {
  id: string;
  application_id: string;
  credit_score: number;
  score_band: ScoreBand;
  active_accounts: number;
  total_outstanding: string;
  on_time_percentage: number;
  max_dpd_last_12_months: number;
  inquiries_last_6_months: number;
  risk_score: number;
  risk_recommendation: RiskRecommendation;
  initiated_by: string;
  created_at: string;
}

// ============== Decision Types ==============

export interface ApprovalRequest {
  approved_amount: number;
  approved_rate: number;
  approved_tenure_months: number;
  conditions?: string;
  officer_id: string;
}

export interface RejectionRequest {
  reason: RejectionReason;
  additional_comments?: string;
  officer_id: string;
}

export interface EscalationRequest {
  reason: string;
  officer_id: string;
}

// ============== Loan Types ==============

export interface Loan {
  id: string;
  application_id: string;
  customer_id: string;
  principal_amount: string;
  interest_rate: string;
  tenure_months: number;
  emi_amount: string;
  total_interest: string;
  total_repayment: string;
  disbursed_at: string | null;
  first_emi_date: string | null;
  bank_account_number: string | null;
  bank_ifsc: string | null;
  bank_account_holder: string | null;
  auto_debit_enabled: boolean;
  created_at: string;
}

export interface LoanAcceptRequest {
  bank_account_number: string;
  bank_ifsc: string;
  bank_account_holder: string;
  auto_debit_enabled?: boolean;
}

export interface EMIScheduleItem {
  id: string;
  loan_id: string;
  emi_number: number;
  due_date: string;
  principal_component: string;
  interest_component: string;
  emi_amount: string;
  outstanding_balance: string;
  paid: boolean;
  paid_date: string | null;
}

// ============== Loan Calculator Types ==============

export interface LoanCalculatorInput {
  loan_type: LoanType;
  amount: number;
  tenure_months: number;
}

export interface LoanCalculatorResult {
  loan_type: LoanType;
  amount: string;
  tenure_months: number;
  indicative_rate: string;
  emi_amount: string;
  total_interest: string;
  total_repayment: string;
}

// ============== Lookup Types ==============

export interface LoanTypeConfig {
  type: LoanType;
  name: string;
  min_amount: number;
  max_amount: number;
  min_tenure: number;
  max_tenure: number;
  min_rate: number;
  max_rate: number;
  indicative_rate: number;
}

export interface SelectOption {
  value: string;
  label: string;
}
