export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const INSURANCE_STATUS_OPTIONS = ['verified', 'pending', 'expired', 'uninsured'] as const;
export type InsuranceStatus = typeof INSURANCE_STATUS_OPTIONS[number];

export const CLAIM_STATUS_OPTIONS = ['draft', 'submitted', 'accepted', 'rejected', 'paid', 'denied', 'appealed'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['check', 'eft', 'credit_card', 'cash'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'reconciled', 'variance', 'written_off'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const DENIAL_STATUS_OPTIONS = ['new', 'under_review', 'appealed', 'resolved', 'written_off'] as const;
export type DenialStatus = typeof DENIAL_STATUS_OPTIONS[number];

export const DENIAL_REASON_OPTIONS = ['missing_info', 'not_covered', 'pre_auth_required', 'duplicate', 'timely_filing', 'coding_error', 'other'] as const;
export type DenialReason = typeof DENIAL_REASON_OPTIONS[number];

export const SUBMISSION_STATUS_OPTIONS = ['accepted', 'rejected'] as const;
export type SubmissionStatus = typeof SUBMISSION_STATUS_OPTIONS[number];

export interface Patient {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  ssn_last_four?: string;
  phone?: string;
  email?: string;
  address?: string;
  insurance_payer_id?: string;
  insurance_payer_name?: string;
  insurance_member_id?: string;
  insurance_group_number?: string;
  insurance_status?: InsuranceStatus;
  eligibility_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  ssn_last_four?: string;
  phone?: string;
  email?: string;
  address?: string;
  insurance_payer_id?: string;
  insurance_payer_name?: string;
  insurance_member_id?: string;
  insurance_group_number?: string;
}

export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  insurance_payer_id?: string;
  insurance_payer_name?: string;
  insurance_member_id?: string;
  insurance_group_number?: string;
}

export interface PatientListParams {
  search?: string;
  insurance_status?: InsuranceStatus;
  page?: number;
  page_size?: number;
  sort_by?: 'last_name' | 'created_at' | 'mrn';
  order?: 'asc' | 'desc';
}

export interface PatientListResponse {
  items: Patient[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface EligibilityResult {
  patient_id: string;
  status: InsuranceStatus;
  coverage_active: boolean;
  coverage_start_date: string | null;
  coverage_end_date: string | null;
  copay_amount: number | null;
  deductible_remaining: number | null;
  verified_at: string;
}

export interface Claim {
  id: string;
  claim_number: string;
  patient_id: string;
  patient_name: string;
  service_date: string;
  diagnosis_codes: string[];
  total_amount: number;
  allowed_amount: number | null;
  paid_amount: number | null;
  patient_responsibility: number | null;
  status: ClaimStatus;
  payer_id: string;
  payer_name: string;
  provider_npi: string;
  provider_name: string;
  facility_npi?: string;
  facility_name?: string;
  submission_date: string | null;
  adjudication_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClaimCreate {
  patient_id: string;
  service_date: string;
  diagnosis_codes: string[];
  payer_id: string;
  payer_name: string;
  provider_npi: string;
  provider_name: string;
  facility_npi?: string;
  facility_name?: string;
  notes?: string;
}

export interface ClaimUpdate {
  service_date?: string;
  diagnosis_codes?: string[];
  payer_id?: string;
  payer_name?: string;
  provider_npi?: string;
  provider_name?: string;
  facility_npi?: string;
  facility_name?: string;
  notes?: string;
}

export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  patient_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'claim_number' | 'service_date' | 'total_amount' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface ClaimListResponse {
  items: Claim[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ClaimSubmissionResult {
  claim_id: string;
  claim_number: string;
  submission_status: SubmissionStatus;
  clearinghouse_tracking_id: string;
  submitted_at: string;
  errors: string[] | null;
}

export interface ClaimLineItem {
  id: string;
  claim_id: string;
  line_number: number;
  cpt_code: string;
  cpt_description: string;
  modifier_1: string | null;
  modifier_2: string | null;
  units: number;
  charge_amount: number;
  allowed_amount: number | null;
  paid_amount: number | null;
  denial_code: string | null;
  denial_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClaimLineItemCreate {
  cpt_code: string;
  cpt_description: string;
  modifier_1?: string;
  modifier_2?: string;
  units: number;
  charge_amount: number;
}

export interface ClaimLineItemUpdate {
  cpt_code?: string;
  cpt_description?: string;
  modifier_1?: string;
  modifier_2?: string;
  units?: number;
  charge_amount?: number;
}

export interface ClaimLineItemListResponse {
  items: ClaimLineItem[];
}

export interface Payment {
  id: string;
  claim_id: string;
  claim_number: string;
  patient_name: string;
  payment_date: string;
  amount: number;
  check_number: string | null;
  eft_trace_number: string | null;
  payer_id: string;
  payer_name: string;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  variance_amount: number | null;
  variance_reason: string | null;
  reconciled_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentCreate {
  claim_id: string;
  payment_date: string;
  amount: number;
  check_number?: string;
  eft_trace_number?: string;
  payer_id: string;
  payer_name: string;
  payment_method: PaymentMethod;
  notes?: string;
}

export interface PaymentUpdate {
  payment_date?: string;
  amount?: number;
  check_number?: string;
  eft_trace_number?: string;
  status?: PaymentStatus;
  variance_reason?: string;
  notes?: string;
}

export interface PaymentListParams {
  search?: string;
  status?: PaymentStatus;
  claim_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'payment_date' | 'amount' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface PaymentListResponse {
  items: Payment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Denial {
  id: string;
  claim_id: string;
  claim_number: string;
  patient_name: string;
  denial_date: string;
  denial_code: string;
  denial_reason: DenialReason;
  denial_description: string;
  denied_amount: number;
  status: DenialStatus;
  appeal_deadline: string | null;
  appeal_filed_date: string | null;
  appeal_notes: string | null;
  resolution_date: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DenialUpdate {
  status?: DenialStatus;
  appeal_notes?: string;
  resolution_date?: string;
  resolution_notes?: string;
}

export interface DenialListParams {
  search?: string;
  status?: DenialStatus;
  denial_reason?: DenialReason;
  claim_id?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'denial_date' | 'amount' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface DenialListResponse {
  items: Denial[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AppealCreate {
  appeal_notes: string;
}

export interface DashboardSummary {
  total_claims_mtd: number;
  total_billed_mtd: number;
  total_collected_mtd: number;
  collection_rate: number;
  pending_claims: number;
  denied_claims: number;
  denial_rate: number;
  average_days_to_payment: number;
  outstanding_ar: number;
  ar_over_90_days: number;
}

export interface ClaimsTrendDataPoint {
  date: string;
  submitted: number;
  paid: number;
  denied: number;
  amount_billed: number;
  amount_collected: number;
}

export interface ClaimsTrend {
  period: string;
  data_points: ClaimsTrendDataPoint[];
}

export interface DenialByReason {
  reason: string;
  count: number;
  amount: number;
  percentage: number;
}

export interface DenialByPayer {
  payer_name: string;
  count: number;
  amount: number;
}

export interface DenialAnalysis {
  total_denials: number;
  total_denied_amount: number;
  by_reason: DenialByReason[];
  by_payer: DenialByPayer[];
}