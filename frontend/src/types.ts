export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const SECTION_TYPE_OPTIONS = ['hero', 'features', 'testimonials', 'cta'] as const;
export type SectionType = typeof SECTION_TYPE_OPTIONS[number];

export interface ContentSectionRequest {
  section_type: SectionType;
  title: string;
  subtitle?: string;
  content: string;
  image_url?: string;
  cta_text?: string;
  cta_url?: string;
  display_order?: number;
  published?: boolean;
}

export interface ContentSectionResponse {
  id: string;
  section_type: SectionType;
  title: string;
  subtitle?: string;
  content: string;
  image_url?: string;
  cta_text?: string;
  cta_url?: string;
  display_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export const SOURCE_OPTIONS = ['hero_cta', 'features_cta', 'footer_signup', 'social_share'] as const;
export type Source = typeof SOURCE_OPTIONS[number];

export const STATUS_OPTIONS = ['new', 'contacted', 'qualified', 'converted', 'lost'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'email', 'company', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface LeadRequest {
  email: string;
  first_name?: string;
  last_name?: string;
  company?: string;
  phone?: string;
  source: Source;
  utm_campaign?: string;
  utm_source?: string;
  utm_medium?: string;
}

export interface LeadUpdateRequest {
  status?: Status;
  notes?: string;
}

export interface LeadResponse {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  company?: string;
  phone?: string;
  source: Source;
  status: Status;
  utm_campaign?: string;
  utm_source?: string;
  utm_medium?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface LeadsListParams {
  status?: string[];
  source?: string[];
  search?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface LeadsListResponse {
  leads: LeadResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ContentListParams {
  section_type?: SectionType;
  published?: boolean;
}

export interface AnalyticsDashboardResponse {
  total_leads: number;
  conversion_rate: number;
  top_sources: Array<{
    source: string;
    count: number;
  }>;
  page_views: number;
  bounce_rate: number;
  avg_session_duration?: number;
}

export interface PageViewResponse {
  page_path: string;
  views: number;
  unique_visitors: number;
  date: string;
}

export interface PageViewsParams {
  page_path?: string;
  date_from?: string;
  date_to?: string;
}

export interface AnalyticsParams {
  date_from?: string;
  date_to?: string;
}