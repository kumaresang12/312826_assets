export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

export interface Patient {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email: string;
  address: string;
  emergency_contact: string;
  insurance_number: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface CreatePatientRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email?: string;
  address?: string;
  emergency_contact?: string;
  insurance_number?: string;
}

export interface UpdatePatientRequest {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: 'male' | 'female' | 'other';
  phone?: string;
  email?: string;
  address?: string;
  emergency_contact?: string;
  insurance_number?: string;
  status?: 'active' | 'inactive';
}

export interface Appointment {
  id: string;
  patient_id: string;
  patient_name: string;
  appointment_date: string;
  duration_minutes: number;
  purpose: string;
  doctor_name: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAppointmentRequest {
  patient_id: string;
  appointment_date: string;
  duration_minutes: number;
  doctor_name: string;
  purpose?: string;
  notes?: string;
}

export interface UpdateAppointmentRequest {
  appointment_date?: string;
  duration_minutes?: number;
  purpose?: string;
  doctor_name?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  notes?: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  patient_id: string;
  patient_name: string;
  issue_date: string;
  due_date: string;
  description: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  insurance_coverage: number;
  patient_balance: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateInvoiceRequest {
  patient_id: string;
  due_date: string;
  description: string;
  subtotal: number;
  tax_amount: number;
  insurance_coverage?: number;
}

export interface UpdateInvoiceRequest {
  due_date?: string;
  description?: string;
  subtotal?: number;
  tax_amount?: number;
  insurance_coverage?: number;
  status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
}

export interface Medication {
  id: string;
  name: string;
  description: string;
  category: 'antibiotics' | 'analgesics' | 'cardiovascular' | 'diabetes' | 'other';
  unit_price: number;
  stock_quantity: number;
  min_stock_level: number;
  is_low_stock: boolean;
  expiry_date: string;
  manufacturer: string;
  created_at: string;
  updated_at: string;
}

export interface CreateMedicationRequest {
  name: string;
  description?: string;
  category: 'antibiotics' | 'analgesics' | 'cardiovascular' | 'diabetes' | 'other';
  unit_price: number;
  stock_quantity: number;
  min_stock_level: number;
  expiry_date: string;
  manufacturer?: string;
}

export interface UpdateMedicationRequest {
  name?: string;
  description?: string;
  category?: 'antibiotics' | 'analgesics' | 'cardiovascular' | 'diabetes' | 'other';
  unit_price?: number;
  stock_quantity?: number;
  min_stock_level?: number;
  expiry_date?: string;
  manufacturer?: string;
}

export interface PatientListParams {
  search?: string;
  status?: 'active' | 'inactive';
  sort_by?: 'first_name' | 'last_name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AppointmentListParams {
  patient_id?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  date_from?: string;
  date_to?: string;
  sort_by?: 'appointment_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface InvoiceListParams {
  patient_id?: string;
  status?: string[];
  sort_by?: 'invoice_number' | 'due_date' | 'total_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MedicationListParams {
  search?: string;
  category?: string[];
  low_stock?: boolean;
  sort_by?: 'name' | 'stock_quantity' | 'unit_price';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PatientListResponse {
  data: Patient[];
  pagination: PaginationMeta;
}

export interface AppointmentListResponse {
  data: Appointment[];
  pagination: PaginationMeta;
}

export interface InvoiceListResponse {
  data: Invoice[];
  pagination: PaginationMeta;
}

export interface MedicationListResponse {
  data: Medication[];
  pagination: PaginationMeta;
}

export interface HealthResponse {
  status: string;
}

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'no-show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export const INVOICE_STATUS_OPTIONS = ['draft', 'sent', 'paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];

export const MEDICATION_CATEGORY_OPTIONS = ['antibiotics', 'analgesics', 'cardiovascular', 'diabetes', 'other'] as const;
export type MedicationCategory = typeof MEDICATION_CATEGORY_OPTIONS[number];