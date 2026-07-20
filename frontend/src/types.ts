export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface PatientRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_id?: string;
  status?: 'active' | 'inactive' | 'deceased';
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  insurance_id: string;
  status: 'active' | 'inactive' | 'deceased';
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AppointmentRequest {
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_type: string;
  duration_minutes?: number;
  notes?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  doctor_id: string;
  patient_name: string;
  doctor_name: string;
  appointment_date: string;
  appointment_type: string;
  duration_minutes: number;
  notes: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  created_at: string;
  updated_at: string;
}

export interface AppointmentListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentListResponse {
  appointments: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface StaffRequest {
  first_name: string;
  last_name: string;
  role: 'doctor' | 'nurse' | 'admin' | 'lab_tech' | 'pharmacist';
  department: string;
  specialization?: string;
  license_number?: string;
  email: string;
  phone: string;
  hire_date?: string;
  status?: 'active' | 'inactive' | 'on_leave';
}

export interface StaffResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  role: 'doctor' | 'nurse' | 'admin' | 'lab_tech' | 'pharmacist';
  department: string;
  specialization: string;
  license_number: string;
  email: string;
  phone: string;
  hire_date: string;
  status: 'active' | 'inactive' | 'on_leave';
  created_at: string;
  updated_at: string;
}

export interface StaffListParams {
  role?: string;
  department?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface StaffListResponse {
  staff: StaffResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LabResultRequest {
  patient_id: string;
  ordered_by: string;
  test_type: string;
  test_description?: string;
  specimen_type?: string;
  collection_date?: string;
  results?: string;
  reference_range?: string;
  abnormal_flag?: boolean;
  notes?: string;
  status?: 'pending' | 'completed' | 'cancelled';
}

export interface LabResultResponse {
  id: string;
  test_id: string;
  patient_id: string;
  patient_name: string;
  ordered_by: string;
  doctor_name: string;
  test_type: string;
  test_description: string;
  specimen_type: string;
  collection_date: string;
  results: string;
  reference_range: string;
  abnormal_flag: boolean;
  notes: string;
  status: 'pending' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface LabResultListParams {
  patient_id?: string;
  test_type?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface LabResultListResponse {
  results: LabResultResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const STAFF_ROLE_OPTIONS = ['doctor', 'nurse', 'admin', 'lab_tech', 'pharmacist'] as const;
export type StaffRole = typeof STAFF_ROLE_OPTIONS[number];

export const STAFF_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type StaffStatus = typeof STAFF_STATUS_OPTIONS[number];

export const LAB_RESULT_STATUS_OPTIONS = ['pending', 'completed', 'cancelled'] as const;
export type LabResultStatus = typeof LAB_RESULT_STATUS_OPTIONS[number];