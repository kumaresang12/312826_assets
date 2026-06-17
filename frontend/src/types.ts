export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const INSURANCE_STATUS_OPTIONS = ['verified', 'pending', 'expired', 'none'] as const;
export type InsuranceStatus = typeof INSURANCE_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PROVIDER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['in_person', 'telehealth'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const RECORD_TYPE_OPTIONS = ['clinical_note', 'lab_result', 'prescription', 'diagnosis'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];
export const INVOICE_STATUS_OPTIONS = ['draft', 'pending', 'paid', 'partially_paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['cash', 'credit_card', 'debit_card', 'insurance', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  zip_code: string;
  insurance_provider: string;
  insurance_policy_number: string;
  insurance_status: InsuranceStatus;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  email?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  insurance_status?: InsuranceStatus;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  status?: PatientStatus;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  insurance_status?: InsuranceStatus;
  sort_by?: 'last_name' | 'created_at' | 'mrn';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProviderResponse {
  id: string;
  first_name: string;
  last_name: string;
  npi: string;
  specialty: string;
  email: string;
  phone: string;
  license_number: string;
  license_state: string;
  status: ProviderStatus;
  created_at: string;
  updated_at: string;
}
export interface ProviderCreate {
  first_name: string;
  last_name: string;
  npi: string;
  specialty: string;
  email?: string;
  phone?: string;
  license_number?: string;
  license_state?: string;
}
export interface ProviderUpdate {
  first_name?: string;
  last_name?: string;
  specialty?: string;
  email?: string;
  phone?: string;
  license_number?: string;
  license_state?: string;
  status?: ProviderStatus;
}
export interface ProviderListParams {
  search?: string;
  specialty?: string;
  status?: ProviderStatus;
  page?: number;
  page_size?: number;
}
export interface ProviderListResponse {
  items: ProviderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  provider_id: string;
  provider_name: string;
  scheduled_at: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason: string;
  notes: string;
  cancellation_reason: string;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreate {
  patient_id: string;
  provider_id: string;
  scheduled_at: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason?: string;
  notes?: string;
}
export interface AppointmentUpdate {
  scheduled_at?: string;
  duration_minutes?: number;
  appointment_type?: AppointmentType;
  reason?: string;
  notes?: string;
}
export interface AppointmentListParams {
  patient_id?: string;
  provider_id?: string;
  status?: AppointmentStatus;
  appointment_type?: AppointmentType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'scheduled_at' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AppointmentListResponse {
  items: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AppointmentStatusUpdate {
  status: AppointmentStatus;
  cancellation_reason?: string;
}
export interface MedicalRecordResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  provider_id: string;
  provider_name: string;
  appointment_id: string;
  record_type: RecordType;
  record_date: string;
  title: string;
  content: string;
  diagnosis_codes: string;
  medications: string;
  created_at: string;
  updated_at: string;
}
export interface MedicalRecordCreate {
  patient_id: string;
  provider_id: string;
  appointment_id?: string;
  record_type: RecordType;
  record_date: string;
  title: string;
  content?: string;
  diagnosis_codes?: string;
  medications?: string;
}
export interface MedicalRecordUpdate {
  title?: string;
  content?: string;
  diagnosis_codes?: string;
  medications?: string;
}
export interface MedicalRecordListParams {
  patient_id?: string;
  provider_id?: string;
  record_type?: RecordType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'record_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MedicalRecordListResponse {
  items: MedicalRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LineItem {
  description: string;
  cpt_code?: string;
  quantity: number;
  unit_price: number;
  total?: number;
}
export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  patient_id: string;
  patient_name: string;
  appointment_id: string;
  invoice_date: string;
  due_date: string;
  line_items: LineItem[];
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  status: InvoiceStatus;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface InvoiceCreate {
  patient_id: string;
  appointment_id?: string;
  invoice_date: string;
  due_date: string;
  line_items: LineItem[];
  notes?: string;
}
export interface InvoiceUpdate {
  due_date?: string;
  notes?: string;
  status?: InvoiceStatus;
}
export interface InvoiceListParams {
  patient_id?: string;
  status?: InvoiceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'invoice_date' | 'due_date' | 'total_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InvoiceListResponse {
  items: InvoiceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PaymentCreate {
  amount: number;
  payment_method: PaymentMethod;
  reference_number?: string;
  notes?: string;
}
export interface DashboardStats {
  total_patients: number;
  active_patients: number;
  total_providers: number;
  appointments_today: number;
  appointments_this_week: number;
  pending_invoices: number;
  overdue_invoices: number;
  total_revenue_this_month: number;
}