export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PROVIDER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['in_person', 'telehealth'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const RECORD_TYPE_OPTIONS = ['observation', 'condition', 'medication', 'procedure', 'note'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  zip_code: string;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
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
  email: string;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  zip_code?: string;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  zip_code?: string;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  status?: PatientStatus;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  insurance_provider?: string;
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
  provider_id: string;
  first_name: string;
  last_name: string;
  specialty: string;
  email: string;
  phone: string;
  npi_number: string | null;
  license_number: string | null;
  department: string | null;
  status: ProviderStatus;
  created_at: string;
  updated_at: string;
}
export interface ProviderCreate {
  first_name: string;
  last_name: string;
  specialty: string;
  email: string;
  phone: string;
  npi_number?: string | null;
  license_number?: string | null;
  department?: string | null;
}
export interface ProviderUpdate {
  first_name?: string;
  last_name?: string;
  specialty?: string;
  email?: string;
  phone?: string;
  npi_number?: string | null;
  license_number?: string | null;
  department?: string | null;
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
  appointment_number: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  provider_id: string;
  provider_name: string;
  scheduled_at: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason: string;
  notes: string | null;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreate {
  patient_id: string;
  provider_id: string;
  scheduled_at: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason: string;
  notes?: string | null;
}
export interface AppointmentUpdate {
  provider_id?: string;
  scheduled_at?: string;
  duration_minutes?: number;
  appointment_type?: AppointmentType;
  reason?: string;
  notes?: string | null;
  status?: AppointmentStatus;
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
export interface MedicalRecordResponse {
  id: string;
  record_number: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  provider_id: string;
  provider_name: string;
  appointment_id: string | null;
  record_type: RecordType;
  record_date: string;
  title: string;
  description: string | null;
  diagnosis_code: string | null;
  procedure_code: string | null;
  medication_name: string | null;
  dosage: string | null;
  lab_results: string | null;
  created_at: string;
  updated_at: string;
}
export interface MedicalRecordCreate {
  patient_id: string;
  provider_id: string;
  appointment_id?: string | null;
  record_type: RecordType;
  record_date: string;
  title: string;
  description?: string | null;
  diagnosis_code?: string | null;
  procedure_code?: string | null;
  medication_name?: string | null;
  dosage?: string | null;
  lab_results?: string | null;
}
export interface MedicalRecordUpdate {
  record_type?: RecordType;
  record_date?: string;
  title?: string;
  description?: string | null;
  diagnosis_code?: string | null;
  procedure_code?: string | null;
  medication_name?: string | null;
  dosage?: string | null;
  lab_results?: string | null;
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
export interface DashboardStats {
  total_patients: number;
  active_patients: number;
  total_providers: number;
  todays_appointments: number;
  pending_appointments: number;
  completed_appointments_today: number;
}
export interface TodaysAppointmentsResponse {
  items: AppointmentResponse[];
}