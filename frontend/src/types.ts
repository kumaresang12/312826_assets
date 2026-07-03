export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface VehicleResponse {
  id: string;
  make: string;
  model: string;
  year: number;
  engine_type: string;
  created_at: string;
  updated_at: string;
}

export const PART_CATEGORY_OPTIONS = ['engine', 'transmission', 'brakes', 'suspension', 'electrical', 'body', 'interior'] as const;
export type PartCategory = typeof PART_CATEGORY_OPTIONS[number];

export interface PartResponse {
  id: string;
  oem_number: string;
  part_name: string;
  category: PartCategory;
  description: string;
  compatible_vehicles: string[];
  created_at: string;
  updated_at: string;
}

export const REQUEST_URGENCY_OPTIONS = ['normal', 'urgent', 'critical'] as const;
export type RequestUrgency = typeof REQUEST_URGENCY_OPTIONS[number];

export const REQUEST_STATUS_OPTIONS = ['pending', 'quoted', 'approved', 'fulfilled', 'cancelled'] as const;
export type RequestStatus = typeof REQUEST_STATUS_OPTIONS[number];

export interface RequestResponse {
  id: string;
  request_number: string;
  mechanic_id: string;
  vehicle_id: string;
  part_id: string;
  quantity: number;
  urgency: RequestUrgency;
  status: RequestStatus;
  description: string;
  image_urls: string[];
  created_at: string;
  updated_at: string;
}

export interface CreateRequestRequest {
  mechanic_id: string;
  vehicle_id: string;
  part_id: string;
  quantity: number;
  urgency: RequestUrgency;
  description?: string;
  image_urls?: string[];
}

export interface UpdateRequestRequest {
  quantity?: number;
  urgency?: RequestUrgency;
  status?: RequestStatus;
  description?: string;
  image_urls?: string[];
}

export const QUOTE_STATUS_OPTIONS = ['draft', 'sent', 'accepted', 'rejected', 'expired'] as const;
export type QuoteStatus = typeof QUOTE_STATUS_OPTIONS[number];

export interface QuoteResponse {
  id: string;
  quote_number: string;
  request_id: string;
  company_id: string;
  unit_price: number;
  total_price: number;
  availability: string;
  delivery_time: string;
  status: QuoteStatus;
  notes: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface CreateQuoteRequest {
  request_id: string;
  company_id: string;
  unit_price: number;
  availability: string;
  delivery_time: string;
  notes?: string;
  expires_at?: string;
}

export interface UpdateQuoteRequest {
  unit_price?: number;
  availability?: string;
  delivery_time?: string;
  status?: QuoteStatus;
  notes?: string;
  expires_at?: string;
}

export interface DashboardAnalyticsResponse {
  total_requests: number;
  pending_requests: number;
  urgent_requests: number;
  total_quotes: number;
  conversion_rate: number;
  avg_response_time_hours: number;
  request_trends: Array<{
    date: string;
    count: number;
  }>;
}

export interface ImageUploadResponse {
  id: string;
  url: string;
  filename: string;
  size: number;
  created_at: string;
}

export interface VehicleListParams {
  make?: string;
  model?: string;
  year?: number;
  page?: number;
  page_size?: number;
}

export interface VehicleListResponse {
  items: VehicleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PartSearchParams {
  query: string;
  category?: PartCategory;
  vehicle_id?: string;
  page?: number;
  page_size?: number;
}

export interface PartSearchResponse {
  items: PartResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface RequestListParams {
  status?: RequestStatus;
  urgency?: RequestUrgency;
  mechanic_id?: string;
  company_id?: string;
  page?: number;
  page_size?: number;
}

export interface RequestListResponse {
  items: RequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface QuoteListParams {
  request_id?: string;
  status?: QuoteStatus;
  page?: number;
  page_size?: number;
}

export interface QuoteListResponse {
  items: QuoteResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardAnalyticsParams {
  start_date?: string;
  end_date?: string;
  company_id?: string;
}