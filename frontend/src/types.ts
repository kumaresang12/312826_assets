export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PROVIDER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'emergency', 'procedure', 'checkup'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const RECORD_TYPE_OPTIONS = ['consultation', 'lab_result', 'prescription', 'vital_signs', 'diagnosis'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];
export interface PatientResponse {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email: string;
  phone: string;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  insurance_provider: string;
  insurance_policy_number: string;
  allergies: string;
  notes: string;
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
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  allergies?: string;
  notes?: string;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  email?: string;
  phone?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  allergies?: string;
  notes?: string;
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
  provider_number: string;
  first_name: string;
  last_name: string;
  specialty: string;
  license_number: string;
  email: string;
  phone: string;
  office_location: string;
  consultation_fee: number;
  bio: string;
  status: ProviderStatus;
  created_at: string;
  updated_at: string;
}
export interface ProviderCreate {
  first_name: string;
  last_name: string;
  specialty: string;
  license_number: string;
  email: string;
  phone: string;
  office_location?: string;
  consultation_fee?: number;
  bio?: string;
}
export interface ProviderUpdate {
  first_name?: string;
  last_name?: string;
  specialty?: string;
  license_number?: string;
  email?: string;
  phone?: string;
  office_location?: string;
  consultation_fee?: number;
  bio?: string;
  status?: ProviderStatus;
}
export interface ProviderListParams {
  search?: string;
  specialty?: string;
  status?: ProviderStatus;
  sort_by?: 'last_name' | 'specialty' | 'created_at';
  order?: 'asc' | 'desc';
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
  provider_id: string;
  provider_name: string;
  scheduled_at: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason: string;
  notes: string;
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
  status?: AppointmentStatus;
  reason?: string;
  notes?: string;
}
export interface AppointmentListParams {
  patient_id?: string;
  provider_id?: string;
  status?: AppointmentStatus;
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
  provider_id: string;
  provider_name: string;
  appointment_id: string;
  record_type: RecordType;
  record_date: string;
  chief_complaint: string;
  diagnosis: string;
  treatment_plan: string;
  medications: string;
  vital_signs: string;
  lab_results: string;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface MedicalRecordCreate {
  patient_id: string;
  provider_id: string;
  appointment_id?: string;
  record_type: RecordType;
  record_date: string;
  chief_complaint?: string;
  diagnosis?: string;
  treatment_plan?: string;
  medications?: string;
  vital_signs?: string;
  lab_results?: string;
  notes?: string;
}
export interface MedicalRecordUpdate {
  record_type?: RecordType;
  record_date?: string;
  chief_complaint?: string;
  diagnosis?: string;
  treatment_plan?: string;
  medications?: string;
  vital_signs?: string;
  lab_results?: string;
  notes?: string;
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
  active_providers: number;
  todays_appointments: number;
  pending_appointments: number;
  completed_appointments_this_week: number;
  cancelled_appointments_this_week: number;
}
export interface UpcomingAppointmentsResponse {
  items: AppointmentResponse[];
}