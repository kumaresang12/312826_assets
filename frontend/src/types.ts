export const STATUS_OPTIONS = ['NEW', 'PENDING_SUPERVISOR', 'SUPERVISOR_APPROVED', 'SUPERVISOR_REJECTED', 'ESCALATED', 'READY_FOR_AGENT', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PRIORITY_LABEL_OPTIONS = ['P1-A', 'P1-B', 'P2-A', 'P2-B', 'P3-A', 'P3-B', 'P4'] as const;
export type PriorityLabel = typeof PRIORITY_LABEL_OPTIONS[number];
export const CATEGORY_OPTIONS = ['Technical Issue', 'Feature Request', 'Account/Billing', 'Integration', 'Performance', 'Security', 'Other'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const SEVERITY_OPTIONS = ['Critical', 'High', 'Medium', 'Low'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const CUSTOMER_FACING_STATUS_OPTIONS = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Closed'] as const;
export type CustomerFacingStatus = typeof CUSTOMER_FACING_STATUS_OPTIONS[number];
export const REVIEW_STATUS_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED', 'ESCALATED'] as const;
export type ReviewStatus = typeof REVIEW_STATUS_OPTIONS[number];
export const DECISION_OPTIONS = ['APPROVE', 'REJECT', 'ESCALATE'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export const ROLE_OPTIONS = ['agent', 'supervisor'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export interface TicketResponse {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  category: Category;
  severity: Severity;
  product_id: string;
  product_name: string;
  product_version: string;
  product_module: string;
  reporter_name: string;
  reporter_email: string;
  reporter_phone: string;
  screenshot_urls: string[];
  status: Status;
  customer_facing_status: CustomerFacingStatus;
  priority_score: number;
  priority_label: PriorityLabel;
  requires_supervisor_review: boolean;
  sla_hours_first_response: number;
  sla_hours_resolution: number;
  assigned_agent_id: string | null;
  assigned_agent_name: string | null;
  supervisor_review_status: ReviewStatus | null;
  supervisor_review_notes: string | null;
  supervisor_reviewer_id: string | null;
  supervisor_reviewed_at: string | null;
  resolution_summary: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  waiting_time_minutes: number;
  is_sla_breached: boolean;
  created_at: string;
  updated_at: string;
}
export interface TicketCreate {
  title: string;
  description: string;
  category: Category;
  severity: Severity;
  product_id: string;
  product_version?: string;
  product_module?: string;
  reporter_name: string;
  reporter_email: string;
  reporter_phone?: string;
  screenshot_urls?: string[];
}
export interface TicketUpdate {
  title?: string;
  description?: string;
  category?: Category;
  severity?: Severity;
  product_id?: string;
  product_version?: string;
  product_module?: string;
  resolution_summary?: string;
}
export interface TicketListParams {
  search?: string;
  status?: Status;
  priority_label?: PriorityLabel;
  category?: Category;
  severity?: Severity;
  assigned_agent_id?: string;
  requires_supervisor_review?: boolean;
  sort_by?: 'priority_score' | 'created_at' | 'waiting_time';
  order?: 'asc' | 'desc';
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
export interface CommentResponse {
  id: string;
  ticket_id: string;
  content: string;
  author_name: string;
  is_internal: boolean;
  created_at: string;
}
export interface CommentCreate {
  content: string;
  author_name: string;
  is_internal?: boolean;
}
export interface CommentListResponse {
  items: CommentResponse[];
  total: number;
}
export interface SupervisorReviewCreate {
  decision: Decision;
  reviewer_id: string;
  notes?: string;
  assign_to_agent_id?: string;
}
export interface SupervisorReviewListParams {
  review_status?: ReviewStatus;
  priority_label?: 'P1-A' | 'P1-B' | 'P2-A';
  page?: number;
  page_size?: number;
}
export interface SupervisorReviewListResponse {
  items: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  is_active: boolean;
  assigned_ticket_count: number;
  created_at: string;
  updated_at: string;
}
export interface AgentCreate {
  name: string;
  email: string;
  phone?: string;
  role: Role;
  is_active?: boolean;
}
export interface AgentUpdate {
  name?: string;
  email?: string;
  phone?: string;
  role?: Role;
  is_active?: boolean;
}
export interface AgentListParams {
  search?: string;
  is_active?: boolean;
  role?: Role;
  page?: number;
  page_size?: number;
}
export interface AgentListResponse {
  items: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProductResponse {
  id: string;
  name: string;
  description: string;
  current_version: string;
  modules: string[];
  is_active: boolean;
  ticket_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProductCreate {
  name: string;
  description?: string;
  current_version?: string;
  modules?: string[];
  is_active?: boolean;
}
export interface ProductUpdate {
  name?: string;
  description?: string;
  current_version?: string;
  modules?: string[];
  is_active?: boolean;
}
export interface ProductListParams {
  search?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface ProductListResponse {
  items: ProductResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_tickets: number;
  open_tickets: number;
  pending_review: number;
  in_progress: number;
  resolved_today: number;
  sla_breached: number;
  tickets_by_priority: {
    'P1-A': number;
    'P1-B': number;
    'P2-A': number;
    'P2-B': number;
    'P3-A': number;
    'P3-B': number;
    'P4': number;
  };
  tickets_by_status: Record<string, number>;
  avg_first_response_hours: number;
  avg_resolution_hours: number;
}