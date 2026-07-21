/* TypeScript type definitions for Service Desk Application */

// ========================
// Enums as String Unions
// ========================

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export type TicketPriority = 'critical' | 'high' | 'medium' | 'low';

export type TicketCategory =
  | 'Infrastructure'
  | 'Network'
  | 'Software'
  | 'Hardware'
  | 'Onboarding'
  | 'Facilities'
  | 'Email / Comms';

export type EmployeeRole = 'Senior Engineer' | 'Mid Engineer' | 'Junior Engineer';

export type AvailabilityStatus = 'available' | 'busy' | 'on_leave' | 'unavailable';

export type ActivityType =
  | 'created'
  | 'assigned'
  | 'status_changed'
  | 'commented'
  | 'attachment_added'
  | 'sla_overridden'
  | 'note_added';

// ========================
// User / Reporter
// ========================

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  created_at: string;
}

// ========================
// Employee
// ========================

export interface Employee {
  id: string;
  user_id: string;
  name: string;
  email: string;
  role: EmployeeRole;
  department: string;
  skills: string[];
  availability: AvailabilityStatus;
  leave_start: string | null;
  leave_end: string | null;
  joined_date: string;
  active_tickets: number;
  critical_tickets: number;
  resolved_this_month: number;
  avg_resolve_time: number;
  created_at: string;
  updated_at: string;
}

export interface EmployeeBrief {
  id: string;
  name: string;
  initials: string;
  role: EmployeeRole;
  department: string;
  skills: string[];
  active_tickets: number;
  avg_resolve_time: number;
  availability: AvailabilityStatus;
  leave_info: string | null;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  role: EmployeeRole;
  department: string;
  skills: string[];
  availability?: AvailabilityStatus;
  leave_start?: string;
  leave_end?: string;
  joined_date: string;
}

export interface EmployeeUpdate {
  name?: string;
  email?: string;
  role?: EmployeeRole;
  department?: string;
  skills?: string[];
  availability?: AvailabilityStatus;
  leave_start?: string | null;
  leave_end?: string | null;
}

export interface EmployeeListResponse {
  items: Employee[];
  total: number;
}

export interface TeamStats {
  total_employees: number;
  available: number;
  busy: number;
  on_leave: number;
  avg_tickets_per_person: number;
  team_avg_resolve_time: number;
}

// ========================
// Ticket
// ========================

export interface Ticket {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  reporter_id: string;
  reporter_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  assignee_initials: string | null;
  affected_service: string | null;
  location: string | null;
  contact_email: string | null;
  sla_response_due: string;
  sla_resolve_due: string;
  sla_response_met: boolean | null;
  sla_resolve_met: boolean | null;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  reopened_count: number;
  created_at: string;
  updated_at: string;
}

export interface TicketBrief {
  id: string;
  ticket_number: string;
  title: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  reporter_name: string;
  reported_ago: string;
  assignee_name: string | null;
  assignee_initials: string | null;
  created_at: string;
  sla_display: string;
}

export interface TicketCreate {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  reporter_id: string;
  affected_service?: string;
  location?: string;
  contact_email?: string;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
  status?: TicketStatus;
  assignee_id?: string;
  affected_service?: string;
  location?: string;
  sla_resolve_due?: string;
}

export interface TicketAssign {
  assignee_id: string;
  status?: TicketStatus;
  internal_note?: string;
  sla_override?: string;
}

export interface TicketListResponse {
  items: TicketBrief[];
  total: number;
  page: number;
  page_size: number;
}

export interface TicketSummary {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  critical: number;
  sla_breached: number;
}

// ========================
// Activity & Notes
// ========================

export interface Activity {
  id: string;
  ticket_id: string;
  actor_id: string;
  actor_name: string;
  action_type: ActivityType;
  details: string;
  created_at: string;
}

export interface InternalNote {
  id: string;
  ticket_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface InternalNoteCreate {
  content: string;
}

// ========================
// SLA Config
// ========================

export interface SLAConfig {
  id: string;
  priority: TicketPriority;
  response_hours: number;
  resolution_hours: number;
}

// ========================
// Dashboard
// ========================

export interface DashboardSummary {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time: number;
  last_updated: string;
}

export interface StatusDistribution {
  status: TicketStatus;
  count: number;
}

export interface PriorityDistribution {
  priority: TicketPriority;
  count: number;
}

export interface CategoryCount {
  category: TicketCategory;
  count: number;
  icon: string;
}

export interface EmployeeWorkload {
  id: string;
  name: string;
  initials: string;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
  availability: AvailabilityStatus;
}

export interface SLAHealth {
  within_sla_percent: number;
  at_risk_percent: number;
  breached_percent: number;
}

export interface BreachedTicket {
  id: string;
  ticket_number: string;
  title: string;
  assignee_name: string | null;
  overdue_hours: number;
}

// ========================
// Reports
// ========================

export interface MonthlySummary {
  period: string;
  total_tickets: number;
  resolved: number;
  sla_met_percent: number;
  avg_resolve_time: number;
  reopened: number;
  csat_score: number;
}

export interface DailyVolume {
  date: string;
  count: number;
  is_spike: boolean;
}

export interface CategoryDistribution {
  category: TicketCategory;
  count: number;
}

export interface EmployeePerformance {
  id: string;
  name: string;
  initials: string;
  resolved: number;
  sla_percent: number;
  avg_resolve_time: number;
}

export interface WeeklyResolution {
  week: string;
  avg_hours: number;
}

export interface SLACompliance {
  priority: TicketPriority;
  target_hours: number;
  actual_hours: number;
}
