export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface DoctorRequest {
  name: string;
  specialization: 'cardiology' | 'neurology' | 'orthopedics' | 'pediatrics' | 'general';
  email: string;
  phone: string;
  license_number?: string;
  status?: 'active' | 'inactive' | 'on_leave';
}

export interface DoctorResponse {
  id: string;
  name: string;
  specialization: 'cardiology' | 'neurology' | 'orthopedics' | 'pediatrics' | 'general';
  email: string;
  phone: string;
  license_number: string;
  status: 'active' | 'inactive' | 'on_leave';
  created_at: string;
  updated_at: string;
}

export const SPECIALIZATION_OPTIONS = ['cardiology', 'neurology', 'orthopedics', 'pediatrics', 'general'] as const;
export type Specialization = typeof SPECIALIZATION_OPTIONS[number];

export const DOCTOR_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type DoctorStatus = typeof DOCTOR_STATUS_OPTIONS[number];

export interface ScheduleRequest {
  doctor_id: string;
  date: string;
  start_time: string;
  end_time: string;
  status?: 'available' | 'booked' | 'blocked';
  notes?: string;
}

export interface ScheduleResponse {
  id: string;
  doctor_id: string;
  doctor_name: string;
  date: string;
  start_time: string;
  end_time: string;
  status: 'available' | 'booked' | 'blocked';
  notes: string;
  created_at: string;
  updated_at: string;
}

export const SCHEDULE_STATUS_OPTIONS = ['available', 'booked', 'blocked'] as const;
export type ScheduleStatus = typeof SCHEDULE_STATUS_OPTIONS[number];

export interface BillRequest {
  patient_name: string;
  patient_email?: string;
  patient_phone?: string;
  services: string;
  amount: number;
  due_date?: string;
  status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  notes?: string;
}

export interface BillResponse {
  id: string;
  bill_number: string;
  patient_name: string;
  patient_email: string;
  patient_phone: string;
  services: string;
  amount: number;
  due_date: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  notes: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export const BILL_STATUS_OPTIONS = ['draft', 'sent', 'paid', 'overdue', 'cancelled'] as const;
export type BillStatus = typeof BILL_STATUS_OPTIONS[number];

export interface DoctorListParams {
  search?: string;
  specialization?: Specialization;
  status?: DoctorStatus;
  page?: number;
  page_size?: number;
}

export interface DoctorListResponse {
  doctors: DoctorResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ScheduleListParams {
  doctor_id?: string;
  date_from?: string;
  date_to?: string;
  status?: ScheduleStatus;
  page?: number;
  page_size?: number;
}

export interface ScheduleListResponse {
  schedules: ScheduleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BillListParams {
  search?: string;
  status?: BillStatus[];
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface BillListResponse {
  bills: BillResponse[];
  total: number;
  page: number;
  page_size: number;
}