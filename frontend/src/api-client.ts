import type {
  TimeSlotResponse,
  RestaurantCreate,
  RestaurantUpdate,
  RestaurantResponse,
  MenuItemCreate,
  MenuItemUpdate,
  MenuItemResponse,
  OrderCreate,
  OrderUpdate,
  OrderResponse,
  SubscriptionCreate,
  SubscriptionUpdate,
  SubscriptionResponse,
  OfficeClusterCreate,
  OfficeClusterUpdate,
  OfficeClusterResponse,
  DashboardStatsResponse,
  TimeSlotsListParams,
  RestaurantsListParams,
  MenuItemsListParams,
  OrdersListParams,
  SubscriptionsListParams,
  ClustersListParams,
  DashboardStatsParams,
  ListResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, options);
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
function buildParams(params: TimeSlotsListParams | RestaurantsListParams | MenuItemsListParams | OrdersListParams | SubscriptionsListParams | ClustersListParams | DashboardStatsParams): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q.toString();
}
export async function get_health(): Promise<{ status: string }> {
  return request('/api/v1/health');
}
export async function list_time_slots(params: TimeSlotsListParams): Promise<ListResponse<TimeSlotResponse>> {
  const q = buildParams(params);
  return request(`/api/v1/time-slots?${q}`);
}
export async function get_time_slot(id: string): Promise<TimeSlotResponse> {
  return request(`/api/v1/time-slots/${id}`);
}
export async function list_restaurants(params: RestaurantsListParams = {}): Promise<ListResponse<RestaurantResponse>> {
  const q = buildParams(params);
  return request(`/api/v1/restaurants?${q}`);
}
export async function create_restaurant(data: RestaurantCreate): Promise<RestaurantResponse> {
  return request('/api/v1/restaurants', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function get_restaurant(id: string): Promise<RestaurantResponse> {
  return request(`/api/v1/restaurants/${id}`);
}
export async function update_restaurant(id: string, data: RestaurantUpdate): Promise<RestaurantResponse> {
  return request(`/api/v1/restaurants/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_restaurant(id: string): Promise<void> {
  return request(`/api/v1/restaurants/${id}`, { method: 'DELETE' });
}
export async function list_menu_items(params: MenuItemsListParams = {}): Promise<ListResponse<MenuItemResponse>> {
  const q = buildParams(params);
  return request(`/api/v1/menu-items?${q}`);
}
export async function create_menu_item(data: MenuItemCreate): Promise<MenuItemResponse> {
  return request('/api/v1/menu-items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function get_menu_item(id: string): Promise<MenuItemResponse> {
  return request(`/api/v1/menu-items/${id}`);
}
export async function update_menu_item(id: string, data: MenuItemUpdate): Promise<MenuItemResponse> {
  return request(`/api/v1/menu-items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_menu_item(id: string): Promise<void> {
  return request(`/api/v1/menu-items/${id}`, { method: 'DELETE' });
}
export async function list_orders(params: OrdersListParams = {}): Promise<ListResponse<OrderResponse>> {
  const q = buildParams(params);
  return request(`/api/v1/orders?${q}`);
}
export async function create_order(data: OrderCreate): Promise<OrderResponse> {
  return request('/api/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function get_order(id: string): Promise<OrderResponse> {
  return request(`/api/v1/orders/${id}`);
}
export async function update_order(id: string, data: OrderUpdate): Promise<OrderResponse> {
  return request(`/api/v1/orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_order(id: string): Promise<void> {
  return request(`/api/v1/orders/${id}`, { method: 'DELETE' });
}
export async function list_subscriptions(params: SubscriptionsListParams = {}): Promise<ListResponse<SubscriptionResponse>> {
  const q = buildParams(params);
  return request(`/api/v1/subscriptions?${q}`);
}
export async function create_subscription(data: SubscriptionCreate): Promise<SubscriptionResponse> {
  return request('/api/v1/subscriptions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function get_subscription(id: string): Promise<SubscriptionResponse> {
  return request(`/api/v1/subscriptions/${id}`);
}
export async function update_subscription(id: string, data: SubscriptionUpdate): Promise<SubscriptionResponse> {
  return request(`/api/v1/subscriptions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_subscription(id: string): Promise<void> {
  return request(`/api/v1/subscriptions/${id}`, { method: 'DELETE' });
}
export async function list_office_clusters(params: ClustersListParams = {}): Promise<ListResponse<OfficeClusterResponse>> {
  const q = buildParams(params);
  return request(`/api/v1/office-clusters?${q}`);
}
export async function create_office_cluster(data: OfficeClusterCreate): Promise<OfficeClusterResponse> {
  return request('/api/v1/office-clusters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function get_office_cluster(id: string): Promise<OfficeClusterResponse> {
  return request(`/api/v1/office-clusters/${id}`);
}
export async function update_office_cluster(id: string, data: OfficeClusterUpdate): Promise<OfficeClusterResponse> {
  return request(`/api/v1/office-clusters/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function delete_office_cluster(id: string): Promise<void> {
  return request(`/api/v1/office-clusters/${id}`, { method: 'DELETE' });
}
export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStatsResponse> {
  const q = buildParams(params);
  return request(`/api/v1/dashboard/stats?${q}`);
}