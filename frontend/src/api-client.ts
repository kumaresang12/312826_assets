import type {
  AccountResponse,
  AccountUpdateRequest,
  AccountListParams,
  AccountListResponse,
  TransactionResponse,
  TransactionListParams,
  TransactionListResponse,
  TransferResponse,
  TransferCreateRequest,
  TransferUpdateRequest,
  TransferListParams,
  TransferListResponse,
  NotificationResponse,
  NotificationListParams,
  NotificationListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_accounts(params: AccountListParams = {}): Promise<AccountListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/accounts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_account(account_id: string): Promise<AccountResponse> {
  const res = await fetch(`${BASE}/api/v1/accounts/${account_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_account(account_id: string, data: AccountUpdateRequest): Promise<AccountResponse> {
  const res = await fetch(`${BASE}/api/v1/accounts/${account_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_transactions(params: TransactionListParams = {}): Promise<TransactionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/transactions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_transaction(transaction_id: string): Promise<TransactionResponse> {
  const res = await fetch(`${BASE}/api/v1/transactions/${transaction_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_transfers(params: TransferListParams = {}): Promise<TransferListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/transfers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_transfer(data: TransferCreateRequest): Promise<TransferResponse> {
  const res = await fetch(`${BASE}/api/v1/transfers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_transfer(transfer_id: string): Promise<TransferResponse> {
  const res = await fetch(`${BASE}/api/v1/transfers/${transfer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_transfer(transfer_id: string, data: TransferUpdateRequest): Promise<TransferResponse> {
  const res = await fetch(`${BASE}/api/v1/transfers/${transfer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}/read`, {
    method: 'PUT',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}