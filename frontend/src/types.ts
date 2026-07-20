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
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_number?: string;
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
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_number?: string;
  status: 'active' | 'inactive' | 'deceased';
  created_at: string;
  updated_at: string;
}

export interface PatientListParams {
  search?: string;
  status?: 'active' | 'inactive' | 'deceased';
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  data: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AppointmentRequest {
  patient_id: string;
  doctor_id: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: 'consultation' | 'follow_up' | 'procedure' | 'surgery' | 'emergency';
  notes?: string;
  status?: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: 'consultation' | 'follow_up' | 'procedure' | 'surgery' | 'emergency';
  notes?: string;
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  patient_name: string;
  doctor_name: string;
  created_at: string;
  updated_at: string;
}

export interface AppointmentListParams {
  doctor_id?: string;
  patient_id?: string;
  date_from?: string;
  date_to?: string;
  status?: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  page?: number;
  page_size?: number;
}

export interface AppointmentListResponse {
  data: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface InvoiceRequest {
  patient_id: string;
  appointment_id?: string | null;
  description: string;
  amount: number;
  due_date: string;
  status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  notes?: string;
}

export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  patient_id: string;
  appointment_id: string | null;
  description: string;
  amount: number;
  due_date: string;
  paid_date: string | null;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  notes?: string;
  patient_name: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface InvoiceListParams {
  patient_id?: string;
  status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface InvoiceListResponse {
  data: InvoiceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MedicationRequest {
  name: string;
  category: 'antibiotic' | 'painkiller' | 'vitamin' | 'vaccine' | 'other';
  manufacturer: string;
  dosage: string;
  unit_price: number;
  current_stock: number;
  minimum_stock: number;
  expiry_date?: string | null;
  notes?: string;
}

export interface MedicationResponse {
  id: string;
  name: string;
  category: 'antibiotic' | 'painkiller' | 'vitamin' | 'vaccine' | 'other';
  manufacturer: string;
  dosage: string;
  unit_price: number;
  current_stock: number;
  minimum_stock: number;
  expiry_date: string | null;
  notes?: string;
  is_low_stock: boolean;
  is_expired: boolean;
  created_at: string;
  updated_at: string;
}

export interface MedicationListParams {
  search?: string;
  category?: 'antibiotic' | 'painkiller' | 'vitamin' | 'vaccine' | 'other';
  low_stock?: boolean;
  page?: number;
  page_size?: number;
}

export interface MedicationListResponse {
  data: MedicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'doctor' | 'nurse' | 'pharmacy' | 'inventory' | 'billing';
  department?: string;
  license_number?: string;
  status?: 'active' | 'inactive' | 'suspended';
}

export interface UserResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'doctor' | 'nurse' | 'pharmacy' | 'inventory' | 'billing';
  department?: string;
  license_number?: string;
  status: 'active' | 'inactive' | 'suspended';
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserListParams {
  role?: 'admin' | 'doctor' | 'nurse' | 'pharmacy' | 'inventory' | 'billing';
  status?: 'active' | 'inactive' | 'suspended';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  data: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'procedure', 'surgery', 'emergency'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];

export const INVOICE_STATUS_OPTIONS = ['draft', 'sent', 'paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];

export const MEDICATION_CATEGORY_OPTIONS = ['antibiotic', 'painkiller', 'vitamin', 'vaccine', 'other'] as const;
export type MedicationCategory = typeof MEDICATION_CATEGORY_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['admin', 'doctor', 'nurse', 'pharmacy', 'inventory', 'billing'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];