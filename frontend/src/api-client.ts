import type { BookRequest, BookResponse, BookListParams, BookListResponse, MemberRequest, MemberResponse, MemberListParams, MemberListResponse, LoanRequest, LoanResponse, LoanListParams, LoanListResponse, FineListParams, FineListResponse, PayFineRequest } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_books(params: BookListParams = {}): Promise<BookListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/books?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_book(data: BookRequest): Promise<BookResponse> {
  const res = await fetch(`${BASE}/api/v1/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_book(id: string): Promise<BookResponse> {
  const res = await fetch(`${BASE}/api/v1/books/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_book(id: string, data: BookRequest): Promise<BookResponse> {
  const res = await fetch(`${BASE}/api/v1/books/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_book(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/books/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_members(params: MemberListParams = {}): Promise<MemberListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_member(data: MemberRequest): Promise<MemberResponse> {
  const res = await fetch(`${BASE}/api/v1/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_member(id: string): Promise<MemberResponse> {
  const res = await fetch(`${BASE}/api/v1/members/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_member(id: string, data: MemberRequest): Promise<MemberResponse> {
  const res = await fetch(`${BASE}/api/v1/members/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_member(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/members/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_loans(params: LoanListParams = {}): Promise<LoanListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/loans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_loan(data: LoanRequest): Promise<LoanResponse> {
  const res = await fetch(`${BASE}/api/v1/loans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function return_loan(id: string): Promise<LoanResponse> {
  const res = await fetch(`${BASE}/api/v1/loans/${id}/return`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_fines(params: FineListParams = {}): Promise<FineListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/fines?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function pay_fine(id: string, data: PayFineRequest): Promise<import('./types').FineResponse> {
  const res = await fetch(`${BASE}/api/v1/fines/${id}/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}