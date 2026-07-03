export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PatientRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  ssn: string;
  phone?: string;
  email?: string;
  address?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  insurance_status?: InsuranceStatus;
}

export interface PatientResponse {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  ssn: string;
  phone?: string;
  email?: string;
  address?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  insurance_status: InsuranceStatus;
  created_at: string;
  updated_at: string;
}

export interface InvoiceRequest {
  patient_id: string;
  service_date: string;
  amount: number;
  description: string;
  procedure_codes?: string[];
  diagnosis_codes?: string[];
  notes?: string;
}

export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  patient_id: string;
  patient_name: string;
  service_date: string;
  amount: number;
  paid_amount: number;
  balance: number;
  status: InvoiceStatus;
  description: string;
  procedure_codes: string[];
  diagnosis_codes: string[];
  notes?: string;
  due_date: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClaimRequest {
  patient_id: string;
  invoice_id: string;
  payer_name: string;
  claim_amount: number;
  procedure_codes?: string[];
  diagnosis_codes?: string[];
  notes?: string;
}

export interface ClaimResponse {
  id: string;
  claim_number: string;
  patient_id: string;
  patient_name: string;
  invoice_id: string;
  invoice_number: string;
  payer_name: string;
  claim_amount: number;
  approved_amount: number | null;
  status: ClaimStatus;
  procedure_codes: string[];
  diagnosis_codes: string[];
  notes?: string;
  submitted_at: string | null;
  processed_at: string | null;
  denial_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface RevenueDashboardResponse {
  total_revenue: number;
  outstanding_ar: number;
  days_sales_outstanding: number;
  claim_submission_rate: number;
  pending_invoices_count: number;
  overdue_invoices_count: number;
  pending_claims_count: number;
  denied_claims_count: number;
}

export interface PatientListParams {
  search?: string;
  insurance_status?: InsuranceStatus;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  data: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface InvoiceListParams {
  patient_id?: string;
  status?: InvoiceStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface InvoiceListResponse {
  data: InvoiceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClaimListParams {
  patient_id?: string;
  status?: ClaimStatus;
  payer_name?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface ClaimListResponse {
  data: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreatePatientInput {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  ssn: string;
  phone?: string;
  email?: string;
  address?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  insurance_status: InsuranceStatus;
}

export interface UpdatePatientInput {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  ssn: string;
  phone?: string;
  email?: string;
  address?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  insurance_status: InsuranceStatus;
}

export interface CreateInvoiceInput {
  patient_id: string;
  service_date: string;
  amount: number;
  description: string;
  procedure_codes: string[];
  diagnosis_codes: string[];
  notes?: string;
}

export interface UpdateInvoiceInput {
  patient_id: string;
  service_date: string;
  amount: number;
  description: string;
  procedure_codes: string[];
  diagnosis_codes: string[];
  notes?: string;
}

export interface CreateClaimInput {
  patient_id: string;
  invoice_id: string;
  payer_name: string;
  claim_amount: number;
  procedure_codes: string[];
  diagnosis_codes: string[];
  notes?: string;
}

export interface UpdateClaimInput {
  patient_id: string;
  invoice_id: string;
  payer_name: string;
  claim_amount: number;
  procedure_codes: string[];
  diagnosis_codes: string[];
  notes?: string;
}

export const INSURANCE_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type InsuranceStatus = typeof INSURANCE_STATUS_OPTIONS[number];

export const INVOICE_STATUS_OPTIONS = ['draft', 'sent', 'paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];

export const CLAIM_STATUS_OPTIONS = ['pending', 'submitted', 'approved', 'denied', 'resubmitted'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];