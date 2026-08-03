export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface LoginResponse {
  user: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  access_token: string;
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
}

export interface PatientResponse {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  medical_history: string | null;
  allergies: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface PatientUpdateRequest {
  phone?: string;
  medical_history?: string | null;
  allergies?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}

export interface DoctorResponse {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  specialization: string;
  license_number: string;
  phone: string;
  office_address: string | null;
  bio: string | null;
  availability_status: 'AVAILABLE' | 'UNAVAILABLE' | 'BUSY';
  created_at: string;
  updated_at: string;
}

export interface DoctorListResponse {
  data: DoctorResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: 'PENDING_APPROVAL' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';
  appointment_type: 'CONSULTATION' | 'CHECKUP' | 'FOLLOW_UP' | 'PROCEDURE';
  notes: string | null;
  rejection_reason: string | null;
  patient: PatientResponse;
  doctor: DoctorResponse;
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreateRequest {
  doctor_id: string;
  appointment_date: string;
  start_time: string;
  appointment_type: 'CONSULTATION' | 'CHECKUP' | 'FOLLOW_UP' | 'PROCEDURE';
  notes?: string | null;
}

export interface AppointmentListResponse {
  data: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AvailabilitySlotResponse {
  id: string;
  doctor_id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
  slot_type: 'REGULAR' | 'EMERGENCY' | 'BLOCKED';
  created_at: string;
  updated_at: string;
}

export interface AvailabilitySlotCreateRequest {
  date: string;
  start_time: string;
  end_time: string;
  slot_type?: 'REGULAR' | 'EMERGENCY' | 'BLOCKED';
}

export interface AvailabilitySlotUpdateRequest {
  start_time?: string;
  end_time?: string;
  is_available?: boolean;
  slot_type?: 'REGULAR' | 'EMERGENCY' | 'BLOCKED';
}

export interface AvailabilitySlotListResponse {
  data: AvailabilitySlotResponse[];
  total: number;
}

export interface UserListResponse {
  data: Array<{
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
    is_active: boolean;
    last_login: string | null;
    created_at: string;
  }>;
  total: number;
  page: number;
  page_size: number;
}

export interface AuditLogListResponse {
  data: Array<{
    id: string;
    entity_type: 'USER' | 'APPOINTMENT' | 'AVAILABILITY_SLOT' | 'PATIENT' | 'DOCTOR';
    entity_id: string;
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT';
    user_id: string;
    user_email: string;
    changes: object | null;
    ip_address: string | null;
    user_agent: string | null;
    timestamp: string;
  }>;
  total: number;
  page: number;
  page_size: number;
}

export interface AppointmentListParams {
  status?: 'PENDING_APPROVAL' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';
  page?: number;
}

export interface DoctorListParams {
  specialization?: string;
  availability_date?: string;
}

export interface DoctorAvailabilityParams {
  start_date?: string;
  end_date?: string;
}

export interface AdminAppointmentListParams {
  status?: 'PENDING_APPROVAL' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';
  doctor_id?: string;
  patient_id?: string;
  date?: string;
  page?: number;
}

export interface UserListParams {
  role?: string[];
  active_only?: boolean;
  search?: string;
  page?: number;
}

export interface AuditLogListParams {
  entity_type?: 'USER' | 'APPOINTMENT' | 'AVAILABILITY_SLOT' | 'PATIENT' | 'DOCTOR';
  action?: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT';
  user_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
}

export const APPOINTMENT_STATUS_OPTIONS = ['PENDING_APPROVAL', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const APPOINTMENT_TYPE_OPTIONS = ['CONSULTATION', 'CHECKUP', 'FOLLOW_UP', 'PROCEDURE'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];

export const AVAILABILITY_STATUS_OPTIONS = ['AVAILABLE', 'UNAVAILABLE', 'BUSY'] as const;
export type AvailabilityStatus = typeof AVAILABILITY_STATUS_OPTIONS[number];

export const SLOT_TYPE_OPTIONS = ['REGULAR', 'EMERGENCY', 'BLOCKED'] as const;
export type SlotType = typeof SLOT_TYPE_OPTIONS[number];

export const ROLE_OPTIONS = ['PATIENT', 'DOCTOR', 'ADMIN'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['USER', 'APPOINTMENT', 'AVAILABILITY_SLOT', 'PATIENT', 'DOCTOR'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'] as const;
export type Action = typeof ACTION_OPTIONS[number];