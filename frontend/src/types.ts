export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface CreateBookingRequest {
  customer_id: string;
  pickup_address: string;
  delivery_address: string;
  pickup_date: string;
  delivery_date?: string;
  shipment_type: 'PARCEL' | 'LTL' | 'FTL';
  weight_kg: number;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  special_handling?: Array<'FRAGILE' | 'TEMPERATURE_CONTROLLED' | 'HAZMAT' | 'SIGNATURE_REQUIRED' | 'INSURANCE'>;
  description?: string;
  declared_value?: number;
}

export interface UpdateBookingRequest {
  pickup_address?: string;
  delivery_address?: string;
  pickup_date?: string;
  delivery_date?: string;
  weight_kg?: number;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  special_handling?: Array<'FRAGILE' | 'TEMPERATURE_CONTROLLED' | 'HAZMAT' | 'SIGNATURE_REQUIRED' | 'INSURANCE'>;
  description?: string;
  declared_value?: number;
}

export interface BookingResponse {
  id: string;
  reference_number: string;
  customer_id: string;
  pickup_address: string;
  delivery_address: string;
  pickup_date: string;
  delivery_date?: string;
  shipment_type: 'PARCEL' | 'LTL' | 'FTL';
  weight_kg: number;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  special_handling?: Array<'FRAGILE' | 'TEMPERATURE_CONTROLLED' | 'HAZMAT' | 'SIGNATURE_REQUIRED' | 'INSURANCE'>;
  description?: string;
  declared_value?: number;
  status: 'DRAFT' | 'CONFIRMED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED';
  total_amount: number;
  customer_name?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCustomerRequest {
  name: string;
  email: string;
  phone: string;
  company?: string;
  address?: string;
  credit_limit?: number;
}

export interface UpdateCustomerRequest {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  address?: string;
  status?: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  credit_limit?: number;
}

export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  address?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  credit_limit: number;
  total_bookings?: number;
  created_at: string;
  updated_at: string;
}

export interface CreatePricingRuleRequest {
  name: string;
  description?: string;
  rule_type: 'BASE_RATE' | 'DISTANCE' | 'WEIGHT' | 'LOCATION' | 'TAX' | 'FUEL';
  service_type: 'PARCEL' | 'LTL' | 'FTL' | 'ALL';
  rate: number;
  unit?: string;
  min_weight?: number;
  max_weight?: number;
  min_distance?: number;
  max_distance?: number;
  location_zone?: string;
  effective_from?: string;
  effective_until?: string;
}

export interface UpdatePricingRuleRequest {
  name?: string;
  description?: string;
  rate?: number;
  unit?: string;
  min_weight?: number;
  max_weight?: number;
  min_distance?: number;
  max_distance?: number;
  location_zone?: string;
  effective_from?: string;
  effective_until?: string;
  is_active?: boolean;
}

export interface PricingRuleResponse {
  id: string;
  name: string;
  description?: string;
  rule_type: 'BASE_RATE' | 'DISTANCE' | 'WEIGHT' | 'LOCATION' | 'TAX' | 'FUEL';
  service_type: 'PARCEL' | 'LTL' | 'FTL' | 'ALL';
  rate: number;
  unit?: string;
  min_weight?: number;
  max_weight?: number;
  min_distance?: number;
  max_distance?: number;
  location_zone?: string;
  effective_from?: string;
  effective_until?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PricingEstimateRequest {
  pickup_address: string;
  delivery_address: string;
  shipment_type: 'PARCEL' | 'LTL' | 'FTL';
  weight_kg: number;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  special_handling?: Array<'FRAGILE' | 'TEMPERATURE_CONTROLLED' | 'HAZMAT' | 'SIGNATURE_REQUIRED' | 'INSURANCE'>;
  declared_value?: number;
}

export interface PricingEstimateResponse {
  base_rate: number;
  distance_charge: number;
  weight_charge: number;
  special_handling_charges?: number;
  location_surcharge?: number;
  fuel_surcharge?: number;
  tax_amount?: number;
  total_amount: number;
  estimated_distance_km: number;
  estimated_transit_days?: number;
  breakdown?: Array<{
    description?: string;
    amount?: number;
  }>;
}

export interface BookingListParams {
  status?: string;
  customer_id?: string;
  reference_number?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface BookingListResponse {
  data: BookingResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CustomerListParams {
  status?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  data: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PricingRuleListParams {
  rule_type?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}

export interface PricingRuleListResponse {
  data: PricingRuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const BOOKING_STATUS_OPTIONS = ['DRAFT', 'CONFIRMED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'] as const;
export type BookingStatus = typeof BOOKING_STATUS_OPTIONS[number];

export const CUSTOMER_STATUS_OPTIONS = ['ACTIVE', 'SUSPENDED', 'INACTIVE'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const SHIPMENT_TYPE_OPTIONS = ['PARCEL', 'LTL', 'FTL'] as const;
export type ShipmentType = typeof SHIPMENT_TYPE_OPTIONS[number];

export const RULE_TYPE_OPTIONS = ['BASE_RATE', 'DISTANCE', 'WEIGHT', 'LOCATION', 'TAX', 'FUEL'] as const;
export type RuleType = typeof RULE_TYPE_OPTIONS[number];

export const SERVICE_TYPE_OPTIONS = ['PARCEL', 'LTL', 'FTL', 'ALL'] as const;
export type ServiceType = typeof SERVICE_TYPE_OPTIONS[number];

export const SPECIAL_HANDLING_OPTIONS = ['FRAGILE', 'TEMPERATURE_CONTROLLED', 'HAZMAT', 'SIGNATURE_REQUIRED', 'INSURANCE'] as const;
export type SpecialHandling = typeof SPECIAL_HANDLING_OPTIONS[number];