import type { Account, AccountCreate, AccountUpdate, AccountListParams, AccountListResponse, TransactionListParams, TransactionListResponse, Beneficiary, BeneficiaryCreate, BeneficiaryUpdate, BeneficiaryListParams, BeneficiaryListResponse, Transfer, TransferCreate, TransferListParams, TransferListResponse, PortfolioSummary } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_accounts(params: AccountListParams = {}): Promise<AccountListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/accounts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_account(data: AccountCreate): Promise<Account> {
  const res = await fetch(`${BASE}/api/v1/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_account(account_id: string): Promise<Account> {
  const res = await fetch(`${BASE}/api/v1/accounts/${account_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_account(account_id: string, data: AccountUpdate): Promise<Account> {
  const res = await fetch(`${BASE}/api/v1/accounts/${account_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_account(account_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/accounts/${account_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_account_transactions(account_id: string, params: TransactionListParams = {}): Promise<TransactionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/accounts/${account_id}/transactions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_beneficiaries(params: BeneficiaryListParams = {}): Promise<BeneficiaryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/beneficiaries?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_beneficiary(data: BeneficiaryCreate): Promise<Beneficiary> {
  const res = await fetch(`${BASE}/api/v1/beneficiaries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_beneficiary(beneficiary_id: string): Promise<Beneficiary> {
  const res = await fetch(`${BASE}/api/v1/beneficiaries/${beneficiary_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_beneficiary(beneficiary_id: string, data: BeneficiaryUpdate): Promise<Beneficiary> {
  const res = await fetch(`${BASE}/api/v1/beneficiaries/${beneficiary_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_beneficiary(beneficiary_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/beneficiaries/${beneficiary_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_transfers(params: TransferListParams = {}): Promise<TransferListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/transfers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_transfer(data: TransferCreate): Promise<Transfer> {
  const res = await fetch(`${BASE}/api/v1/transfers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_transfer(transfer_id: string): Promise<Transfer> {
  const res = await fetch(`${BASE}/api/v1/transfers/${transfer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_transfer(transfer_id: string): Promise<Transfer> {
  const res = await fetch(`${BASE}/api/v1/transfers/${transfer_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_portfolio_summary(): Promise<PortfolioSummary> {
  const res = await fetch(`${BASE}/api/v1/portfolio/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}