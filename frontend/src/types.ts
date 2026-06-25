export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const DOCTOR_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodType = typeof BLOOD_TYPE_OPTIONS[number];
export const WORKING_DAY_OPTIONS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type WorkingDay = typeof WORKING_DAY_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['in_person', 'telehealth', 'home_visit'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const INVOICE_STATUS_OPTIONS = ['draft', 'pending', 'paid', 'partially_paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['credit_card', 'debit_card', 'bank_transfer', 'cash', 'insurance'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: Gender;
  address: string | null;
  blood_type: string | null;
  allergies: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  status: PatientStatus;
  no_show_count: number;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: Gender;
  address?: string;
  blood_type?: BloodType | null;
  allergies?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  blood_type?: BloodType | null;
  allergies?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  status?: PatientStatus;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  sort_by?: 'created_at' | 'last_name' | 'mrn';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DoctorResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialization: string;
  license_number: string;
  qualifications: string | null;
  consultation_fee: number;
  working_hours_start: string;
  working_hours_end: string;
  working_days: string[];
  rating: number;
  total_reviews: number;
  status: DoctorStatus;
  created_at: string;
  updated_at: string;
}
export interface DoctorCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialization: string;
  license_number: string;
  qualifications?: string | null;
  consultation_fee?: number;
  working_hours_start?: string;
  working_hours_end?: string;
  working_days?: WorkingDay[];
}
export interface DoctorUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  specialization?: string;
  qualifications?: string | null;
  consultation_fee?: number;
  working_hours_start?: string;
  working_hours_end?: string;
  working_days?: WorkingDay[];
  status?: DoctorStatus;
}
export interface DoctorListParams {
  search?: string;
  specialization?: string;
  status?: DoctorStatus;
  sort_by?: 'created_at' | 'last_name' | 'rating';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DoctorListResponse {
  items: DoctorResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DoctorAvailabilitySlot {
  start_time: string;
  end_time: string;
  available: boolean;
}
export interface DoctorAvailabilityResponse {
  doctor_id: string;
  date: string;
  slots: DoctorAvailabilitySlot[];
}
export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  doctor_specialization: string;
  appointment_datetime: string;
  appointment_type: AppointmentType;
  duration_minutes: number;
  reason_for_visit: string;
  symptoms: string | null;
  notes: string | null;
  status: AppointmentStatus;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  appointment_datetime: string;
  appointment_type: AppointmentType;
  duration_minutes?: number;
  reason_for_visit: string;
  symptoms?: string | null;
  notes?: string | null;
}
export interface AppointmentUpdate {
  appointment_datetime?: string;
  appointment_type?: AppointmentType;
  duration_minutes?: number;
  reason_for_visit?: string;
  symptoms?: string | null;
  notes?: string | null;
  status?: AppointmentStatus;
}
export interface AppointmentListParams {
  patient_id?: string;
  doctor_id?: string;
  status?: AppointmentStatus;
  date_from?: string;
  date_to?: string;
  appointment_type?: AppointmentType;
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
}
export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}
export interface InvoiceItemCreate {
  description: string;
  quantity: number;
  unit_price: number;
}
export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  patient_id: string;
  patient_name: string;
  appointment_id: string | null;
  due_date: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  paid_amount: number;
  balance_due: number;
  status: InvoiceStatus;
  notes: string | null;
  items: InvoiceItem[];
  created_at: string;
  updated_at: string;
}
export interface InvoiceCreate {
  patient_id: string;
  appointment_id?: string | null;
  due_date: string;
  notes?: string | null;
  items: InvoiceItemCreate[];
}
export interface InvoiceUpdate {
  due_date?: string;
  notes?: string | null;
  status?: InvoiceStatus;
}
export interface InvoiceListParams {
  patient_id?: string;
  status?: InvoiceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'due_date' | 'total_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InvoiceListResponse {
  items: InvoiceResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface PaymentCreate {
  amount: number;
  payment_method: PaymentMethod;
  transaction_reference?: string | null;
  notes?: string | null;
}
export interface PaymentResponse {
  id: string;
  invoice_id: string;
  amount: number;
  payment_method: PaymentMethod;
  transaction_reference: string | null;
  status: PaymentStatus;
  notes: string | null;
  created_at: string;
}
export interface DashboardStats {
  total_patients: number;
  total_doctors: number;
  appointments_today: number;
  appointments_this_week: number;
  pending_invoices: number;
  revenue_this_month: number;
  no_show_rate: number;
  recent_appointments: AppointmentResponse[];
}