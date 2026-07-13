export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  Guest, 
  GuestCreateRequest, 
  GuestUpdateRequest,
  GuestListParams, 
  GuestListResponse,
  Reservation,
  ReservationCreateRequest,
  ReservationListParams,
  ReservationListResponse,
  CheckInRequest,
  CheckOutRequest,
  CheckOutResponse,
  BillingAccount,
  BillingAccountListParams,
  BillingAccountListResponse,
  Charge,
  ChargeCreateRequest,
  ChargeListParams,
  ChargeListResponse,
  Invoice,
  InvoiceCreateRequest,
  InvoiceListParams,
  InvoiceListResponse,
  SendInvoiceRequest,
  Payment,
  PaymentCreateRequest,
  PaymentListParams,
  PaymentListResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_guests(params: GuestListParams = {}): Promise<GuestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/guests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_guest(data: GuestCreateRequest): Promise<Guest> {
  const res = await fetch(`${BASE}/api/v1/guests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_guest(guest_id: string): Promise<Guest> {
  const res = await fetch(`${BASE}/api/v1/guests/${guest_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_guest(guest_id: string, data: GuestUpdateRequest): Promise<Guest> {
  const res = await fetch(`${BASE}/api/v1/guests/${guest_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function checkin_guest(guest_id: string, data: CheckInRequest): Promise<Reservation> {
  const res = await fetch(`${BASE}/api/v1/guests/${guest_id}/checkin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function checkout_guest(guest_id: string, data: CheckOutRequest): Promise<CheckOutResponse> {
  const res = await fetch(`${BASE}/api/v1/guests/${guest_id}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_reservations(params: ReservationListParams = {}): Promise<ReservationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reservations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_reservation(data: ReservationCreateRequest): Promise<Reservation> {
  const res = await fetch(`${BASE}/api/v1/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_reservation(reservation_id: string): Promise<Reservation> {
  const res = await fetch(`${BASE}/api/v1/reservations/${reservation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_billing_accounts(params: BillingAccountListParams = {}): Promise<BillingAccountListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/billing-accounts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_billing_account(account_id: string): Promise<BillingAccount> {
  const res = await fetch(`${BASE}/api/v1/billing-accounts/${account_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_charges(account_id: string, params: ChargeListParams = {}): Promise<ChargeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/billing-accounts/${account_id}/charges?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_charge(account_id: string, data: ChargeCreateRequest): Promise<Charge> {
  const res = await fetch(`${BASE}/api/v1/billing-accounts/${account_id}/charges`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_invoices(params: InvoiceListParams = {}): Promise<InvoiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/invoices?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_invoice(data: InvoiceCreateRequest): Promise<Invoice> {
  const res = await fetch(`${BASE}/api/v1/invoices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_invoice(invoice_id: string): Promise<Invoice> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_invoice(invoice_id: string, data: SendInvoiceRequest): Promise<{ success: boolean; delivery_method: string; sent_at: string }> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_payment(data: PaymentCreateRequest): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payment(payment_id: string): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}