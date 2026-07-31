export const VEHICLE_STATUS_OPTIONS = ['available', 'in_transit', 'maintenance', 'offline'] as const;
export type VehicleStatus = typeof VEHICLE_STATUS_OPTIONS[number];
export const SHIPMENT_STATUS_OPTIONS = ['pending', 'assigned', 'in_transit', 'delivered', 'cancelled'] as const;
export type ShipmentStatus = typeof SHIPMENT_STATUS_OPTIONS[number];
export const SHIPMENT_PRIORITY_OPTIONS = ['low', 'normal', 'high', 'urgent'] as const;
export type ShipmentPriority = typeof SHIPMENT_PRIORITY_OPTIONS[number];
export const ROUTE_STATUS_OPTIONS = ['draft', 'optimized', 'approved', 'in_progress', 'completed'] as const;
export type RouteStatus = typeof ROUTE_STATUS_OPTIONS[number];
export const WAYPOINT_TYPE_OPTIONS = ['pickup', 'delivery', 'depot'] as const;
export type WaypointType = typeof WAYPOINT_TYPE_OPTIONS[number];
export const OPTIMIZATION_JOB_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed'] as const;
export type OptimizationJobStatus = typeof OPTIMIZATION_JOB_STATUS_OPTIONS[number];
export interface VehicleResponse {
  id: string;
  name: string;
  license_plate: string;
  capacity_weight: number;
  capacity_volume: number;
  depot_id: string;
  depot_name: string;
  status: VehicleStatus;
  created_at: string;
  updated_at: string;
}
export interface VehicleCreate {
  name: string;
  license_plate: string;
  capacity_weight: number;
  capacity_volume: number;
  depot_id: string;
  status?: VehicleStatus;
}
export interface VehicleUpdate {
  name?: string;
  license_plate?: string;
  capacity_weight?: number;
  capacity_volume?: number;
  depot_id?: string;
  status?: VehicleStatus;
}
export interface VehicleListParams {
  search?: string;
  depot_id?: string;
  status?: VehicleStatus;
  sort_by?: 'name' | 'capacity_weight' | 'capacity_volume' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface VehicleListResponse {
  items: VehicleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DepotResponse {
  id: string;
  name: string;
  code: string;
  address: string;
  latitude: number;
  longitude: number;
  operating_hours_start: string;
  operating_hours_end: string;
  is_active: boolean;
  vehicle_count: number;
  created_at: string;
  updated_at: string;
}
export interface DepotCreate {
  name: string;
  code: string;
  address: string;
  latitude: number;
  longitude: number;
  operating_hours_start?: string;
  operating_hours_end?: string;
  is_active?: boolean;
}
export interface DepotUpdate {
  name?: string;
  code?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  operating_hours_start?: string;
  operating_hours_end?: string;
  is_active?: boolean;
}
export interface DepotListParams {
  search?: string;
  is_active?: boolean;
  sort_by?: 'name' | 'code' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DepotListResponse {
  items: DepotResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ShipmentResponse {
  id: string;
  reference: string;
  customer_name: string;
  weight: number;
  volume: number;
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  delivery_address: string;
  delivery_latitude: number;
  delivery_longitude: number;
  delivery_deadline: string;
  priority: ShipmentPriority;
  status: ShipmentStatus;
  depot_id: string | null;
  depot_name: string | null;
  route_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ShipmentCreate {
  customer_name: string;
  weight: number;
  volume: number;
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  delivery_address: string;
  delivery_latitude: number;
  delivery_longitude: number;
  delivery_deadline?: string;
  priority?: ShipmentPriority;
  depot_id?: string;
  notes?: string;
}
export interface ShipmentUpdate {
  customer_name?: string;
  weight?: number;
  volume?: number;
  pickup_address?: string;
  pickup_latitude?: number;
  pickup_longitude?: number;
  delivery_address?: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  delivery_deadline?: string;
  priority?: ShipmentPriority;
  depot_id?: string;
  status?: ShipmentStatus;
  notes?: string;
}
export interface ShipmentListParams {
  search?: string;
  status?: ShipmentStatus;
  priority?: ShipmentPriority;
  depot_id?: string;
  sort_by?: 'reference' | 'priority' | 'delivery_deadline' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ShipmentListResponse {
  items: ShipmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Waypoint {
  sequence: number;
  shipment_id: string;
  shipment_reference: string;
  type: WaypointType;
  address: string;
  latitude: number;
  longitude: number;
  estimated_arrival: string | null;
}
export interface RouteResponse {
  id: string;
  vehicle_id: string;
  vehicle_name: string;
  vehicle_license_plate: string;
  depot_id: string;
  depot_name: string;
  scheduled_date: string;
  status: RouteStatus;
  total_distance: number | null;
  total_duration: number | null;
  total_weight: number;
  total_volume: number;
  stop_count: number;
  waypoints: Waypoint[];
  created_at: string;
  updated_at: string;
}
export interface RouteCreate {
  vehicle_id: string;
  scheduled_date: string;
  shipment_ids?: string[];
}
export interface RouteUpdate {
  vehicle_id?: string;
  scheduled_date?: string;
  status?: RouteStatus;
  shipment_ids?: string[];
}
export interface RouteListParams {
  status?: RouteStatus;
  vehicle_id?: string;
  depot_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'scheduled_date' | 'total_distance' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RouteListResponse {
  items: RouteResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface OptimizationRequest {
  depot_id: string;
  scheduled_date: string;
  shipment_ids?: string[];
  vehicle_ids?: string[];
}
export interface OptimizationJobResponse {
  id: string;
  depot_id: string;
  scheduled_date: string;
  status: OptimizationJobStatus;
  shipments_count: number;
  vehicles_count: number;
  routes_created: number | null;
  total_distance_before: number | null;
  total_distance_after: number | null;
  distance_reduction_percent: number | null;
  unassigned_shipments: number | null;
  error_message: string | null;
  route_ids: string[] | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}
export interface DashboardStats {
  total_vehicles: number;
  available_vehicles: number;
  total_shipments_today: number;
  pending_shipments: number;
  in_transit_shipments: number;
  delivered_shipments: number;
  active_routes: number;
  total_distance_today: number;
  average_vehicle_utilization: number;
}