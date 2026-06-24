export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'procedure', 'telehealth'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];

export const INVOICE_STATUS_OPTIONS = ['draft', 'pending', 'paid', 'partially_paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['cash', 'credit_card', 'debit_card', 'insurance', 'check', 'bank_transfer'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export interface Patient {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email?: string;
  phone: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  allergies?: string;
  notes?: string;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}

export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email?: string;
  phone: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  allergies?: string;
  notes?: string;
}

export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  email?: string;
  phone?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  allergies?: string;
  notes?: string;
  status?: PatientStatus;
}

export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  sort_by?: 'last_name' | 'mrn' | 'created_at';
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
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  appointment_type: AppointmentType;
  scheduled_time: string;
  duration_minutes: number;
  reason: string;
  department?: string;
  provider_name?: string;
  notes?: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreate {
  patient_id: string;
  appointment_type: AppointmentType;
  scheduled_time: string;
  duration_minutes: number;
  reason: string;
  department?: string;
  provider_name?: string;
  notes?: string;
}

export interface AppointmentUpdate {
  appointment_type?: AppointmentType;
  scheduled_time?: string;
  duration_minutes?: number;
  reason?: string;
  department?: string;
  provider_name?: string;
  notes?: string;
  status?: AppointmentStatus;
}

export interface AppointmentListParams {
  patient_id?: string;
  status?: AppointmentStatus;
  appointment_type?: AppointmentType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'scheduled_time' | 'created_at';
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

export interface LineItem {
  id?: string;
  description: string;
  cpt_code?: string;
  quantity: number;
  unit_price: number;
  total?: number;
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  payment_method: PaymentMethod;
  reference_number?: string;
  notes?: string;
  payment_date: string;
  created_at: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  appointment_id?: string;
  invoice_date: string;
  due_date?: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  status: InvoiceStatus;
  notes?: string;
  line_items: LineItem[];
  payments: Payment[];
  created_at: string;
  updated_at: string;
}

export interface InvoiceCreate {
  patient_id: string;
  appointment_id?: string;
  due_date?: string;
  notes?: string;
  line_items: LineItem[];
}

export interface InvoiceUpdate {
  due_date?: string;
  notes?: string;
  status?: InvoiceStatus;
  line_items?: LineItem[];
}

export interface InvoiceListParams {
  patient_id?: string;
  status?: InvoiceStatus;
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

export interface PaymentCreate {
  amount: number;
  payment_method: PaymentMethod;
  reference_number?: string;
  notes?: string;
}

export interface DashboardStats {
  total_patients: number;
  active_patients: number;
  todays_appointments: number;
  pending_appointments: number;
  total_revenue: number;
  outstanding_balance: number;
  overdue_invoices: number;
  recent_patients: Patient[];
  upcoming_appointments: Appointment[];
}