export const ROLE_OPTIONS = ['admin', 'manager', 'user'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const ACCOUNT_TYPE_OPTIONS = ['savings', 'current', 'fixed_deposit'] as const;
export type AccountType = typeof ACCOUNT_TYPE_OPTIONS[number];
export const ACCOUNT_STATUS_OPTIONS = ['active', 'dormant', 'closed'] as const;
export type AccountStatus = typeof ACCOUNT_STATUS_OPTIONS[number];
export const TRANSACTION_TYPE_OPTIONS = ['credit', 'debit', 'transfer'] as const;
export type TransactionType = typeof TRANSACTION_TYPE_OPTIONS[number];
export const TRANSACTION_STATUS_OPTIONS = ['pending', 'completed', 'failed'] as const;
export type TransactionStatus = typeof TRANSACTION_STATUS_OPTIONS[number];
export const THEME_OPTIONS = ['light', 'dark', 'system'] as const;
export type Theme = typeof THEME_OPTIONS[number];
export const LANGUAGE_OPTIONS = ['en', 'hi', 'mr'] as const;
export type Language = typeof LANGUAGE_OPTIONS[number];
export const DATE_FORMAT_OPTIONS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as const;
export type DateFormat = typeof DATE_FORMAT_OPTIONS[number];
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: UserStatus;
  department: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserCreateRequest {
  name: string;
  email: string;
  phone?: string;
  role: Role;
  department?: string;
}
export interface UserUpdateRequest {
  name?: string;
  phone?: string;
  role?: Role;
  status?: UserStatus;
  department?: string;
}
export interface UserListParams {
  search?: string;
  role?: Role;
  status?: UserStatus;
  sort_by?: 'name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AccountResponse {
  id: string;
  account_number: string;
  account_type: AccountType;
  balance: number;
  currency: string;
  status: AccountStatus;
  user_id: string;
  created_at: string;
  updated_at: string;
}
export interface AccountListResponse {
  items: AccountResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AccountListParams {
  user_id?: string;
  account_type?: AccountType;
  status?: AccountStatus;
  page?: number;
  page_size?: number;
}
export interface TransactionResponse {
  id: string;
  reference_number: string;
  account_id: string;
  transaction_type: TransactionType;
  amount: number;
  currency: string;
  description: string;
  status: TransactionStatus;
  transaction_date: string;
  counterparty_name: string | null;
  counterparty_account: string | null;
  created_at: string;
}
export interface TransactionListResponse {
  items: TransactionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TransactionListParams {
  account_id?: string;
  transaction_type?: TransactionType;
  status?: TransactionStatus;
  date_from?: string;
  date_to?: string;
  min_amount?: number;
  max_amount?: number;
  sort_by?: 'transaction_date' | 'amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardSummaryResponse {
  total_users: number;
  active_users: number;
  total_accounts: number;
  total_balance: number;
  recent_transactions_count: number;
  pending_transactions_count: number;
}
export interface PreferencesResponse {
  id: string;
  theme: Theme;
  language: Language;
  notification_email: boolean;
  notification_sms: boolean;
  default_currency: string;
  date_format: DateFormat;
  updated_at: string;
}
export interface PreferencesUpdateRequest {
  theme?: Theme;
  language?: Language;
  notification_email?: boolean;
  notification_sms?: boolean;
  default_currency?: string;
  date_format?: DateFormat;
}