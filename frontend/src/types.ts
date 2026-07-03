export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'ready', 'in_transit', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const EVENT_TYPE_OPTIONS = ['corporate', 'wedding', 'birthday', 'conference', 'other'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export interface OrderCreate {
  vendor_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  delivery_address: string;
  delivery_date: string;
  event_type?: EventType;
  guest_count?: number;
  items: string;
  special_instructions?: string;
  total_amount: number;
  commission_rate?: number;
}

export interface OrderUpdate {
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  delivery_address?: string;
  delivery_date?: string;
  event_type?: EventType;
  guest_count?: number;
  items?: string;
  special_instructions?: string;
  total_amount?: number;
  status?: OrderStatus;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  vendor_id: string;
  vendor_name: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  delivery_address: string;
  delivery_date: string;
  event_type?: EventType;
  guest_count?: number;
  items: string;
  special_instructions?: string;
  status: OrderStatus;
  total_amount: number;
  commission_rate?: number;
  commission_amount?: number;
  created_at: string;
  updated_at: string;
}

export interface OrderListParams {
  status?: OrderStatus;
  vendor_id?: string;
  customer_name?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'delivery_date' | 'total_amount';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface OrderListResponse {
  items: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const VENDOR_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type VendorStatus = typeof VENDOR_STATUS_OPTIONS[number];

export const VENDOR_SEGMENT_OPTIONS = ['premium_fine_dining', 'event_caterers', 'niche_specialists', 'emerging_premium'] as const;
export type VendorSegment = typeof VENDOR_SEGMENT_OPTIONS[number];

export interface VendorCreate {
  name: string;
  segment: VendorSegment;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  cuisine_types?: string;
  capacity?: number;
  commission_rate: number;
  specialties?: string;
  certifications?: string;
}

export interface VendorUpdate {
  name?: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  cuisine_types?: string;
  capacity?: number;
  commission_rate?: number;
  specialties?: string;
  certifications?: string;
  status?: VendorStatus;
  rating?: number;
}

export interface VendorResponse {
  id: string;
  name: string;
  segment: VendorSegment;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  cuisine_types?: string;
  capacity?: number;
  status: VendorStatus;
  commission_rate: number;
  rating?: number;
  specialties?: string;
  certifications?: string;
  total_orders?: number;
  created_at: string;
  updated_at: string;
}

export interface VendorListParams {
  status?: VendorStatus;
  segment?: VendorSegment;
  city?: string;
  search?: string;
  sort_by?: 'name' | 'created_at' | 'rating';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface VendorListResponse {
  items: VendorResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const DELIVERY_STATUS_OPTIONS = ['assigned', 'picked_up', 'in_transit', 'delivered', 'failed'] as const;
export type DeliveryStatus = typeof DELIVERY_STATUS_OPTIONS[number];

export const VEHICLE_TYPE_OPTIONS = ['premium_van', 'thermal_bike', 'setup_truck', 'refrigerated_unit'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];

export interface DeliveryCreate {
  order_id: string;
  driver_id: string;
  vehicle_type: VehicleType;
  scheduled_time: string;
  pickup_location?: string;
  delivery_location?: string;
  special_handling?: string;
}

export interface DeliveryUpdate {
  driver_id?: string;
  vehicle_type?: VehicleType;
  scheduled_time?: string;
  pickup_location?: string;
  delivery_location?: string;
  special_handling?: string;
  status?: DeliveryStatus;
}

export interface DeliveryResponse {
  id: string;
  delivery_number: string;
  order_id: string;
  order_number: string;
  driver_id: string;
  driver_name: string;
  vehicle_type: VehicleType;
  status: DeliveryStatus;
  scheduled_time: string;
  actual_pickup_time?: string;
  estimated_arrival?: string;
  actual_delivery_time?: string;
  pickup_location?: string;
  delivery_location?: string;
  current_location?: {
    latitude: number;
    longitude: number;
  };
  current_temperature?: number;
  special_handling?: string;
  delivery_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface DeliveryListParams {
  status?: DeliveryStatus;
  driver_id?: string;
  vehicle_type?: VehicleType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'scheduled_time' | 'estimated_arrival';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface DeliveryListResponse {
  items: DeliveryResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}