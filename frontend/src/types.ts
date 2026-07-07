export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Account {
  id: string;
  account_number: string;
  account_type: 'savings' | 'checking' | 'credit' | 'loan';
  balance: number;
  available_balance?: number;
  currency?: string;
  status: 'active' | 'inactive' | 'closed';
  nickname: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAccountRequest {
  account_type: 'savings' | 'checking' | 'credit' | 'loan';
  nickname?: string;
}

export interface UpdateAccountRequest {
  nickname?: string;
  status?: 'active' | 'inactive' | 'closed';
}

export interface Transaction {
  id: string;
  account_id: string;
  transaction_type: 'debit' | 'credit' | 'transfer';
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  description: string;
  reference_number: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  from_account_id: string;
  to_account: string;
  amount: number;
  currency?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'failed' | 'cancelled';
  description: string | null;
  reference_number: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentRequest {
  from_account_id: string;
  to_account: string;
  amount: number;
  description?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  address: string | null;
  date_of_birth: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateProfileRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  address?: string;
  date_of_birth?: string;
}

export interface AdminUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'customer' | 'admin' | 'manager';
  status: 'active' | 'inactive' | 'locked';
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateAdminUserRequest {
  role?: 'customer' | 'admin' | 'manager';
  status?: 'active' | 'inactive' | 'locked';
}

export interface DashboardSummary {
  total_accounts: number;
  total_balance: number;
  recent_transactions_count: number;
  pending_payments_count: number;
  recent_transactions?: Transaction[];
}

export interface AccountListResponse {
  accounts: Account[];
  total: number;
  page: number;
  page_size: number;
}

export interface TransactionListResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminUserListResponse {
  users: AdminUser[];
  total: number;
  page: number;
  page_size: number;
}

export interface AccountListParams {
  account_type?: 'savings' | 'checking' | 'credit' | 'loan';
  status?: 'active' | 'inactive' | 'closed';
  page?: number;
  page_size?: number;
}

export interface TransactionListParams {
  account_id?: string;
  transaction_type?: 'debit' | 'credit' | 'transfer';
  status?: 'pending' | 'completed' | 'failed' | 'cancelled';
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface AdminUserListParams {
  status?: 'active' | 'inactive' | 'locked';
  role?: 'customer' | 'admin' | 'manager';
  search?: string;
  page?: number;
  page_size?: number;
}

export const ACCOUNT_TYPE_OPTIONS = ['savings', 'checking', 'credit', 'loan'] as const;
export type AccountType = typeof ACCOUNT_TYPE_OPTIONS[number];

export const ACCOUNT_STATUS_OPTIONS = ['active', 'inactive', 'closed'] as const;
export type AccountStatus = typeof ACCOUNT_STATUS_OPTIONS[number];

export const TRANSACTION_TYPE_OPTIONS = ['debit', 'credit', 'transfer'] as const;
export type TransactionType = typeof TRANSACTION_TYPE_OPTIONS[number];

export const TRANSACTION_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'cancelled'] as const;
export type TransactionStatus = typeof TRANSACTION_STATUS_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'confirmed', 'completed', 'failed', 'cancelled'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['customer', 'admin', 'manager'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive', 'locked'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];