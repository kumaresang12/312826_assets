export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface Student {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  status: 'admitted' | 'enrolled' | 'completed' | 'withdrawn';
  population: 'domestic' | 'international' | 'transfer' | 'graduate';
  advisor_id: string | null;
  admission_offer_accepted: boolean;
  deposit_paid: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  population: 'domestic' | 'international' | 'transfer' | 'graduate';
  advisor_id?: string | null;
}

export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  status?: 'admitted' | 'enrolled' | 'completed' | 'withdrawn';
  advisor_id?: string | null;
  admission_offer_accepted?: boolean;
  deposit_paid?: boolean;
}

export const STATUS_OPTIONS = ['admitted', 'enrolled', 'completed', 'withdrawn'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const POPULATION_OPTIONS = ['domestic', 'international', 'transfer', 'graduate'] as const;
export type Population = typeof POPULATION_OPTIONS[number];

export interface Document {
  id: string;
  student_id: string;
  document_type: 'transcript' | 'immunization' | 'visa' | 'photo_id' | 'other';
  filename: string;
  file_size: number;
  file_url: string;
  status: 'pending' | 'submitted' | 'approved' | 'rejected';
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentCreate {
  student_id: string;
  document_type: 'transcript' | 'immunization' | 'visa' | 'photo_id' | 'other';
  filename: string;
  file_size: number;
  file_url: string;
}

export interface DocumentUpdate {
  status?: 'pending' | 'submitted' | 'approved' | 'rejected';
  review_notes?: string | null;
  reviewed_by?: string | null;
}

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'immunization', 'visa', 'photo_id', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'submitted', 'approved', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export interface HousingApplication {
  id: string;
  student_id: string;
  housing_preference: 'dormitory' | 'apartment' | 'shared' | 'single';
  meal_plan: 'full' | 'partial' | 'none' | null;
  roommate_preference: string | null;
  special_requirements: string | null;
  status: 'pending' | 'submitted' | 'approved' | 'denied';
  assigned_housing: string | null;
  created_at: string;
  updated_at: string;
}

export interface HousingApplicationCreate {
  student_id: string;
  housing_preference: 'dormitory' | 'apartment' | 'shared' | 'single';
  meal_plan?: 'full' | 'partial' | 'none' | null;
  roommate_preference?: string | null;
  special_requirements?: string | null;
}

export interface HousingApplicationUpdate {
  housing_preference?: 'dormitory' | 'apartment' | 'shared' | 'single';
  meal_plan?: 'full' | 'partial' | 'none' | null;
  roommate_preference?: string | null;
  special_requirements?: string | null;
  status?: 'pending' | 'submitted' | 'approved' | 'denied';
  assigned_housing?: string | null;
}

export const HOUSING_PREFERENCE_OPTIONS = ['dormitory', 'apartment', 'shared', 'single'] as const;
export type HousingPreference = typeof HOUSING_PREFERENCE_OPTIONS[number];

export const MEAL_PLAN_OPTIONS = ['full', 'partial', 'none'] as const;
export type MealPlan = typeof MEAL_PLAN_OPTIONS[number];

export const HOUSING_STATUS_OPTIONS = ['pending', 'submitted', 'approved', 'denied'] as const;
export type HousingStatus = typeof HOUSING_STATUS_OPTIONS[number];

export interface Appointment {
  id: string;
  student_id: string;
  advisor_id: string;
  scheduled_date: string;
  scheduled_time: string;
  duration_minutes: number;
  meeting_type: 'in_person' | 'video' | 'phone';
  meeting_location: string | null;
  agenda: string | null;
  notes: string | null;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreate {
  student_id: string;
  advisor_id: string;
  scheduled_date: string;
  scheduled_time: string;
  duration_minutes?: number;
  meeting_type?: 'in_person' | 'video' | 'phone';
  meeting_location?: string | null;
  agenda?: string | null;
}

export interface AppointmentUpdate {
  scheduled_date?: string;
  scheduled_time?: string;
  duration_minutes?: number;
  meeting_type?: 'in_person' | 'video' | 'phone';
  meeting_location?: string | null;
  agenda?: string | null;
  notes?: string | null;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
}

export const MEETING_TYPE_OPTIONS = ['in_person', 'video', 'phone'] as const;
export type MeetingType = typeof MEETING_TYPE_OPTIONS[number];

export const APPOINTMENT_STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = typeof APPOINTMENT_STATUS_OPTIONS[number];

export interface Advisor {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  department: string;
  title: string | null;
  office_location: string | null;
  max_advisees: number;
  current_advisees: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  student_id: string;
  amount: number;
  payment_type: 'enrollment_deposit' | 'housing_deposit' | 'tuition' | 'fees';
  payment_method: 'credit_card' | 'debit_card' | 'bank_transfer' | 'check' | null;
  transaction_id: string | null;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
  failure_reason: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentCreate {
  student_id: string;
  amount: number;
  payment_type: 'enrollment_deposit' | 'housing_deposit' | 'tuition' | 'fees';
  payment_method: 'credit_card' | 'debit_card' | 'bank_transfer' | 'check';
}

export const PAYMENT_TYPE_OPTIONS = ['enrollment_deposit', 'housing_deposit', 'tuition', 'fees'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['credit_card', 'debit_card', 'bank_transfer', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export interface ListResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface StudentsListParams {
  search?: string;
  status?: string;
  population?: string;
  page?: number;
  page_size?: number;
}

export interface DocumentsListParams {
  student_id?: string;
  document_type?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface HousingApplicationsListParams {
  student_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface AppointmentsListParams {
  student_id?: string;
  advisor_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AdvisorsListParams {
  search?: string;
  department?: string;
  available_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface AdviseesListParams {
  status?: string;
  page?: number;
  page_size?: number;
}

export interface PaymentsListParams {
  student_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface DashboardStats {
  total_students: number;
  enrolled_students: number;
  pending_documents: number;
  completed_onboarding: number;
  average_completion_time: number;
  completion_rate: number;
}

export interface StudentProgress {
  student_id: string;
  completion_percentage: number;
  tasks: Array<{
    task_name: string;
    status: 'pending' | 'in_progress' | 'completed' | 'blocked';
    due_date: string | null;
    completed_at: string | null;
  }>;
}