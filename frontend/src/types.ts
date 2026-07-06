export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  role: 'student' | 'guardian' | 'admin';
  status: 'active' | 'inactive' | 'pending_verification';
  date_of_birth: string | null;
  address: string | null;
  emergency_contact: string | null;
  guardian_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string | null;
  role: 'student' | 'guardian' | 'admin';
  date_of_birth?: string | null;
  address?: string | null;
  emergency_contact?: string | null;
  guardian_id?: string | null;
}

export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  status?: 'active' | 'inactive' | 'pending_verification';
  date_of_birth?: string | null;
  address?: string | null;
  emergency_contact?: string | null;
}

export interface UserListParams {
  role?: 'student' | 'guardian' | 'admin';
  status?: 'active' | 'inactive' | 'pending_verification';
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  users: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentResponse {
  id: string;
  user_id: string;
  document_type: 'transcript' | 'id_document' | 'medical_record' | 'guardian_consent';
  file_name: string;
  file_size: number;
  file_url: string;
  status: 'pending' | 'verified' | 'rejected' | 'expired';
  verification_notes: string | null;
  expiry_date: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateDocumentRequest {
  user_id: string;
  document_type: 'transcript' | 'id_document' | 'medical_record' | 'guardian_consent';
  file: File;
  expiry_date?: string | null;
}

export interface UpdateDocumentRequest {
  status?: 'pending' | 'verified' | 'rejected' | 'expired';
  verification_notes?: string | null;
  expiry_date?: string | null;
}

export interface DocumentListParams {
  user_id?: string;
  status?: 'pending' | 'verified' | 'rejected' | 'expired';
  document_type?: 'transcript' | 'id_document' | 'medical_record' | 'guardian_consent';
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  documents: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CourseResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: 'mathematics' | 'science' | 'language' | 'arts' | 'elective';
  level: 'beginner' | 'intermediate' | 'advanced';
  credits: number;
  fee: number;
  max_capacity: number;
  current_enrollment: number;
  start_date: string;
  end_date: string;
  prerequisites: string[];
  instructor: string | null;
  schedule: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateCourseRequest {
  code: string;
  name: string;
  description?: string | null;
  category: 'mathematics' | 'science' | 'language' | 'arts' | 'elective';
  level: 'beginner' | 'intermediate' | 'advanced';
  credits: number;
  fee: number;
  max_capacity: number;
  start_date: string;
  end_date: string;
  prerequisites?: string[];
  instructor?: string | null;
  schedule?: string | null;
}

export interface UpdateCourseRequest {
  name?: string;
  description?: string | null;
  fee?: number;
  max_capacity?: number;
  start_date?: string;
  end_date?: string;
  prerequisites?: string[];
  instructor?: string | null;
  schedule?: string | null;
  is_active?: boolean;
}

export interface CourseListParams {
  category?: 'mathematics' | 'science' | 'language' | 'arts' | 'elective';
  level?: 'beginner' | 'intermediate' | 'advanced';
  available_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface CourseListResponse {
  courses: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EnrollmentResponse {
  id: string;
  user_id: string;
  course_id: string;
  enrollment_number: string;
  status: 'pending' | 'approved' | 'rejected' | 'enrolled' | 'completed';
  enrollment_date: string;
  completion_date: string | null;
  grade: string | null;
  notes: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateEnrollmentRequest {
  user_id: string;
  course_id: string;
  notes?: string | null;
}

export interface UpdateEnrollmentRequest {
  status?: 'pending' | 'approved' | 'rejected' | 'enrolled' | 'completed';
  completion_date?: string | null;
  grade?: string | null;
  notes?: string | null;
}

export interface EnrollmentListParams {
  user_id?: string;
  course_id?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'enrolled' | 'completed';
  page?: number;
  page_size?: number;
}

export interface EnrollmentListResponse {
  enrollments: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentResponse {
  id: string;
  user_id: string;
  enrollment_id: string | null;
  payment_number: string;
  payment_type: 'tuition' | 'application_fee' | 'material_fee' | 'late_fee';
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_method: 'credit_card' | 'debit_card' | 'bank_transfer' | 'paypal';
  stripe_payment_intent_id: string | null;
  transaction_fee: number;
  due_date: string;
  paid_at: string | null;
  failure_reason: string | null;
  refund_amount: number | null;
  refunded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentRequest {
  user_id: string;
  enrollment_id?: string | null;
  payment_type: 'tuition' | 'application_fee' | 'material_fee' | 'late_fee';
  amount: number;
  currency?: string;
  payment_method: 'credit_card' | 'debit_card' | 'bank_transfer' | 'paypal';
  due_date: string;
}

export interface UpdatePaymentRequest {
  status?: 'pending' | 'completed' | 'failed' | 'refunded';
  stripe_payment_intent_id?: string | null;
  transaction_fee?: number;
  paid_at?: string | null;
  failure_reason?: string | null;
  refund_amount?: number | null;
}

export interface PaymentListParams {
  user_id?: string;
  status?: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_type?: 'tuition' | 'application_fee' | 'material_fee' | 'late_fee';
  page?: number;
  page_size?: number;
}

export interface PaymentListResponse {
  payments: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const ROLE_OPTIONS = ['student', 'guardian', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive', 'pending_verification'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'id_document', 'medical_record', 'guardian_consent'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'verified', 'rejected', 'expired'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const COURSE_CATEGORY_OPTIONS = ['mathematics', 'science', 'language', 'arts', 'elective'] as const;
export type CourseCategory = typeof COURSE_CATEGORY_OPTIONS[number];

export const COURSE_LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;
export type CourseLevel = typeof COURSE_LEVEL_OPTIONS[number];

export const ENROLLMENT_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'enrolled', 'completed'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export const PAYMENT_TYPE_OPTIONS = ['tuition', 'application_fee', 'material_fee', 'late_fee'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['credit_card', 'debit_card', 'bank_transfer', 'paypal'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];