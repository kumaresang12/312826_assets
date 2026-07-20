export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface BookRequest {
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  publication_date: string;
  genre: string;
  description?: string;
  cover_image_url?: string;
  pages?: number;
  language?: string;
}

export interface BookResponse {
  id: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  publication_date: string;
  genre: string;
  description?: string;
  cover_image_url?: string;
  pages?: number;
  language: string;
  available_copies: number;
  total_copies: number;
  created_at: string;
  updated_at: string;
}

export interface MemberRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  date_of_birth?: string;
  emergency_contact?: string;
}

export interface MemberResponse {
  id: string;
  membership_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  date_of_birth?: string;
  emergency_contact?: string;
  status: 'active' | 'suspended' | 'expired';
  join_date: string;
  active_loans: number;
  outstanding_fines: number;
  created_at: string;
  updated_at: string;
}

export interface LoanRequest {
  member_id: string;
  book_id: string;
  notes?: string;
}

export interface LoanResponse {
  id: string;
  member_id: string;
  book_id: string;
  member_name: string;
  book_title: string;
  book_author: string;
  checkout_date: string;
  due_date: string;
  return_date: string | null;
  status: 'active' | 'returned' | 'overdue';
  is_overdue: boolean;
  days_overdue: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface FineResponse {
  id: string;
  member_id: string;
  loan_id: string | null;
  member_name: string;
  book_title: string;
  fine_type: 'overdue' | 'damage' | 'lost' | 'other';
  amount: number;
  status: 'unpaid' | 'paid' | 'waived';
  created_date: string;
  due_date: string;
  paid_date: string | null;
  payment_method: 'cash' | 'card' | 'check' | null;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface BookListParams {
  search?: string;
  genre?: string;
  author?: string;
  availability?: 'available' | 'unavailable' | 'all';
  publication_year?: number;
  sort_by?: 'title' | 'author' | 'publication_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface BookListResponse {
  books: BookResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MemberListParams {
  search?: string;
  status?: 'active' | 'suspended' | 'expired';
  sort_by?: 'name' | 'email' | 'join_date' | 'membership_id';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MemberListResponse {
  members: MemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LoanListParams {
  member_id?: string;
  book_id?: string;
  status?: 'active' | 'returned' | 'overdue';
  overdue?: boolean;
  sort_by?: 'checkout_date' | 'due_date' | 'return_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LoanListResponse {
  loans: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface FineListParams {
  member_id?: string;
  status?: 'unpaid' | 'paid' | 'waived';
  sort_by?: 'amount' | 'created_date' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface FineListResponse {
  fines: FineResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PayFineRequest {
  payment_method: 'cash' | 'card' | 'check';
  amount: number;
  notes?: string;
}

export const AVAILABILITY_OPTIONS = ['all', 'available', 'unavailable'] as const;
export type AvailabilityFilter = typeof AVAILABILITY_OPTIONS[number];

export const SORT_BY_BOOK_OPTIONS = ['title', 'author', 'publication_date', 'created_at'] as const;
export type SortByBook = typeof SORT_BY_BOOK_OPTIONS[number];

export const SORT_BY_MEMBER_OPTIONS = ['name', 'email', 'join_date', 'membership_id'] as const;
export type SortByMember = typeof SORT_BY_MEMBER_OPTIONS[number];

export const SORT_BY_LOAN_OPTIONS = ['checkout_date', 'due_date', 'return_date'] as const;
export type SortByLoan = typeof SORT_BY_LOAN_OPTIONS[number];

export const SORT_BY_FINE_OPTIONS = ['amount', 'created_date', 'due_date'] as const;
export type SortByFine = typeof SORT_BY_FINE_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof ORDER_OPTIONS[number];

export const MEMBER_STATUS_OPTIONS = ['active', 'suspended', 'expired'] as const;
export type MemberStatus = typeof MEMBER_STATUS_OPTIONS[number];

export const LOAN_STATUS_OPTIONS = ['active', 'returned', 'overdue'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const FINE_STATUS_OPTIONS = ['unpaid', 'paid', 'waived'] as const;
export type FineStatus = typeof FINE_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['cash', 'card', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];