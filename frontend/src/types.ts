export const ACCOUNT_STATUS_OPTIONS = ['active', 'pending', 'suspended', 'closed'] as const;
export type AccountStatus = typeof ACCOUNT_STATUS_OPTIONS[number];
export const ACCOUNT_TYPE_OPTIONS = ['checking', 'savings', 'investment', 'credit'] as const;
export type AccountType = typeof ACCOUNT_TYPE_OPTIONS[number];
export const BENEFICIARY_STATUS_OPTIONS = ['active', 'pending', 'inactive'] as const;
export type BeneficiaryStatus = typeof BENEFICIARY_STATUS_OPTIONS[number];
export const TRANSFER_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed', 'cancelled'] as const;
export type TransferStatus = typeof TRANSFER_STATUS_OPTIONS[number];
export const TRANSACTION_TYPE_OPTIONS = ['credit', 'debit'] as const;
export type TransactionType = typeof TRANSACTION_TYPE_OPTIONS[number];

export interface Account {
  id: string;
  account_number: string;
  account_name: string;
  account_type: AccountType;
  status: AccountStatus;
  balance: number;
  currency: string;
  owner_name: string;
  owner_email: string;
  created_at: string;
  updated_at: string;
}
export interface AccountCreate {
  account_name: string;
  account_type: AccountType;
  currency: string;
  owner_name: string;
  owner_email: string;
}
export interface AccountUpdate {
  account_name?: string;
  status?: AccountStatus;
  owner_name?: string;
  owner_email?: string;
}
export interface AccountListParams {
  search?: string;
  status?: AccountStatus;
  account_type?: AccountType;
  sort_by?: 'account_name' | 'created_at' | 'balance';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AccountListResponse {
  items: Account[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Transaction {
  id: string;
  account_id: string;
  transaction_type: TransactionType;
  amount: number;
  currency: string;
  description: string;
  reference_number: string;
  balance_after: number;
  created_at: string;
}
export interface TransactionListParams {
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface TransactionListResponse {
  items: Transaction[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Beneficiary {
  id: string;
  beneficiary_name: string;
  bank_name: string;
  account_number: string;
  routing_number: string;
  status: BeneficiaryStatus;
  nickname: string | null;
  created_at: string;
  updated_at: string;
}
export interface BeneficiaryCreate {
  beneficiary_name: string;
  bank_name: string;
  account_number: string;
  routing_number: string;
  nickname?: string;
}
export interface BeneficiaryUpdate {
  beneficiary_name?: string;
  bank_name?: string;
  status?: BeneficiaryStatus;
  nickname?: string;
}
export interface BeneficiaryListParams {
  search?: string;
  status?: BeneficiaryStatus;
  page?: number;
  page_size?: number;
}
export interface BeneficiaryListResponse {
  items: Beneficiary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Transfer {
  id: string;
  transfer_number: string;
  source_account_id: string;
  beneficiary_id: string;
  amount: number;
  currency: string;
  status: TransferStatus;
  scheduled_date: string | null;
  memo: string | null;
  idempotency_key: string;
  created_at: string;
  updated_at: string;
}
export interface TransferCreate {
  source_account_id: string;
  beneficiary_id: string;
  amount: number;
  currency?: string;
  scheduled_date?: string;
  memo?: string;
  idempotency_key: string;
}
export interface TransferListParams {
  source_account_id?: string;
  status?: TransferStatus;
  start_date?: string;
  end_date?: string;
  sort_by?: 'created_at' | 'amount' | 'scheduled_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TransferListResponse {
  items: Transfer[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AccountByType {
  account_type: string;
  count: number;
  total_balance: number;
}
export interface PortfolioSummary {
  total_balance: number;
  total_accounts: number;
  accounts_by_type: AccountByType[];
  recent_transfers: Transfer[];
  pending_transfers_count: number;
  pending_transfers_amount: number;
}