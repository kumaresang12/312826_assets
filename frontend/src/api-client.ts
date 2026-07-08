import type { 
  RestaurantRequest, 
  RestaurantResponse, 
  RestaurantListParams, 
  RestaurantListResponse,
  OfferRequest,
  OfferResponse,
  OfferListParams,
  OfferListResponse,
  OrderRequest,
  OrderResponse,
  OrderUpdateRequest,
  OrderListParams,
  OrderListResponse,
  LoyaltyPointsResponse,
  LoyaltyPointsParams,
  LoyaltyTransactionResponse,
  RedeemRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_restaurants(params: RestaurantListParams = {}): Promise<RestaurantListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/restaurants?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_restaurant(data: RestaurantRequest): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_restaurant(id: string): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_restaurant(id: string, data: RestaurantRequest): Promise<RestaurantResponse> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_restaurant(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/restaurants/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_offers(params: OfferListParams = {}): Promise<OfferListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/offers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_offer(data: OfferRequest): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_offer(id: string): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_offer(id: string, data: OfferRequest): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_offer(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/offers/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_order(data: OrderRequest): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_order(id: string): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_order(id: string, data: OrderUpdateRequest): Promise<OrderResponse> {
  const res = await fetch(`${BASE}/api/v1/orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loyalty_points(params: LoyaltyPointsParams = {}): Promise<LoyaltyPointsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/loyalty/points?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function redeem_loyalty_points(data: RedeemRequest): Promise<LoyaltyTransactionResponse> {
  const res = await fetch(`${BASE}/api/v1/loyalty/redeem`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}