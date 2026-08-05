/**
 * TypeScript types for Library Management System
 */

// === Enums ===

export type UserRole = 'ADMIN' | 'LIBRARIAN' | 'MEMBER' | 'GUEST';

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED';

export type BookStatus = 'ACTIVE' | 'REMOVED';

export type MemberStatus = 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';

export type LendingStatus = 'ISSUED' | 'RETURNED' | 'OVERDUE' | 'LOST';

// === User Types ===

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  status: UserStatus;
  employee_id: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  password: string;
  employee_id?: string;
  phone?: string;
}

export interface UserUpdate {
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  employee_id?: string;
  status?: UserStatus;
}

export interface UserRoleUpdate {
  role: UserRole;
}

// === Book Types ===

export interface Book {
  id: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string | null;
  publication_year: number | null;
  category: string | null;
  description: string | null;
  total_copies: number;
  available_copies: number;
  shelf_location: string | null;
  cover_image_url: string | null;
  status: BookStatus;
  created_at: string;
  updated_at: string;
}

export interface BookCreate {
  isbn: string;
  title: string;
  author: string;
  publisher?: string;
  publication_year?: number;
  category?: string;
  description?: string;
  total_copies?: number;
  shelf_location?: string;
  cover_image_url?: string;
}

export interface BookUpdate {
  title?: string;
  author?: string;
  publisher?: string;
  publication_year?: number;
  category?: string;
  description?: string;
  total_copies?: number;
  shelf_location?: string;
  cover_image_url?: string;
  status?: BookStatus;
}

// === Member Types ===

export interface Member {
  id: string;
  user_id: string;
  member_code: string;
  phone: string;
  address: string;
  id_proof_type: string;
  id_proof_number: string;
  borrowing_limit: number;
  outstanding_fines: number;
  status: MemberStatus;
  membership_expiry: string | null;
  created_at: string;
  updated_at: string;
  user: User | null;
}

export interface MemberCreate {
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  phone: string;
  address: string;
  id_proof_type: string;
  id_proof_number: string;
}

export interface MemberUpdate {
  phone?: string;
  address?: string;
  borrowing_limit?: number;
  status?: MemberStatus;
}

// === Lending Types ===

export interface LendingTransaction {
  id: string;
  book_id: string;
  member_id: string;
  issued_by: string;
  returned_to: string | null;
  issue_date: string;
  due_date: string;
  return_date: string | null;
  renewal_count: number;
  status: LendingStatus;
  fine_amount: number;
  fine_paid: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  book_title: string | null;
  book_isbn: string | null;
  member_name: string | null;
  member_code: string | null;
  issued_by_name: string | null;
  returned_to_name: string | null;
}

export interface LendingIssue {
  member_id: string;
  book_id: string;
  due_days?: number;
  notes?: string;
}

export interface LendingReturn {
  transaction_id: string;
  notes?: string;
}

export interface LendingRenew {
  transaction_id: string;
  additional_days?: number;
}

// === Authentication Types ===

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

// === Dashboard Types ===

export interface StaffMetricsSummary {
  total_issued_today: number;
  total_returned_today: number;
  total_issued_week: number;
  total_returned_week: number;
  total_issued_month: number;
  total_returned_month: number;
  issued_trend_percent: number;
  returned_trend_percent: number;
}

export interface LibrarianMetrics {
  user_id: string;
  user_name: string;
  books_issued: number;
  books_returned: number;
  total_transactions: number;
}

export interface ActivityTimeSlot {
  hour: number;
  count: number;
}

export interface OperationalMetrics {
  total_active_members: number;
  total_books: number;
  books_on_loan: number;
  books_on_loan_percent: number;
  overdue_books: number;
  average_loan_duration_days: number;
}

// === Report Types ===

export interface ReportConfig {
  start_date: string;
  end_date: string;
  librarian_id?: string | null;
  metric_type: 'issues' | 'returns' | 'both';
  grouping: 'daily' | 'weekly' | 'monthly';
}

export interface ReportRow {
  date: string;
  librarian_name: string | null;
  books_issued: number;
  books_returned: number;
  total: number;
}

export interface ReportSummary {
  total_issued: number;
  total_returned: number;
  total_transactions: number;
  avg_daily_issued: number;
  avg_daily_returned: number;
  period_days: number;
}

export interface ReportResponse {
  config: ReportConfig;
  summary: ReportSummary;
  rows: ReportRow[];
  generated_at: string;
}

// === Audit Log Types ===

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

// === Auth Context Types ===

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}
