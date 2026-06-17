export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const INSURANCE_STATUS_OPTIONS = ['verified', 'pending', 'expired', 'none'] as const;
export type InsuranceStatus = typeof INSURANCE_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other', 'unknown'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PROVIDER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['in_person', 'telehealth', 'follow_up', 'new_patient'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const RECORD_TYPE_OPTIONS = ['observation', 'condition', 'medication', 'procedure', 'lab_result', 'clinical_note'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email?: string;
  phone: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  insurance_group_number?: string;
  insurance_status?: InsuranceStatus;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  status?: PatientStatus;
  created_at: string;
  updated_at: string;
}
export interface PatientCreateRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email?: string;
  phone: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  insurance_group_number?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface PatientUpdateRequest {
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
  insurance_group_number?: string;
  insurance_status?: InsuranceStatus;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  status?: PatientStatus;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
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
export interface ProviderResponse {
  id: string;
  first_name: string;
  last_name: string;
  npi: string;
  specialty: string;
  email?: string;
  phone?: string;
  department?: string;
  status?: ProviderStatus;
  created_at: string;
  updated_at: string;
}
export interface ProviderCreateRequest {
  first_name: string;
  last_name: string;
  npi: string;
  specialty: string;
  email?: string;
  phone?: string;
  department?: string;
}
export interface ProviderUpdateRequest {
  first_name?: string;
  last_name?: string;
  specialty?: string;
  email?: string;
  phone?: string;
  department?: string;
  status?: ProviderStatus;
}
export interface ProviderListResponse {
  items: ProviderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProviderListParams {
  search?: string;
  specialty?: string;
  status?: ProviderStatus;
  page?: number;
  page_size?: number;
}
export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  provider_id: string;
  provider_name: string;
  scheduled_at: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreateRequest {
  patient_id: string;
  provider_id: string;
  scheduled_at: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason?: string;
  notes?: string;
}
export interface AppointmentUpdateRequest {
  scheduled_at?: string;
  duration_minutes?: number;
  appointment_type?: AppointmentType;
  status?: AppointmentStatus;
  reason?: string;
  notes?: string;
}
export interface AppointmentListResponse {
  items: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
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
export interface MedicalRecordResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  provider_id: string;
  provider_name: string;
  record_type: RecordType;
  title: string;
  description?: string;
  recorded_at: string;
  icd_code?: string;
  cpt_code?: string;
  value?: string;
  unit?: string;
  created_at: string;
  updated_at: string;
}
export interface MedicalRecordCreateRequest {
  patient_id: string;
  provider_id: string;
  record_type: RecordType;
  title: string;
  description?: string;
  recorded_at?: string;
  icd_code?: string;
  cpt_code?: string;
  value?: string;
  unit?: string;
}
export interface MedicalRecordUpdateRequest {
  title?: string;
  description?: string;
  icd_code?: string;
  cpt_code?: string;
  value?: string;
  unit?: string;
}
export interface MedicalRecordListResponse {
  items: MedicalRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MedicalRecordListParams {
  patient_id?: string;
  provider_id?: string;
  record_type?: RecordType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'recorded_at' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_patients: number;
  active_patients: number;
  total_providers: number;
  active_providers: number;
  today_appointments: number;
  pending_appointments: number;
  completed_today: number;
  no_shows_today: number;
}
export interface TodayAppointmentsResponse {
  items: AppointmentResponse[];
}