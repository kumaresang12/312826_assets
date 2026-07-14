export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Student {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string | null;
  current_phase: 'application' | 'financial' | 'orientation' | 'provisioning' | 'completed';
  status: 'pending' | 'in_progress' | 'on_hold' | 'completed' | 'withdrawn';
  admission_decision: 'pending' | 'accepted' | 'rejected' | 'deferred' | null;
  enrollment_deposit_paid: boolean;
  enrollment_deposit_amount: number | null;
  created_at: string;
  updated_at: string;
}

export interface CreateStudentRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
}

export interface UpdateStudentRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  admission_decision?: 'pending' | 'accepted' | 'rejected' | 'deferred';
  enrollment_deposit_amount?: number;
}

export interface StudentsListResponse {
  items: Student[];
  total: number;
  page: number;
  page_size: number;
}

export interface StudentsListParams {
  search?: string;
  phase?: 'application' | 'financial' | 'orientation' | 'provisioning' | 'completed';
  status?: 'pending' | 'in_progress' | 'on_hold' | 'completed' | 'withdrawn';
  page?: number;
  page_size?: number;
}

export interface Hold {
  id: string;
  student_id: string;
  hold_type: 'financial' | 'academic' | 'administrative';
  reason: string;
  status: 'active' | 'resolved' | 'escalated';
  priority: number;
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateHoldRequest {
  student_id: string;
  hold_type: 'financial' | 'academic' | 'administrative';
  reason: string;
}

export interface HoldsListResponse {
  items: Hold[];
  total: number;
  page: number;
  page_size: number;
}

export interface HoldsListParams {
  student_id?: string;
  type?: 'financial' | 'academic' | 'administrative';
  status?: 'active' | 'resolved' | 'escalated';
  page?: number;
  page_size?: number;
}

export interface Payment {
  id: string;
  student_id: string;
  payment_number: string;
  amount: number;
  payment_type: 'enrollment_deposit' | 'tuition' | 'fees' | 'housing';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
  payment_method: string | null;
  stripe_payment_id: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentRequest {
  student_id: string;
  amount: number;
  payment_type: 'enrollment_deposit' | 'tuition' | 'fees' | 'housing';
  payment_method?: string;
}

export interface PaymentsListResponse {
  items: Payment[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentsListParams {
  student_id?: string;
  status?: string[];
  payment_type?: string[];
  page?: number;
  page_size?: number;
}

export interface Document {
  id: string;
  student_id: string;
  document_type: 'transcript' | 'fafsa' | 'id_verification' | 'medical_records' | 'enrollment_agreement';
  filename: string;
  file_size: number;
  mime_type: string;
  s3_key: string;
  status: 'pending' | 'verified' | 'rejected' | 'expired';
  description: string | null;
  verification_notes: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentsListResponse {
  items: Document[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentsListParams {
  student_id?: string;
  document_type?: 'transcript' | 'fafsa' | 'id_verification' | 'medical_records' | 'enrollment_agreement';
  status?: 'pending' | 'verified' | 'rejected' | 'expired';
  page?: number;
  page_size?: number;
}

export interface AuditLog {
  id: string;
  entity_type: 'student' | 'hold' | 'payment' | 'document';
  entity_id: string;
  action: string;
  user_id: string;
  changes: Record<string, unknown> | null;
  timestamp: string;
}

export interface AuditLogsListResponse {
  items: AuditLog[];
  total: number;
  page: number;
  page_size: number;
}

export interface AuditLogsListParams {
  student_id?: string;
  action?: string;
  entity_type?: 'student' | 'hold' | 'payment' | 'document';
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export const PHASE_OPTIONS = ['application', 'financial', 'orientation', 'provisioning', 'completed'] as const;
export type Phase = typeof PHASE_OPTIONS[number];

export const STATUS_OPTIONS = ['pending', 'in_progress', 'on_hold', 'completed', 'withdrawn'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const ADMISSION_DECISION_OPTIONS = ['pending', 'accepted', 'rejected', 'deferred'] as const;
export type AdmissionDecision = typeof ADMISSION_DECISION_OPTIONS[number];

export const HOLD_TYPE_OPTIONS = ['financial', 'academic', 'administrative'] as const;
export type HoldType = typeof HOLD_TYPE_OPTIONS[number];

export const HOLD_STATUS_OPTIONS = ['active', 'resolved', 'escalated'] as const;
export type HoldStatus = typeof HOLD_STATUS_OPTIONS[number];

export const PAYMENT_TYPE_OPTIONS = ['enrollment_deposit', 'tuition', 'fees', 'housing'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'fafsa', 'id_verification', 'medical_records', 'enrollment_agreement'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'verified', 'rejected', 'expired'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['student', 'hold', 'payment', 'document'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];