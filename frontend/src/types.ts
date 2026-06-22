export const ROUTE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed'] as const;
export type RouteStatus = typeof ROUTE_STATUS_OPTIONS[number];
export const VISIT_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'skipped', 'error'] as const;
export type VisitStatus = typeof VISIT_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['stock', 'rotate', 'face', 'reset', 'audit', 'clean', 'repair', 'other'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export interface RouteResponse {
  id: string;
  name: string;
  scheduled_date: string;
  total_distance_km: number;
  estimated_duration_minutes: number;
  status: RouteStatus;
  stores_count: number;
  completed_visits: number;
  created_at: string;
  updated_at: string;
}
export interface RouteCreate {
  name: string;
  scheduled_date: string;
  total_distance_km?: number;
  estimated_duration_minutes?: number;
  status?: RouteStatus;
}
export interface RouteUpdate {
  name?: string;
  scheduled_date?: string;
  total_distance_km?: number;
  estimated_duration_minutes?: number;
  status?: RouteStatus;
}
export interface RouteListParams {
  status?: RouteStatus;
  date?: string;
  page?: number;
  page_size?: number;
}
export interface RouteListResponse {
  items: RouteResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface StoreResponse {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string;
  priority: Priority;
  contact_name: string;
  created_at: string;
  updated_at: string;
}
export interface StoreCreate {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  phone?: string;
  priority?: Priority;
  contact_name?: string;
}
export interface StoreUpdate {
  name?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  priority?: Priority;
  contact_name?: string;
}
export interface StoreListParams {
  search?: string;
  priority?: Priority;
  page?: number;
  page_size?: number;
}
export interface StoreListResponse {
  items: StoreResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface VisitResponse {
  id: string;
  route_id: string;
  store_id: string;
  store_name: string;
  store_address: string;
  sequence_number: number;
  scheduled_time: string;
  estimated_duration_minutes: number;
  status: VisitStatus;
  check_in_time: string | null;
  check_out_time: string | null;
  check_in_latitude: number | null;
  check_in_longitude: number | null;
  time_on_site_minutes: number | null;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface VisitCreate {
  route_id: string;
  store_id: string;
  sequence_number: number;
  scheduled_time?: string;
  estimated_duration_minutes?: number;
  notes?: string;
}
export interface VisitUpdate {
  sequence_number?: number;
  scheduled_time?: string;
  estimated_duration_minutes?: number;
  status?: VisitStatus;
  notes?: string;
}
export interface VisitListParams {
  route_id?: string;
  store_id?: string;
  status?: VisitStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface VisitListResponse {
  items: VisitResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface CheckInRequest {
  latitude: number;
  longitude: number;
}
export interface CheckOutRequest {
  latitude?: number;
  longitude?: number;
  notes?: string;
}
export interface ActivityResponse {
  id: string;
  visit_id: string;
  activity_type: ActivityType;
  notes: string;
  photo_url: string;
  created_at: string;
  updated_at: string;
}
export interface ActivityCreate {
  visit_id: string;
  activity_type: ActivityType;
  notes?: string;
  photo_url?: string;
}
export interface ActivityUpdate {
  activity_type?: ActivityType;
  notes?: string;
  photo_url?: string;
}
export interface ActivityListParams {
  visit_id?: string;
  activity_type?: ActivityType;
  page?: number;
  page_size?: number;
}
export interface ActivityListResponse {
  items: ActivityResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_routes: number;
  total_visits: number;
  completed_visits: number;
  visit_completion_rate: number;
  total_stores: number;
  average_time_on_site_minutes: number;
  total_activities: number;
}