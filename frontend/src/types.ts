export const RESET_REQUEST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed', 'expired'] as const;
export type ResetRequestStatus = typeof RESET_REQUEST_STATUS_OPTIONS[number];

export const RISK_LEVEL_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskLevel = typeof RISK_LEVEL_OPTIONS[number];

export const TICKET_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'cancelled'] as const;
export type TicketStatus = typeof TICKET_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const CATEGORY_OPTIONS = ['account_locked', 'verification_failure', 'policy_exception', 'unregistered_user'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const EVENT_TYPE_OPTIONS = ['reset_initiated', 'verification_passed', 'verification_failed', 'risk_calculated', 'password_changed', 'notification_sent', 'ticket_created'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ResetRequestCreate {
  user_email: string;
  user_id?: string;
  ip_address?: string;
  user_agent?: string;
  location?: string;
}

export interface ResetRequestUpdate {
  status?: ResetRequestStatus;
  verification_step?: number;
  failure_reason?: string;
  completed_at?: string;
}

export interface ResetRequestResponse {
  id: string;
  request_number: string;
  user_email: string;
  user_id?: string;
  status: ResetRequestStatus;
  risk_score: number;
  risk_level: RiskLevel;
  verification_step: number;
  ip_address?: string;
  user_agent?: string;
  location?: string;
  failure_reason?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ResetRequestListParams {
  status?: ResetRequestStatus;
  risk_level?: RiskLevel;
  user_email?: string;
  page?: number;
  page_size?: number;
}

export interface ResetRequestListResponse {
  items: ResetRequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TicketCreate {
  category: Category;
  priority: Priority;
  title: string;
  description: string;
  user_email: string;
  reset_request_id?: string;
  assigned_team?: string;
}

export interface TicketUpdate {
  status?: TicketStatus;
  assigned_team?: string;
  assignee?: string;
  resolution_notes?: string;
  resolved_at?: string;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  category: Category;
  priority: Priority;
  title: string;
  description?: string;
  status: TicketStatus;
  user_email: string;
  reset_request_id?: string;
  assigned_team?: string;
  assignee?: string;
  resolution_notes?: string;
  sla_due_date?: string;
  resolved_at?: string;
  created_at: string;
  updated_at: string;
}

export interface TicketListParams {
  status?: TicketStatus;
  priority?: Priority[];
  category?: Category;
  assigned_team?: string;
  page?: number;
  page_size?: number;
}

export interface TicketListResponse {
  items: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AuditLogResponse {
  id: string;
  event_type: EventType;
  user_id?: string;
  reset_request_id?: string;
  ticket_id?: string;
  user_context: Record<string, unknown>;
  request_context?: Record<string, unknown>;
  risk_context?: Record<string, unknown>;
  details?: Record<string, unknown>;
  timestamp: string;
  created_at: string;
}

export interface AuditLogListParams {
  event_type?: EventType;
  user_id?: string;
  reset_request_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface RiskAssessmentCreate {
  user_id: string;
  ip_address: string;
  location: string;
  device_fingerprint?: string;
  user_agent?: string;
  is_vpn?: boolean;
  time_of_day?: number;
}

export interface RiskAssessmentResponse {
  id: string;
  user_id: string;
  risk_score: number;
  risk_level: RiskLevel;
  ip_address: string;
  location: string;
  device_fingerprint?: string;
  user_agent?: string;
  is_vpn?: boolean;
  time_of_day?: number;
  location_change_distance?: number;
  anomaly_flags?: string[];
  created_at: string;
}

export interface RiskAssessmentListParams {
  risk_level?: RiskLevel;
  user_id?: string;
  min_score?: number;
  max_score?: number;
  page?: number;
  page_size?: number;
}

export interface RiskAssessmentListResponse {
  items: RiskAssessmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface HealthResponse {
  status: string;
}