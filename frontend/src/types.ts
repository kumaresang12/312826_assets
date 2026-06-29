export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'deceased'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const DEPARTMENT_OPTIONS = ['general_medicine', 'cardiology', 'orthopedics', 'pediatrics', 'dermatology', 'neurology', 'gynecology'] as const;
export type Department = typeof DEPARTMENT_OPTIONS[number];
export const APPOINTMENT_TYPE_OPTIONS = ['consultation', 'follow_up', 'procedure', 'lab_work', 'imaging'] as const;
export type AppointmentType = typeof APPOINTMENT_TYPE_OPTIONS[number];
export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];
export const INVOICE_STATUS_OPTIONS = ['draft', 'pending', 'paid', 'partially_paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['cash', 'credit_card', 'debit_card', 'insurance', 'bank_transfer'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const PATIENT_SORT_OPTIONS = ['created_at', 'last_name', 'mrn'] as const;
export type PatientSortBy = typeof PATIENT_SORT_OPTIONS[number];
export const APPOINTMENT_SORT_OPTIONS = ['appointment_datetime', 'created_at'] as const;
export type AppointmentSortBy = typeof APPOINTMENT_SORT_OPTIONS[number];
export const INVOICE_SORT_OPTIONS = ['invoice_date', 'due_date', 'total_amount', 'created_at'] as const;
export type InvoiceSortBy = typeof INVOICE_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  allergies: string | null;
  medical_history: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}

export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  email?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  allergies?: string | null;
  medical_history?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
}

export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone?: string;
  email?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  allergies?: string | null;
  medical_history?: string | null;
  insurance_provider?: string | null;
  insurance_policy_number?: string | null;
  status?: PatientStatus;
}

export interface PatientListParams {
  search?: string;
  status?: PatientStatus;
  sort_by?: PatientSortBy;
  order?: Order;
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

export interface AppointmentResponse {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  doctor_name: string;
  department: Department;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreate {
  patient_id: string;
  doctor_name: string;
  department: Department;
  appointment_datetime: string;
  duration_minutes: number;
  appointment_type: AppointmentType;
  reason?: string | null;
  notes?: string | null;
}

export interface AppointmentUpdate {
  doctor_name?: string;
  department?: Department;
  appointment_datetime?: string;
  duration_minutes?: number;
  appointment_type?: AppointmentType;
  status?: AppointmentStatus;
  reason?: string | null;
  notes?: string | null;
}

export interface AppointmentListParams {
  patient_id?: string;
  doctor_name?: string;
  status?: AppointmentStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: AppointmentSortBy;
  order?: Order;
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

export interface LineItem {
  id?: string;
  description: string;
  cpt_code?: string | null;
  quantity: number;
  unit_price: number;
  total?: number;
}

export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  appointment_id: string | null;
  invoice_date: string;
  due_date: string;
  line_items: LineItem[];
  subtotal: number;
  tax_amount: number;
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
  line_items: Omit<LineItem, 'id' | 'total'>[];
  notes?: string | null;
  due_date: string;
}

export interface InvoiceUpdate {
  status?: InvoiceStatus;
  notes?: string | null;
  due_date?: string;
}

export interface InvoiceListParams {
  patient_id?: string;
  status?: InvoiceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: InvoiceSortBy;
  order?: Order;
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

export interface PaymentCreate {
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
  total_invoices: number;
  pending_invoices: number;
  overdue_invoices: number;
  total_revenue: number;
  outstanding_balance: number;
}