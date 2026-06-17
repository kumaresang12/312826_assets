export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PROVIDER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['new_patient', 'follow_up', 'urgent', 'routine', 'telehealth'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const RECORD_TYPE_OPTIONS = ['office_visit', 'follow_up', 'initial_evaluation', 'procedure', 'lab_result', 'imaging'] as const;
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
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  allergies?: string;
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
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  allergies?: string;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  allergies?: string;
  status?: PatientStatus;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  gender?: Gender;
  sort_by?: 'last_name' | 'created_at' | 'date_of_birth';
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
  specialty: string;
  npi: string;
  email: string;
  phone?: string;
  department?: string;
  status: ProviderStatus;
  created_at: string;
  updated_at: string;
}
export interface ProviderCreate {
  first_name: string;
  last_name: string;
  specialty: string;
  npi: string;
  email: string;
  phone?: string;
  department?: string;
}
export interface ProviderUpdate {
  first_name?: string;
  last_name?: string;
  specialty?: string;
  npi?: string;
  email?: string;
  phone?: string;
  department?: string;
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
  patient_mrn: string;
  provider_id: string;
  provider_name: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason_for_visit?: string;
  notes?: string;
  cancellation_reason?: string;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreate {
  patient_id: string;
  provider_id: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason_for_visit?: string;
  notes?: string;
}
export interface AppointmentUpdate {
  provider_id?: string;
  appointment_datetime?: string;
  duration_minutes?: number;
  appointment_type?: AppointmentType;
  reason_for_visit?: string;
  notes?: string;
}
export interface AppointmentListParams {
  patient_id?: string;
  provider_id?: string;
  status?: AppointmentStatus;
  date_from?: string;
  date_to?: string;
  appointment_type?: AppointmentType;
  sort_by?: 'appointment_datetime' | 'created_at';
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
  patient_mrn: string;
  provider_id: string;
  provider_name: string;
  appointment_id?: string;
  encounter_date: string;
  record_type: RecordType;
  chief_complaint: string;
  subjective_notes?: string;
  objective_notes?: string;
  assessment?: string;
  plan?: string;
  diagnosis_codes?: string;
  vitals_blood_pressure?: string;
  vitals_heart_rate?: number;
  vitals_temperature?: number;
  vitals_weight?: number;
  vitals_height?: number;
  created_at: string;
  updated_at: string;
}
export interface MedicalRecordCreate {
  patient_id: string;
  provider_id: string;
  appointment_id?: string;
  encounter_date: string;
  record_type: RecordType;
  chief_complaint: string;
  subjective_notes?: string;
  objective_notes?: string;
  assessment?: string;
  plan?: string;
  diagnosis_codes?: string;
  vitals_blood_pressure?: string;
  vitals_heart_rate?: number;
  vitals_temperature?: number;
  vitals_weight?: number;
  vitals_height?: number;
}
export interface MedicalRecordUpdate {
  chief_complaint?: string;
  subjective_notes?: string;
  objective_notes?: string;
  assessment?: string;
  plan?: string;
  diagnosis_codes?: string;
  vitals_blood_pressure?: string;
  vitals_heart_rate?: number;
  vitals_temperature?: number;
  vitals_weight?: number;
  vitals_height?: number;
}
export interface MedicalRecordListParams {
  patient_id?: string;
  provider_id?: string;
  record_type?: RecordType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'encounter_date' | 'created_at';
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
  completed_today: number;
  no_shows_today: number;
  total_records_this_month: number;
}
export interface TodaysAppointmentsResponse {
  items: AppointmentResponse[];
  total: number;
}