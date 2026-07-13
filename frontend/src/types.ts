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
  gender: PatientGender;
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_number?: string;
  status?: PatientStatus;
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: PatientGender;
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_number?: string;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}

export interface DoctorRequest {
  first_name: string;
  last_name: string;
  npi: string;
  department: DoctorDepartment;
  specialization: string;
  phone: string;
  email: string;
  office_address?: string;
}

export interface DoctorResponse {
  id: string;
  first_name: string;
  last_name: string;
  npi: string;
  department: DoctorDepartment;
  specialization: string;
  phone: string;
  email: string;
  office_address?: string;
  created_at: string;
  updated_at: string;
}

export interface AppointmentRequest {
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  consultation_type: ConsultationType;
  duration_minutes?: number;
  reason?: string;
  notes?: string;
  status?: AppointmentStatus;
}

export interface AppointmentResponse {
  id: string;
  appointment_number: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  consultation_type: ConsultationType;
  duration_minutes: number;
  reason?: string;
  notes?: string;
  status: AppointmentStatus;
  patient_name?: string;
  doctor_name?: string;
  created_at: string;
  updated_at: string;
}

export interface BillRequest {
  patient_id: string;
  appointment_id: string;
  service_description: string;
  amount: number;
  insurance_amount?: number;
  patient_amount?: number;
  due_date: string;
  notes?: string;
  status?: BillStatus;
}

export interface BillResponse {
  id: string;
  bill_number: string;
  patient_id: string;
  appointment_id: string;
  service_description: string;
  amount: number;
  insurance_amount: number;
  patient_amount: number;
  due_date: string;
  notes?: string;
  status: BillStatus;
  patient_name?: string;
  is_overdue?: boolean;
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DoctorListParams {
  search?: string;
  department?: DoctorDepartment;
  page?: number;
  page_size?: number;
}

export interface DoctorListResponse {
  doctors: DoctorResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AppointmentListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: AppointmentStatus;
  date_from?: string;
  date_to?: string;
  consultation_type?: ConsultationType;
  page?: number;
  page_size?: number;
}

export interface AppointmentListResponse {
  appointments: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BillListParams {
  patient_id?: string;
  status?: BillStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface BillListResponse {
  bills: BillResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const PATIENT_GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type PatientGender = typeof PATIENT_GENDER_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const DOCTOR_DEPARTMENT_OPTIONS = ['cardiology', 'orthopedics', 'general_medicine', 'neurology', 'pediatrics'] as const;
export type DoctorDepartment = typeof DOCTOR_DEPARTMENT_OPTIONS[number];

export const CONSULTATION_TYPE_OPTIONS = ['general', 'follow_up', 'emergency', 'telehealth'] as const;
export type ConsultationType = typeof CONSULTATION_TYPE_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'checked_in', 'completed', 'cancelled'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const BILL_STATUS_OPTIONS = ['pending', 'paid', 'overdue', 'cancelled'] as const;
export type BillStatus = typeof BILL_STATUS_OPTIONS[number];