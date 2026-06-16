export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const INSURANCE_PLAN_TYPE_OPTIONS = ['hmo', 'ppo', 'epo', 'pos', 'hdhp', 'medicare', 'medicaid', 'other'] as const;
export type InsurancePlanType = typeof INSURANCE_PLAN_TYPE_OPTIONS[number];
export const INSURANCE_STATUS_OPTIONS = ['verified', 'pending', 'expired', 'uninsured'] as const;
export type InsuranceStatus = typeof INSURANCE_STATUS_OPTIONS[number];
export const CLAIM_STATUS_OPTIONS = ['draft', 'submitted', 'accepted', 'rejected', 'paid', 'denied', 'appealed'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const PAYMENT_TYPE_OPTIONS = ['insurance', 'patient', 'adjustment'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['eft', 'check', 'credit_card', 'cash', 'adjustment'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'posted', 'reconciled', 'disputed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const DENIAL_CATEGORY_OPTIONS = ['eligibility', 'authorization', 'coding', 'timely_filing', 'medical_necessity', 'duplicate', 'other'] as const;
export type DenialCategory = typeof DENIAL_CATEGORY_OPTIONS[number];
export const DENIAL_STATUS_OPTIONS = ['open', 'under_review', 'appealed', 'resolved', 'written_off'] as const;
export type DenialStatus = typeof DENIAL_STATUS_OPTIONS[number];
export const COVERAGE_STATUS_OPTIONS = ['active', 'inactive', 'terminated'] as const;
export type CoverageStatus = typeof COVERAGE_STATUS_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'read', 'update', 'delete', 'submit', 'verify'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['patient', 'claim', 'payment', 'denial'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const DASHBOARD_PERIOD_OPTIONS = ['today', 'week', 'month', 'quarter'] as const;
export type DashboardPeriod = typeof DASHBOARD_PERIOD_OPTIONS[number];
export const DENIAL_TREND_PERIOD_OPTIONS = ['week', 'month', 'quarter', 'year'] as const;
export type DenialTrendPeriod = typeof DENIAL_TREND_PERIOD_OPTIONS[number];
export interface PatientCreate {
  first_name: string;
  last_name: string;
  middle_name?: string;
  date_of_birth: string;
  gender: Gender;
  ssn_last_four?: string;
  phone?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  insurance_payer_name?: string;
  insurance_payer_id?: string;
  insurance_member_id?: string;
  insurance_group_number?: string;
  insurance_plan_type?: InsurancePlanType;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  phone?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  insurance_payer_name?: string;
  insurance_payer_id?: string;
  insurance_member_id?: string;
  insurance_group_number?: string;
  insurance_plan_type?: InsurancePlanType;
  insurance_status?: InsuranceStatus;
}
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  date_of_birth: string;
  gender: Gender;
  ssn_last_four?: string;
  phone?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  insurance_payer_name?: string;
  insurance_payer_id?: string;
  insurance_member_id?: string;
  insurance_group_number?: string;
  insurance_plan_type?: InsurancePlanType;
  insurance_status?: InsuranceStatus;
  last_eligibility_check?: string;
  created_at: string;
  updated_at: string;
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
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EligibilityRequest {
  service_date: string;
  service_type_code?: string;
}
export interface EligibilityResponse {
  patient_id: string;
  is_eligible: boolean;
  coverage_status: CoverageStatus;
  effective_date: string;
  termination_date: string | null;
  copay_amount: number;
  deductible_remaining: number;
  out_of_pocket_remaining: number;
  coverage_details: string;
  verified_at: string;
}
export interface ClaimCreate {
  patient_id: string;
  service_date: string;
  service_end_date?: string;
  provider_npi: string;
  provider_name?: string;
  facility_npi: string;
  facility_name?: string;
  place_of_service_code: string;
  primary_diagnosis_code?: string;
  secondary_diagnosis_codes?: string[];
  notes?: string;
}
export interface ClaimUpdate {
  service_date?: string;
  service_end_date?: string;
  provider_npi?: string;
  provider_name?: string;
  facility_npi?: string;
  facility_name?: string;
  place_of_service_code?: string;
  primary_diagnosis_code?: string;
  secondary_diagnosis_codes?: string[];
  notes?: string;
}
export interface ClaimResponse {
  id: string;
  claim_number: string;
  patient_id: string;
  patient_name: string;
  status: ClaimStatus;
  service_date: string;
  service_end_date?: string;
  provider_npi: string;
  provider_name?: string;
  facility_npi: string;
  facility_name?: string;
  place_of_service_code: string;
  primary_diagnosis_code?: string;
  secondary_diagnosis_codes?: string[];
  total_charge_amount: number;
  total_allowed_amount: number;
  total_paid_amount: number;
  patient_responsibility: number;
  submitted_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface ClaimDetailResponse extends ClaimResponse {
  patient_mrn: string;
  patient_insurance_payer?: string;
  patient_member_id?: string;
  line_items: ClaimLineItemResponse[];
  payments: PaymentResponse[];
  denials: DenialResponse[];
}
export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  patient_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'claim_number' | 'service_date' | 'total_amount' | 'created_at';
  order?: 'asc' | 'desc';
}
export interface ClaimListResponse {
  items: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClaimLineItemCreate {
  cpt_code: string;
  cpt_description?: string;
  modifier_codes?: string[];
  service_date: string;
  units: number;
  charge_amount: number;
  diagnosis_pointers?: number[];
}
export interface ClaimLineItemUpdate {
  cpt_code?: string;
  cpt_description?: string;
  modifier_codes?: string[];
  service_date?: string;
  units?: number;
  charge_amount?: number;
  diagnosis_pointers?: number[];
}
export interface ClaimLineItemResponse {
  id: string;
  claim_id: string;
  line_number: number;
  cpt_code: string;
  cpt_description?: string;
  modifier_codes?: string[];
  service_date: string;
  units: number;
  charge_amount: number;
  allowed_amount: number;
  paid_amount: number;
  adjustment_amount: number;
  diagnosis_pointers?: number[];
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  claim_id: string;
  payment_type: PaymentType;
  amount: number;
  payment_date: string;
  payment_method?: PaymentMethod;
  check_number?: string;
  era_file_reference?: string;
  payer_claim_control_number?: string;
  notes?: string;
}
export interface PaymentUpdate {
  amount?: number;
  payment_date?: string;
  payment_method?: PaymentMethod;
  check_number?: string;
  notes?: string;
  status?: PaymentStatus;
}
export interface PaymentResponse {
  id: string;
  payment_reference: string;
  claim_id: string;
  claim_number: string;
  payment_type: PaymentType;
  amount: number;
  payment_date: string;
  payment_method?: PaymentMethod;
  check_number?: string;
  era_file_reference?: string;
  payer_claim_control_number?: string;
  status: PaymentStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface PaymentListParams {
  search?: string;
  payment_type?: PaymentType;
  status?: PaymentStatus;
  claim_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'payment_date' | 'amount' | 'created_at';
  order?: 'asc' | 'desc';
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DenialCreate {
  claim_id: string;
  denial_code: string;
  denial_reason: string;
  denial_category?: DenialCategory;
  denied_amount: number;
  denial_date: string;
  appeal_deadline?: string;
  remark_codes?: string[];
  notes?: string;
}
export interface DenialUpdate {
  denial_reason?: string;
  denial_category?: DenialCategory;
  status?: DenialStatus;
  appeal_reason?: string;
  resolution_notes?: string;
  notes?: string;
}
export interface DenialResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  patient_name: string;
  denial_code: string;
  denial_reason: string;
  denial_category?: DenialCategory;
  denied_amount: number;
  denial_date: string;
  appeal_deadline?: string;
  days_until_appeal_deadline?: number;
  remark_codes?: string[];
  status: DenialStatus;
  appeal_reason?: string;
  appeal_filed_at?: string;
  resolution_notes?: string;
  resolved_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface DenialListParams {
  search?: string;
  status?: DenialStatus;
  denial_category?: DenialCategory;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'denial_date' | 'amount' | 'appeal_deadline';
  order?: 'asc' | 'desc';
}
export interface DenialListResponse {
  items: DenialResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AppealRequest {
  appeal_reason: string;
  supporting_documentation: string;
}
export interface DashboardSummary {
  total_claims: number;
  claims_submitted: number;
  claims_paid: number;
  claims_denied: number;
  total_billed_amount: number;
  total_collected_amount: number;
  total_outstanding_amount: number;
  collection_rate_percentage: number;
  denial_rate_percentage: number;
  average_days_to_payment: number;
  pending_appeals: number;
  appeals_due_this_week: number;
  patients_pending_verification: number;
}
export interface ClaimsByStatusItem {
  status: string;
  count: number;
  total_amount: number;
}
export interface DenialTrendItem {
  date: string;
  denial_count: number;
  denial_amount: number;
  category?: string;
}
export interface AuditLogResponse {
  id: string;
  entity_type: string;
  entity_id: string;
  action: AuditAction;
  user_id: string;
  user_name: string;
  user_role: string;
  ip_address: string;
  old_values: Record<string, unknown>;
  new_values: Record<string, unknown>;
  timestamp: string;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  entity_id?: string;
  action?: AuditAction;
  user_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}