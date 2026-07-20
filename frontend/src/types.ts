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
  medical_history?: string;
  allergies?: string;
  status: 'active' | 'inactive' | 'discharged';
}

export interface PatientResponse {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_history?: string;
  allergies?: string;
  status: 'active' | 'inactive' | 'discharged';
  created_at: string;
  updated_at: string;
}

export interface AppointmentRequest {
  patient_id: string;
  doctor_name: string;
  appointment_date: string;
  appointment_time: string;
  type: 'consultation' | 'follow_up' | 'emergency' | 'surgery' | 'checkup';
  notes?: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  doctor_name: string;
  appointment_date: string;
  appointment_time: string;
  type: 'consultation' | 'follow_up' | 'emergency' | 'surgery' | 'checkup';
  notes?: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  created_at: string;
  updated_at: string;
}

export interface BillRequest {
  patient_id: string;
  amount: number;
  description: string;
  service_date?: string;
  due_date?: string;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
}

export interface BillResponse {
  id: string;
  bill_number: string;
  patient_id: string;
  amount: number;
  description: string;
  service_date?: string;
  due_date?: string;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface MedicationRequest {
  name: string;
  category: 'antibiotics' | 'painkillers' | 'vitamins' | 'cardiac' | 'diabetes' | 'other';
  description?: string;
  unit_price: number;
  stock_quantity: number;
  manufacturer?: string;
  expiry_date?: string;
}

export interface MedicationResponse {
  id: string;
  name: string;
  category: 'antibiotics' | 'painkillers' | 'vitamins' | 'cardiac' | 'diabetes' | 'other';
  description?: string;
  unit_price: number;
  stock_quantity: number;
  manufacturer?: string;
  expiry_date?: string;
  created_at: string;
  updated_at: string;
}

export interface PatientsListParams {
  search?: string;
  status?: 'active' | 'inactive' | 'discharged';
  page?: number;
  page_size?: number;
}

export interface PatientsListResponse {
  patients: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AppointmentsListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentsListResponse {
  appointments: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BillsListParams {
  patient_id?: string;
  status?: 'pending' | 'paid' | 'overdue' | 'cancelled';
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface BillsListResponse {
  bills: BillResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MedicationsListParams {
  search?: string;
  category?: string[];
  in_stock?: boolean;
  page?: number;
  page_size?: number;
}

export interface MedicationsListResponse {
  medications: MedicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'discharged'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'emergency', 'surgery', 'checkup'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const BILL_STATUS_OPTIONS = ['pending', 'paid', 'overdue', 'cancelled'] as const;
export type BillStatus = typeof BILL_STATUS_OPTIONS[number];

export const MEDICATION_CATEGORY_OPTIONS = ['antibiotics', 'painkillers', 'vitamins', 'cardiac', 'diabetes', 'other'] as const;
export type MedicationCategory = typeof MEDICATION_CATEGORY_OPTIONS[number];