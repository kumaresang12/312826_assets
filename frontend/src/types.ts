export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface TicketCreateRequest {
  customer_id: string;
  issue_summary: string;
  description?: string;
  priority: Priority;
  product_category: ProductCategory;
  affected_users_count?: number;
  revenue_impact_per_hour?: number;
  workaround_attempted?: string;
  environment?: Environment;
  product_version?: string;
}

export interface TicketUpdateRequest {
  status?: TicketStatus;
  assigned_team?: string;
  assigned_agent?: string;
  priority?: Priority;
  resolution_notes?: string;
  internal_notes?: string;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  customer_id: string;
  customer_name: string;
  customer_tier: CustomerTier;
  issue_summary: string;
  description: string;
  status: TicketStatus;
  priority: Priority;
  product_category: ProductCategory;
  assigned_team: string;
  assigned_agent: string;
  escalation_level: number;
  affected_users_count: number;
  revenue_impact_per_hour: number;
  sla_response_due: string;
  sla_resolution_due: string;
  sla_response_breached: boolean;
  sla_resolution_breached: boolean;
  resolution_notes: string;
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerCreateRequest {
  name: string;
  email: string;
  phone?: string;
  company: string;
  department?: string;
  title?: string;
  tier: CustomerTier;
  contract_type?: string;
  industry?: string;
  annual_revenue?: number;
  health_score?: number;
}

export interface CustomerUpdateRequest {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  department?: string;
  title?: string;
  tier?: CustomerTier;
  contract_type?: string;
  industry?: string;
  annual_revenue?: number;
  health_score?: number;
}

export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  department: string;
  title: string;
  tier: CustomerTier;
  contract_type: string;
  industry: string;
  annual_revenue: number;
  health_score: number;
  total_tickets: number;
  open_tickets: number;
  created_at: string;
  updated_at: string;
}

export interface SLADashboardResponse {
  total_tickets: number;
  open_tickets: number;
  at_risk_tickets: number;
  breached_tickets: number;
  response_sla_met_percentage: number;
  resolution_sla_met_percentage: number;
  average_response_time_minutes: number;
  average_resolution_time_hours: number;
  priority_distribution: {
    P1: number;
    P2: number;
    P3: number;
    P4: number;
  };
  team_workload: {
    team_name: string;
    open_tickets: number;
    avg_age_hours: number;
  }[];
}

export interface TicketListResponse {
  tickets: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TicketListParams {
  status?: string;
  priority?: string[];
  assigned_team?: string;
  customer_tier?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface CustomerListParams {
  tier?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const TICKET_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type TicketStatus = typeof TICKET_STATUS_OPTIONS[number];

export const CUSTOMER_TIER_OPTIONS = ['Enterprise', 'Premium', 'Standard', 'Basic'] as const;
export type CustomerTier = typeof CUSTOMER_TIER_OPTIONS[number];

export const PRODUCT_CATEGORY_OPTIONS = ['CORE', 'APP', 'INT', 'INFRA', 'DATA', 'SEC'] as const;
export type ProductCategory = typeof PRODUCT_CATEGORY_OPTIONS[number];

export const ENVIRONMENT_OPTIONS = ['production', 'staging', 'development'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];

export const TIME_RANGE_OPTIONS = ['today', 'week', 'month'] as const;
export type TimeRange = typeof TIME_RANGE_OPTIONS[number];