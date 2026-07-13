import type { Currency, ExchangeRate, ExchangeRateParams, ConversionRequest, ConversionResponse, Trip, TripCreateRequest, TripUpdateRequest, TripListParams, TripListResponse, Expense, ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseListParams, ExpenseListResponse, Budget, BudgetCreateRequest, BudgetUpdateRequest } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_currencies(): Promise<Currency[]> {
  const res = await fetch(`${BASE}/api/v1/currencies`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_exchange_rates(params: ExchangeRateParams = {}): Promise<ExchangeRate> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/exchange-rates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function convert_currency(data: ConversionRequest): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/convert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_trips(params: TripListParams = {}): Promise<TripListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/trips?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_trip(data: TripCreateRequest): Promise<Trip> {
  const res = await fetch(`${BASE}/api/v1/trips`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_trip(id: string): Promise<Trip> {
  const res = await fetch(`${BASE}/api/v1/trips/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_trip(id: string, data: TripUpdateRequest): Promise<Trip> {
  const res = await fetch(`${BASE}/api/v1/trips/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_trip(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/trips/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_expenses(params: ExpenseListParams = {}): Promise<ExpenseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/expenses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_expense(data: ExpenseCreateRequest): Promise<Expense> {
  const res = await fetch(`${BASE}/api/v1/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_expense(id: string): Promise<Expense> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_expense(id: string, data: ExpenseUpdateRequest): Promise<Expense> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_expense(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_budgets(params: { trip_id?: string } = {}): Promise<Budget[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/budgets?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_budget(data: BudgetCreateRequest): Promise<Budget> {
  const res = await fetch(`${BASE}/api/v1/budgets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_budget(id: string, data: BudgetUpdateRequest): Promise<Budget> {
  const res = await fetch(`${BASE}/api/v1/budgets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_budget(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/budgets/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}