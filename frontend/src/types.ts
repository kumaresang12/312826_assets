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
  gender?: Gender;
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_number?: string;
  allergies?: string;
  medical_history?: string;
  status?: PatientStatus;
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender?: Gender;
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_number?: string;
  allergies?: string;
  medical_history?: string;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}

export interface AppointmentRequest {
  patient_id: string;
  appointment_datetime: string;
  appointment_type: AppointmentType;
  provider_name: string;
  department?: string;
  reason?: string;
  notes?: string;
  status?: AppointmentStatus;
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  appointment_datetime: string;
  appointment_type: AppointmentType;
  provider_name: string;
  department?: string;
  reason?: string;
  notes?: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordRequest {
  patient_id: string;
  record_type: RecordType;
  record_date: string;
  provider_name?: string;
  department?: string;
  description: string;
  diagnosis_codes?: string;
  procedure_codes?: string;
  medications?: string;
  lab_values?: string;
  imaging_results?: string;
  follow_up_required?: boolean;
  follow_up_date?: string | null;
}

export interface MedicalRecordResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  record_type: RecordType;
  record_date: string;
  provider_name?: string;
  department?: string;
  description: string;
  diagnosis_codes?: string;
  procedure_codes?: string;
  medications?: string;
  lab_values?: string;
  imaging_results?: string;
  follow_up_required: boolean;
  follow_up_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  sort_by?: 'name' | 'created_at' | 'last_visit';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface AppointmentListParams {
  patient_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AppointmentStatus[];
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
  pages: number;
}

export interface MedicalRecordListParams {
  patient_id?: string;
  record_type?: RecordType[];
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
  pages: number;
}

export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'procedure', 'lab_test', 'imaging', 'emergency'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const RECORD_TYPE_OPTIONS = ['consultation', 'diagnosis', 'procedure', 'lab_result', 'imaging'] as const;
export type RecordType = typeof RECORD_TYPE_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];