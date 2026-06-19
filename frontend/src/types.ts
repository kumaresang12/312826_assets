export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodType = typeof BLOOD_TYPE_OPTIONS[number];
export const DOCTOR_SPECIALTY_OPTIONS = ['general_practice', 'cardiology', 'dermatology', 'neurology', 'orthopedics', 'pediatrics'] as const;
export type DoctorSpecialty = typeof DOCTOR_SPECIALTY_OPTIONS[number];
export const DOCTOR_STATUS_OPTIONS = ['active', 'on_leave', 'inactive'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const INVOICE_STATUS_OPTIONS = ['pending', 'paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];

export interface PatientResponse {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  blood_type?: BloodType;
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  blood_type?: BloodType;
  phone: string;
  email: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_notes?: string;
}

export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  blood_type?: BloodType;
  phone?: string;
  email?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_notes?: string;
}

export interface PatientListParams {
  search?: string;
  gender?: Gender;
  blood_type?: BloodType;
  sort_by?: 'first_name' | 'last_name' | 'date_of_birth' | 'created_at';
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

export interface DoctorResponse {
  id: string;
  first_name: string;
  last_name: string;
  specialty: DoctorSpecialty;
  phone: string;
  email: string;
  license_number?: string;
  consultation_fee?: number;
  status: DoctorStatus;
  created_at: string;
  updated_at: string;
}

export interface DoctorCreate {
  first_name: string;
  last_name: string;
  specialty: DoctorSpecialty;
  phone: string;
  email: string;
  license_number?: string;
  consultation_fee?: number;
  status?: DoctorStatus;
}

export interface DoctorUpdate {
  first_name?: string;
  last_name?: string;
  specialty?: DoctorSpecialty;
  phone?: string;
  email?: string;
  license_number?: string;
  consultation_fee?: number;
  status?: DoctorStatus;
}

export interface DoctorListParams {
  search?: string;
  specialty?: DoctorSpecialty;
  status?: DoctorStatus;
  sort_by?: 'first_name' | 'last_name' | 'specialty' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DoctorListResponse {
  items: DoctorResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  reason: string;
  notes?: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes?: number;
  reason: string;
  notes?: string;
  status?: AppointmentStatus;
}

export interface AppointmentUpdate {
  appointment_date?: string;
  appointment_time?: string;
  duration_minutes?: number;
  reason?: string;
  notes?: string;
  status?: AppointmentStatus;
}

export interface AppointmentListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: AppointmentStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'appointment_date' | 'created_at';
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

export interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
  line_total?: number;
}

export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  patient_id: string;
  patient_name: string;
  appointment_id?: string;
  issue_date: string;
  due_date: string;
  items: InvoiceItem[];
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  notes?: string;
  status: InvoiceStatus;
  created_at: string;
  updated_at: string;
}

export interface InvoiceCreate {
  patient_id: string;
  appointment_id?: string;
  issue_date: string;
  due_date: string;
  items: Omit<InvoiceItem, 'line_total'>[];
  notes?: string;
  status?: InvoiceStatus;
}

export interface InvoiceUpdate {
  issue_date?: string;
  due_date?: string;
  items?: Omit<InvoiceItem, 'line_total'>[];
  notes?: string;
  status?: InvoiceStatus;
}

export interface InvoiceListParams {
  patient_id?: string;
  appointment_id?: string;
  status?: InvoiceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'invoice_number' | 'issue_date' | 'due_date' | 'total_amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface InvoiceListResponse {
  items: InvoiceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}