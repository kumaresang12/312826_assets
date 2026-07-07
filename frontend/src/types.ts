export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ShipmentRequest {
  origin_address: string;
  destination_address: string;
  pickup_date: string;
  delivery_date: string;
  weight: number;
  volume: number;
  carrier_id?: string;
  commodity?: string;
  special_instructions?: string;
}

export interface ShipmentResponse {
  id: string;
  shipment_number: string;
  origin_address: string;
  destination_address: string;
  pickup_date: string;
  delivery_date: string;
  weight: number;
  volume: number;
  carrier_id: string;
  carrier_name: string;
  commodity: string;
  special_instructions: string;
  status: 'PENDING' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
  tracking_number: string;
  created_at: string;
  updated_at: string;
}

export interface ShipmentListParams {
  status?: string;
  carrier_id?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface ShipmentListResponse {
  shipments: ShipmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CarrierRequest {
  name: string;
  contact_email: string;
  contact_phone: string;
  address?: string;
  equipment_types?: ('DRY_VAN' | 'REFRIGERATED' | 'FLATBED' | 'TANKER')[];
  service_areas?: string[];
  notes?: string;
}

export interface CarrierResponse {
  id: string;
  name: string;
  contact_email: string;
  contact_phone: string;
  address: string;
  equipment_types: string[];
  service_areas: string[];
  notes: string;
  status: 'ACTIVE' | 'INACTIVE';
  rating: number;
  total_shipments: number;
  created_at: string;
  updated_at: string;
}

export interface CarrierListParams {
  status?: string;
  search?: string;
  sort_by?: string;
  order?: string;
}

export interface TrackingEventRequest {
  shipment_id: string;
  event_type: 'PICKUP' | 'IN_TRANSIT' | 'DELIVERY' | 'EXCEPTION';
  location: string;
  latitude?: number;
  longitude?: number;
  notes?: string;
}

export interface TrackingEventResponse {
  id: string;
  shipment_id: string;
  event_type: 'PICKUP' | 'IN_TRANSIT' | 'DELIVERY' | 'EXCEPTION';
  location: string;
  latitude: number;
  longitude: number;
  notes: string;
  timestamp: string;
}

export interface DashboardStatsResponse {
  total_shipments: number;
  active_shipments: number;
  delivered_shipments: number;
  total_carriers: number;
  on_time_percentage: number;
  recent_shipments: ShipmentResponse[];
}

export const SHIPMENT_STATUS_OPTIONS = ['PENDING', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'] as const;
export type ShipmentStatus = typeof SHIPMENT_STATUS_OPTIONS[number];

export const CARRIER_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'] as const;
export type CarrierStatus = typeof CARRIER_STATUS_OPTIONS[number];

export const EQUIPMENT_TYPE_OPTIONS = ['DRY_VAN', 'REFRIGERATED', 'FLATBED', 'TANKER'] as const;
export type EquipmentType = typeof EQUIPMENT_TYPE_OPTIONS[number];

export const EVENT_TYPE_OPTIONS = ['PICKUP', 'IN_TRANSIT', 'DELIVERY', 'EXCEPTION'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];

export const SORT_BY_SHIPMENT_OPTIONS = ['created_at', 'delivery_date', 'shipment_number'] as const;
export const SORT_BY_CARRIER_OPTIONS = ['name', 'rating', 'created_at'] as const;
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export const PERIOD_OPTIONS = ['7d', '30d', '90d'] as const;