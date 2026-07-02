export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const PATIENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['in_person', 'telemedicine'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const INVOICE_STATUS_OPTIONS = ['draft', 'pending', 'paid', 'partially_paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['cash', 'credit_card', 'debit_card', 'insurance', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export interface Patient {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email: string;
  phone: string;
  address: string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  status: PatientStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email: string;
  phone: string;
  address?: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  notes?: string | null;
}
export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  email?: string;
  phone?: string;
  address?: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  status?: PatientStatus;
  notes?: string | null;
}
export interface PatientListParams {
  search?: string;
  status?: PatientStatus | '';
  sort_by?: 'last_name' | 'created_at' | 'date_of_birth';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PatientListResponse {
  items: Patient[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Appointment {
  id: string;
  appointment_number: string;
  patient_id: string;
  patient_name: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason: string;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface AppointmentCreate {
  patient_id: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason: string;
  notes?: string | null;
}
export interface AppointmentUpdate {
  appointment_date?: string;
  appointment_time?: string;
  duration_minutes?: number;
  appointment_type?: AppointmentType;
  reason?: string;
  status?: AppointmentStatus;
  notes?: string | null;
}
export interface AppointmentListParams {
  patient_id?: string;
  status?: AppointmentStatus | '';
  appointment_type?: AppointmentType | '';
  date_from?: string;
  date_to?: string;
  sort_by?: 'appointment_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AppointmentListResponse {
  items: Appointment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
  amount?: number;
}
export interface Invoice {
  id: string;
  invoice_number: string;
  patient_id: string;
  patient_name: string;
  appointment_id: string | null;
  invoice_date: string;
  due_date: string;
  items: InvoiceItem[];
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  status: InvoiceStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface InvoiceCreate {
  patient_id: string;
  appointment_id?: string | null;
  invoice_date: string;
  due_date: string;
  items: { description: string; quantity: number; unit_price: number }[];
  tax_amount?: number;
  discount_amount?: number;
  notes?: string | null;
}
export interface InvoiceUpdate {
  due_date?: string;
  items?: { description: string; quantity: number; unit_price: number }[];
  tax_amount?: number;
  discount_amount?: number;
  status?: InvoiceStatus;
  notes?: string | null;
}
export interface InvoiceListParams {
  patient_id?: string;
  appointment_id?: string;
  status?: InvoiceStatus | '';
  date_from?: string;
  date_to?: string;
  sort_by?: 'invoice_date' | 'due_date' | 'total_amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InvoiceListResponse {
  items: Invoice[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Payment {
  id: string;
  invoice_id: string;
  payment_date: string;
  amount: number;
  payment_method: PaymentMethod;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
}
export interface PaymentCreate {
  payment_date: string;
  amount: number;
  payment_method: PaymentMethod;
  reference_number?: string | null;
  notes?: string | null;
}
export interface DashboardStats {
  total_patients: number;
  active_patients: number;
  todays_appointments: number;
  pending_appointments: number;
  completed_today: number;
  pending_invoices: number;
  total_revenue_this_month: number;
  outstanding_balance: number;
}
export interface TodayAppointmentsResponse {
  items: Appointment[];
}
export interface RecentPatientsResponse {
  items: Patient[];
}