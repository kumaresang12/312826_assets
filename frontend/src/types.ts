export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface DoctorCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialization: string;
  license_number: string;
  years_experience?: number;
  consultation_fee?: number;
  status?: DoctorStatus;
}

export interface DoctorUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  specialization?: string;
  years_experience?: number;
  consultation_fee?: number;
  status?: DoctorStatus;
}

export interface DoctorResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialization: string;
  license_number: string;
  years_experience: number;
  consultation_fee: number;
  status: DoctorStatus;
  created_at: string;
  updated_at: string;
}

export const DOCTOR_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];

export interface AppointmentCreate {
  doctor_id: string;
  patient_name: string;
  patient_phone: string;
  patient_email?: string;
  appointment_date: string;
  appointment_time: string;
  reason?: string;
  notes?: string;
}

export interface AppointmentUpdate {
  patient_name?: string;
  patient_phone?: string;
  patient_email?: string;
  appointment_date?: string;
  appointment_time?: string;
  reason?: string;
  notes?: string;
  status?: AppointmentStatus;
}

export interface AppointmentResponse {
  id: string;
  appointment_number: string;
  doctor_id: string;
  doctor_name: string;
  doctor_specialization: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  notes: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export interface BillCreate {
  appointment_id: string;
  patient_name: string;
  patient_phone?: string;
  consultation_fee: number;
  additional_charges?: number;
  discount?: number;
  notes?: string;
}

export interface BillUpdate {
  patient_name?: string;
  patient_phone?: string;
  consultation_fee?: number;
  additional_charges?: number;
  discount?: number;
  notes?: string;
  status?: BillStatus;
}

export interface BillResponse {
  id: string;
  bill_number: string;
  appointment_id: string;
  appointment_number: string;
  patient_name: string;
  patient_phone: string;
  consultation_fee: number;
  additional_charges: number;
  discount: number;
  total_amount: number;
  paid_amount: number;
  balance_amount: number;
  status: BillStatus;
  due_date: string;
  paid_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export const BILL_STATUS_OPTIONS = ['pending', 'paid', 'overdue', 'cancelled'] as const;
export type BillStatus = typeof BILL_STATUS_OPTIONS[number];

export interface PaymentCreate {
  amount: number;
  payment_method: PaymentMethod;
  reference_number?: string;
  notes?: string;
}

export const PAYMENT_METHOD_OPTIONS = ['cash', 'card', 'bank_transfer', 'insurance'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export interface DoctorListParams {
  specialization?: string;
  status?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface DoctorListResponse {
  data: DoctorResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AppointmentListParams {
  doctor_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentListResponse {
  data: AppointmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BillListParams {
  status?: string;
  patient_name?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface BillListResponse {
  data: BillResponse[];
  total: number;
  page: number;
  page_size: number;
}