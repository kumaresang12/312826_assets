import type { 
  BookingResponse, CreateBookingRequest, UpdateBookingRequest, BookingListParams, BookingListResponse,
  CustomerResponse, CreateCustomerRequest, UpdateCustomerRequest, CustomerListParams, CustomerListResponse,
  PricingRuleResponse, CreatePricingRuleRequest, UpdatePricingRuleRequest, PricingRuleListParams, PricingRuleListResponse,
  PricingEstimateRequest, PricingEstimateResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_bookings(params: BookingListParams = {}): Promise<BookingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/bookings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_booking(data: CreateBookingRequest): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_booking(id: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_booking(id: string, data: UpdateBookingRequest): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_booking(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_booking_status(id: string, status: string, notes?: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, notes })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function calculate_pricing_estimate(data: PricingEstimateRequest): Promise<PricingEstimateResponse> {
  const res = await fetch(`${BASE}/api/v1/pricing/estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_customer(data: CreateCustomerRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customer(id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer(id: string, data: UpdateCustomerRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_pricing_rules(params: PricingRuleListParams = {}): Promise<PricingRuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/pricing-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_pricing_rule(data: CreatePricingRuleRequest): Promise<PricingRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/pricing-rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_pricing_rule(id: string): Promise<PricingRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/pricing-rules/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_pricing_rule(id: string, data: UpdatePricingRuleRequest): Promise<PricingRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/pricing-rules/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_pricing_rule(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/pricing-rules/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}