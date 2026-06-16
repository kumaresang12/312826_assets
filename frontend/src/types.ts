export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const INSURANCE_STATUS_OPTIONS = ['verified', 'pending', 'expired', 'uninsured'] as const;
export type InsuranceStatus = typeof INSURANCE_STATUS_OPTIONS[number];
export const PAYER_TYPE_OPTIONS = ['commercial', 'medicare', 'medicaid', 'tricare', 'workers_comp'] as const;
export type PayerType = typeof PAYER_TYPE_OPTIONS[number];
export const CLAIM_STATUS_OPTIONS = ['draft', 'submitted', 'accepted', 'rejected', 'paid', 'denied', 'appealed'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const PAYMENT_TYPE_OPTIONS = ['insurance', 'patient', 'adjustment'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['eft', 'check', 'credit_card', 'cash'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const COVERAGE_STATUS_OPTIONS = ['active', 'inactive', 'terminated'] as const;
export type CoverageStatus = typeof COVERAGE_STATUS_OPTIONS[number];
export const SUBMISSION_TYPE_OPTIONS = ['original', 'corrected', 'void'] as const;
export type SubmissionType = typeof SUBMISSION_TYPE_OPTIONS[number];
export const SUBMISSION_STATUS_OPTIONS = ['pending', 'accepted', 'rejected'] as const;
export type SubmissionStatus = typeof SUBMISSION_STATUS_OPTIONS[number];
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  ssn_last_four?: string;
  phone?: string;
  email?: string;
  address?: string;
  insurance_member_id?: string;
  insurance_group_number?: string;
  insurance_payer_id?: string;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  ssn_last_four?: string;
  phone?: string;
  email?: string;
  address?: string;
  insurance_member_id?: string;
  insurance_group_number?: string;
  insurance_payer_id?: string;
}
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  ssn_last_four: string;
  phone: string;
  email: string;
  address: string;
  insurance_member_id: string;
  insurance_group_number: string;
  insurance_payer_id: string;
  insurance_payer_name: string;
  insurance_status: InsuranceStatus;
  eligibility_verified_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PatientListParams {
  search?: string;
  insurance_status?: InsuranceStatus;
  page?: number;
  page_size?: number;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface EligibilityResponse {
  patient_id: string;
  is_eligible: boolean;
  coverage_status: CoverageStatus;
  coverage_start_date: string;
  coverage_end_date: string | null;
  copay_amount: number;
  deductible_remaining: number;
  out_of_pocket_max_remaining: number;
  verification_timestamp: string;
  payer_response_code: string;
}
export interface InsurancePayerCreate {
  name: string;
  payer_id_code: string;
  payer_type: PayerType;
  address?: string;
  phone?: string;
  claims_submission_address?: string;
  electronic_payer_id?: string;
  is_active?: boolean;
}
export interface InsurancePayerUpdate {
  name?: string;
  payer_type?: PayerType;
  address?: string;
  phone?: string;
  claims_submission_address?: string;
  electronic_payer_id?: string;
  is_active?: boolean;
}
export interface InsurancePayerResponse {
  id: string;
  name: string;
  payer_id_code: string;
  payer_type: PayerType;
  address: string;
  phone: string;
  claims_submission_address: string;
  electronic_payer_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface InsurancePayerListParams {
  search?: string;
  payer_type?: PayerType;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface InsurancePayerListResponse {
  items: InsurancePayerResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ClaimCreate {
  patient_id: string;
  payer_id: string;
  service_date: string;
  service_end_date?: string;
  place_of_service?: string;
  diagnosis_codes: string[];
  referring_provider_npi?: string;
  rendering_provider_npi?: string;
  notes?: string;
}
export interface ClaimUpdate {
  service_date?: string;
  service_end_date?: string;
  place_of_service?: string;
  diagnosis_codes?: string[];
  referring_provider_npi?: string;
  rendering_provider_npi?: string;
  notes?: string;
}
export interface ClaimResponse {
  id: string;
  claim_number: string;
  patient_id: string;
  patient_name: string;
  payer_id: string;
  payer_name: string;
  service_date: string;
  service_end_date: string | null;
  place_of_service: string;
  diagnosis_codes: string[];
  billed_amount: number;
  allowed_amount: number | null;
  paid_amount: number;
  patient_responsibility: number;
  status: ClaimStatus;
  submitted_at: string | null;
  referring_provider_npi: string;
  rendering_provider_npi: string;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface ClaimDetailResponse extends ClaimResponse {
  patient_dob: string;
  patient_insurance_member_id: string;
  line_items: ClaimLineItemResponse[];
  submission_history: ClaimSubmissionResponse[];
  payments: PaymentResponse[];
}
export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  patient_id?: string;
  payer_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'service_date' | 'billed_amount' | 'claim_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClaimListResponse {
  items: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ClaimSubmissionResponse {
  id: string;
  claim_id: string;
  submission_type: SubmissionType;
  clearinghouse: string;
  tracking_number: string;
  status: SubmissionStatus;
  rejection_reason: string | null;
  submitted_at: string;
  acknowledged_at: string | null;
}
export interface ClaimLineItemCreate {
  cpt_code: string;
  modifier_codes?: string[];
  description?: string;
  units: number;
  unit_charge: number;
  diagnosis_pointer?: number[];
}
export interface ClaimLineItemUpdate {
  cpt_code?: string;
  modifier_codes?: string[];
  description?: string;
  units?: number;
  unit_charge?: number;
  diagnosis_pointer?: number[];
}
export interface ClaimLineItemResponse {
  id: string;
  claim_id: string;
  line_number: number;
  cpt_code: string;
  modifier_codes: string[];
  description: string;
  units: number;
  unit_charge: number;
  total_charge: number;
  allowed_amount: number | null;
  paid_amount: number;
  denial_code: string | null;
  denial_reason: string | null;
  diagnosis_pointer: number[];
  created_at: string;
  updated_at: string;
}
export interface ClaimLineItemListResponse {
  items: ClaimLineItemResponse[];
}
export interface PaymentCreate {
  claim_id: string;
  amount: number;
  payment_date: string;
  payment_type: PaymentType;
  payment_method?: PaymentMethod;
  check_number?: string;
  reference_number?: string;
  payer_id?: string;
  notes?: string;
}
export interface PaymentUpdate {
  amount?: number;
  payment_date?: string;
  payment_method?: PaymentMethod;
  check_number?: string;
  reference_number?: string;
  notes?: string;
}
export interface PaymentResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  patient_name: string;
  amount: number;
  payment_date: string;
  payment_type: PaymentType;
  payment_method: PaymentMethod;
  check_number: string;
  reference_number: string;
  payer_id: string | null;
  payer_name: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface PaymentListParams {
  search?: string;
  claim_id?: string;
  payer_id?: string;
  payment_type?: PaymentType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'payment_date' | 'amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStatsResponse {
  total_claims: number;
  pending_claims: number;
  total_billed: number;
  total_collected: number;
  collection_rate: number;
  denied_claims: number;
  denial_rate: number;
  average_days_to_payment: number;
}
export interface StatusBreakdownItem {
  status: string;
  count: number;
  total_amount: number;
}
export interface StatusBreakdownResponse {
  items: StatusBreakdownItem[];
}
export interface RecentClaimsResponse {
  items: ClaimResponse[];
}
export interface DashboardStatsParams {
  date_from?: string;
  date_to?: string;
}