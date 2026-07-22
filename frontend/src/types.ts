export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const CLINICIAN_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type ClinicianStatus = typeof CLINICIAN_STATUS_OPTIONS[number];

export const RECORD_TYPE_OPTIONS = ['allergy', 'medication', 'lab_result', 'clinical_note'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];

export const SEVERITY_OPTIONS = ['low', 'moderate', 'high', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export interface PatientCreateRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_number?: string;
}

export interface PatientUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_number?: string;
  status?: PatientStatus;
}

export interface PatientResponse {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email: string;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  insurance_number: string;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreateRequest {
  patient_id: string;
  clinician_id: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes?: number;
  reason: string;
  notes?: string;
}

export interface AppointmentUpdateRequest {
  appointment_date?: string;
  appointment_time?: string;
  duration_minutes?: number;
  reason?: string;
  notes?: string;
  status?: AppointmentStatus;
}

export interface AppointmentResponse {
  id: string;
  appointment_number: string;
  patient_id: string;
  clinician_id: string;
  patient_name: string;
  clinician_name: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  reason: string;
  notes: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface ClinicianCreateRequest {
  first_name: string;
  last_name: string;
  specialization: string;
  license_number: string;
  phone: string;
  email: string;
}

export interface ClinicianUpdateRequest {
  first_name?: string;
  last_name?: string;
  specialization?: string;
  phone?: string;
  email?: string;
  status?: ClinicianStatus;
}

export interface ClinicianResponse {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  specialization: string;
  license_number: string;
  phone: string;
  email: string;
  status: ClinicianStatus;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordCreateRequest {
  patient_id: string;
  clinician_id?: string;
  record_type: RecordType;
  title: string;
  content: string;
  severity?: Severity;
  date_recorded: string;
}

export interface MedicalRecordUpdateRequest {
  title?: string;
  content?: string;
  severity?: Severity;
  date_recorded?: string;
}

export interface MedicalRecordResponse {
  id: string;
  patient_id: string;
  clinician_id: string;
  patient_name: string;
  clinician_name: string;
  record_type: RecordType;
  title: string;
  content: string;
  severity: Severity;
  date_recorded: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_patients: number;
  active_patients: number;
  total_appointments: number;
  todays_appointments: number;
  completed_appointments: number;
  cancelled_appointments: number;
  total_clinicians: number;
  active_clinicians: number;
}

export interface PatientListParams {
  search?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  data: PatientResponse[];
  pagination: PaginationMeta;
}

export interface AppointmentListParams {
  patient_id?: string;
  clinician_id?: string;
  status?: string[];
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentListResponse {
  data: AppointmentResponse[];
  pagination: PaginationMeta;
}

export interface ClinicianListParams {
  specialization?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface ClinicianListResponse {
  data: ClinicianResponse[];
  pagination: PaginationMeta;
}

export interface MedicalRecordListParams {
  patient_id?: string;
  record_type?: string[];
  page?: number;
  page_size?: number;
}

export interface MedicalRecordListResponse {
  data: MedicalRecordResponse[];
  pagination: PaginationMeta;
}