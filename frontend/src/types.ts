/**
 * TypeScript interfaces for AIRE Worklist Application
 */

// Enums as string literal unions
export type TicketPriority = 'critical' | 'high' | 'medium' | 'low';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type EmployeeAvailability = 'available' | 'busy' | 'on_leave' | 'unavailable';
export type ActivityType = 'created' | 'assigned' | 'status_changed' | 'note_added' | 'priority_changed' | 'sla_override' | 'attachment_added';
export type SlaStatus = 'within' | 'at_risk' | 'breached' | 'done';

// Category
export interface Category {
  id: string;
  name: string;
  icon: string;
}

// Employee
export interface Employee {
  id: string;
  email: string;
  full_name: string;
  role: string;
  skills: string[];
  availability: EmployeeAvailability;
  avatar_url: string | null;
  join_date: string;
  leave_start: string | null;
  leave_end: string | null;
}

export interface EmployeeCreate {
  email: string;
  full_name: string;
  role: string;
  skills: string[];
  availability?: EmployeeAvailability;
  avatar_url?: string | null;
}

export interface EmployeeUpdate {
  email?: string;
  full_name?: string;
  role?: string;
  skills?: string[];
  availability?: EmployeeAvailability;
  avatar_url?: string | null;
  leave_start?: string | null;
  leave_end?: string | null;
}

export interface EmployeeWithStats extends Employee {
  active_tickets: number;
  resolved_this_month: number;
  avg_resolution_time_hours: number;
}

export interface EmployeeStats {
  employee_id: string;
  active_tickets: number;
  resolved_this_month: number;
  avg_resolution_time_hours: number;
  sla_compliance_percent: number;
  critical_tickets: number;
}

// Ticket
export interface Ticket {
  id: string;
  title: string;
  description: string;
  category_id: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignee_id: string | null;
  reporter_name: string;
  reporter_email: string;
  location: string | null;
  affected_service: string | null;
  created_at: string;
  updated_at: string;
  sla_response_due: string;
  sla_resolve_due: string;
  sla_responded_at: string | null;
  resolved_at: string | null;
}

export interface TicketCreate {
  title: string;
  description: string;
  category_id: string;
  priority: TicketPriority;
  reporter_name: string;
  reporter_email: string;
  location?: string | null;
  affected_service?: string | null;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  category_id?: string;
  priority?: TicketPriority;
  status?: TicketStatus;
  assignee_id?: string | null;
  location?: string | null;
  affected_service?: string | null;
  sla_response_due?: string | null;
  sla_resolve_due?: string | null;
}

export interface TicketWithDetails extends Ticket {
  category_name: string;
  assignee_name: string | null;
  assignee_avatar: string | null;
  sla_status: SlaStatus;
  time_remaining: string | null;
  overdue_duration: string | null;
}

// Activity
export interface Activity {
  id: string;
  ticket_id: string;
  actor_id: string;
  actor_name: string;
  action_type: ActivityType;
  description: string;
  metadata: Record<string, unknown> | null;
  timestamp: string;
}

// Note
export interface Note {
  id: string;
  ticket_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface NoteCreate {
  content: string;
}

// Assignment
export interface AssignTicketInput {
  assignee_id: string;
  internal_note?: string | null;
}

export interface StatusUpdateInput {
  status: TicketStatus;
}

// Dashboard
export interface DashboardSummary {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time_hours: number;
}

export interface SlaHealth {
  within_sla_percent: number;
  at_risk_percent: number;
  breached_percent: number;
  within_sla_count: number;
  at_risk_count: number;
  breached_count: number;
}

export interface EmployeeWorkload {
  employee_id: string;
  employee_name: string;
  avatar_url: string | null;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  availability: EmployeeAvailability;
}

export interface TicketsByStatus {
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
}

export interface PriorityDistribution {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface CategoryCount {
  category_id: string;
  category_name: string;
  count: number;
}

// Reports
export interface MonthlyReport {
  period: string;
  total_tickets: number;
  resolved_tickets: number;
  sla_met_percent: number;
  avg_resolve_time_hours: number;
  reopened_count: number;
  csat_score: number;
}

export interface VolumeTrendPoint {
  date: string;
  count: number;
  is_spike: boolean;
}

export interface EmployeePerformance {
  employee_id: string;
  employee_name: string;
  avatar_url: string | null;
  resolved_count: number;
  sla_percent: number;
  avg_resolution_time_hours: number;
}

export interface SlaPriorityCompliance {
  priority: TicketPriority;
  target_hours: number;
  actual_avg_hours: number;
  compliance_percent: number;
}

export interface CategoryBreakdown {
  category_id: string;
  category_name: string;
  count: number;
  percentage: number;
}

// Pagination
export interface PaginatedTickets {
  items: TicketWithDetails[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface PaginatedEmployees {
  items: EmployeeWithStats[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

// Filters
export interface TicketFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
  category_id?: string;
  assignee_id?: string;
  search?: string;
  page?: number;
  limit?: number;
  sort_by?: 'created' | 'updated' | 'sla_due' | 'priority';
  sort_order?: 'asc' | 'desc';
}

export interface EmployeeFilters {
  skill?: string;
  availability?: EmployeeAvailability;
  search?: string;
  page?: number;
  limit?: number;
}
