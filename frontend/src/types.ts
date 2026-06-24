export const STUDENT_STATUS_OPTIONS = ['PENDING', 'ACTIVE', 'SUSPENDED', 'GRADUATED'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const COHORT_STATUS_OPTIONS = ['UPCOMING', 'ACTIVE', 'COMPLETED'] as const;
export type CohortStatus = typeof COHORT_STATUS_OPTIONS[number];
export const FEE_TYPE_OPTIONS = ['ONE_TIME', 'RECURRING', 'COURSE_SPECIFIC', 'COHORT_BASED', 'LATE_PAYMENT'] as const;
export type FeeType = typeof FEE_TYPE_OPTIONS[number];
export const FEE_STATUS_OPTIONS = ['PENDING', 'ACTIVE', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'REFUNDED'] as const;
export type FeeStatus = typeof FEE_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER', 'CHECK', 'CASH'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  full_name: string;
  email: string;
  phone: string | null;
  cohort_id: string | null;
  cohort_name: string | null;
  status: StudentStatus;
  canvas_user_id: string | null;
  orientation_completed: boolean;
  total_fees_due: number;
  total_paid: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  full_name: string;
  email: string;
  phone?: string;
  cohort_id?: string;
  status?: StudentStatus;
}
export interface StudentUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  cohort_id?: string;
  status?: StudentStatus;
  canvas_user_id?: string;
  orientation_completed?: boolean;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  cohort_id?: string;
  sort_by?: 'created_at' | 'full_name' | 'email';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface CohortResponse {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  capacity: number | null;
  enrolled_count: number;
  status: CohortStatus;
  canvas_course_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface CohortCreate {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  capacity?: number;
  canvas_course_id?: string;
}
export interface CohortUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  capacity?: number;
  status?: CohortStatus;
  canvas_course_id?: string;
}
export interface CohortListParams {
  search?: string;
  status?: CohortStatus;
  page?: number;
  page_size?: number;
}
export interface CohortListResponse {
  items: CohortResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface FeeResponse {
  id: string;
  fee_number: string;
  student_id: string;
  student_name: string;
  fee_type: FeeType;
  description: string | null;
  amount: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  due_date: string;
  status: FeeStatus;
  discount_code: string | null;
  waiver_percentage: number | null;
  created_at: string;
  updated_at: string;
}
export interface FeeCreate {
  student_id: string;
  fee_type: FeeType;
  description?: string;
  amount: number;
  tax_amount?: number;
  due_date: string;
  discount_code?: string;
  waiver_percentage?: number;
}
export interface FeeUpdate {
  fee_type?: FeeType;
  description?: string;
  amount?: number;
  tax_amount?: number;
  due_date?: string;
  status?: FeeStatus;
  discount_code?: string;
  waiver_percentage?: number;
}
export interface FeeListParams {
  student_id?: string;
  status?: FeeStatus;
  fee_type?: FeeType;
  page?: number;
  page_size?: number;
}
export interface FeeListResponse {
  items: FeeResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface PaymentResponse {
  id: string;
  payment_number: string;
  fee_id: string;
  student_id: string;
  student_name: string;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  transaction_reference: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  fee_id: string;
  amount: number;
  payment_method: PaymentMethod;
  transaction_reference?: string;
  notes?: string;
}
export interface PaymentListParams {
  fee_id?: string;
  student_id?: string;
  status?: PaymentStatus;
  page?: number;
  page_size?: number;
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_students: number;
  active_students: number;
  pending_students: number;
  total_cohorts: number;
  active_cohorts: number;
  total_fees_outstanding: number;
  total_payments_collected: number;
  overdue_fees_count: number;
  orientation_completion_rate: number;
}