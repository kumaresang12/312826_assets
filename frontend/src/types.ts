export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface AccountResponse {
  id: string;
  account_number: string;
  account_type: 'SAVINGS' | 'CHECKING' | 'CREDIT';
  balance: number;
  currency: string;
  status: 'ACTIVE' | 'INACTIVE' | 'FROZEN';
  nickname: string | null;
  created_at: string;
  updated_at: string;
}

export interface AccountUpdateRequest {
  nickname?: string | null;
  status?: 'ACTIVE' | 'INACTIVE' | 'FROZEN';
}

export interface TransactionResponse {
  id: string;
  account_id: string;
  amount: number;
  transaction_type: 'DEBIT' | 'CREDIT';
  category: 'TRANSFER' | 'PAYMENT' | 'DEPOSIT' | 'WITHDRAWAL' | 'FEE';
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  description: string;
  reference_number: string | null;
  balance_after: number | null;
  created_at: string;
}

export interface TransferResponse {
  id: string;
  transfer_number: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  description: string | null;
  fee_amount: number | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TransferCreateRequest {
  from_account_id: string;
  to_account_id: string;
  amount: number;
  currency: string;
  description?: string;
}

export interface TransferUpdateRequest {
  status?: 'CANCELLED';
  description?: string;
}

export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface AccountListParams {
  account_type?: 'SAVINGS' | 'CHECKING' | 'CREDIT';
  status?: 'ACTIVE' | 'INACTIVE' | 'FROZEN';
  page?: number;
  page_size?: number;
}

export interface AccountListResponse {
  accounts: AccountResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TransactionListParams {
  account_id?: string;
  transaction_type?: 'DEBIT' | 'CREDIT';
  category?: string[];
  status?: 'PENDING' | 'COMPLETED' | 'FAILED';
  date_from?: string;
  date_to?: string;
  amount_min?: number;
  amount_max?: number;
  page?: number;
  page_size?: number;
}

export interface TransactionListResponse {
  transactions: TransactionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TransferListParams {
  from_account_id?: string;
  to_account_id?: string;
  status?: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  page?: number;
  page_size?: number;
}

export interface TransferListResponse {
  transfers: TransferResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface NotificationListParams {
  is_read?: boolean;
  priority?: string[];
  page?: number;
  page_size?: number;
}

export interface NotificationListResponse {
  notifications: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const ACCOUNT_TYPE_OPTIONS = ['SAVINGS', 'CHECKING', 'CREDIT'] as const;
export type AccountType = typeof ACCOUNT_TYPE_OPTIONS[number];

export const ACCOUNT_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'FROZEN'] as const;
export type AccountStatus = typeof ACCOUNT_STATUS_OPTIONS[number];

export const TRANSACTION_TYPE_OPTIONS = ['DEBIT', 'CREDIT'] as const;
export type TransactionType = typeof TRANSACTION_TYPE_OPTIONS[number];

export const TRANSACTION_CATEGORY_OPTIONS = ['TRANSFER', 'PAYMENT', 'DEPOSIT', 'WITHDRAWAL', 'FEE'] as const;
export type TransactionCategory = typeof TRANSACTION_CATEGORY_OPTIONS[number];

export const TRANSACTION_STATUS_OPTIONS = ['PENDING', 'COMPLETED', 'FAILED'] as const;
export type TransactionStatus = typeof TRANSACTION_STATUS_OPTIONS[number];

export const TRANSFER_STATUS_OPTIONS = ['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'] as const;
export type TransferStatus = typeof TRANSFER_STATUS_OPTIONS[number];

export const NOTIFICATION_PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type NotificationPriority = typeof NOTIFICATION_PRIORITY_OPTIONS[number];