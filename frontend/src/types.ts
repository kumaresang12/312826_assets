/**
 * TypeScript types for Service Desk application
 */

// Enums as string literal unions
export type TicketPriority = 'Critical' | 'High' | 'Medium' | 'Low';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';
export type TicketCategory = 'Infrastructure' | 'Network' | 'Software' | 'Hardware' | 'Onboarding' | 'Facilities' | 'Email / Comms';
export type EmployeeAvailability = 'Available' | 'Busy' | 'On leave' | 'Unavailable';
export type ActivityType = 'Created' | 'Assigned' | 'Status Change' | 'Comment' | 'Note' | 'Accepted';

// Employee types
export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  specialization: string;
  skills: string[];
  availability: EmployeeAvailability;
  leave_start: string | null;
  leave_end: string | null;
  join_date: string;
  created_at: string;
}

export interface EmployeeWithStats extends Employee {
  active_tickets: number;
  critical_tickets: number;
  resolved_this_month: number;
  avg_resolve_time: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  role: string;
  specialization: string;
  skills: string[];
  availability?: EmployeeAvailability;
}

export interface EmployeeListResponse {
  employees: EmployeeWithStats[];
  total: number;
  available_count: number;
  busy_count: number;
  on_leave_count: number;
  avg_tickets_per_person: number;
  team_avg_resolve_time: number;
}

// Activity types
export interface Activity {
  id: string;
  ticket_id: string;
  user_id: string;
  user_name: string;
  action_type: ActivityType;
  details: string;
  created_at: string;
}

// Ticket types
export interface Ticket {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  reporter_name: string;
  reporter_email: string | null;
  assignee_id: string | null;
  assignee_name: string | null;
  affected_service: string | null;
  location: string | null;
  sla_response_deadline: string;
  sla_resolution_deadline: string;
  sla_override: boolean;
  sla_override_deadline: string | null;
  created_at: string;
  updated_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
}

export interface TicketWithDetails extends Ticket {
  activities: Activity[];
  time_ago: string;
  sla_status: string;
  sla_time_left: string;
}

export interface TicketCreate {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  reporter_name: string;
  reporter_email?: string;
  affected_service?: string;
  location?: string;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
  status?: TicketStatus;
  assignee_id?: string;
  sla_override_deadline?: string;
}

export interface RequestsListResponse {
  tickets: TicketWithDetails[];
  total: number;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  critical_count: number;
  sla_breached_count: number;
}

// Dashboard types
export interface DashboardSummary {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time: number;
  last_updated: string;
}

export interface TicketsByPriority {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface CategoryCount {
  category: string;
  count: number;
  icon: string;
}

export interface EmployeeWorkload {
  employee_id: string;
  employee_name: string;
  initials: string;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
  status: EmployeeAvailability;
}

export interface SLAHealth {
  within_sla: number;
  within_sla_percent: number;
  at_risk: number;
  at_risk_percent: number;
  breached: number;
  breached_percent: number;
}

export interface BreachedTicket {
  id: string;
  ticket_number: string;
  title: string;
  assignee_name: string | null;
  overdue_duration: string;
}

// Reports types
export interface MonthlyReport {
  month: string;
  year: number;
  total_tickets: number;
  resolved: number;
  sla_met_percent: number;
  avg_resolve_time: number;
  reopened: number;
  csat_score: number;
}

export interface DailyTicketVolume {
  date: string;
  count: number;
  is_spike: boolean;
}

export interface CategoryBreakdown {
  category: string;
  count: number;
}

export interface EmployeePerformance {
  employee_id: string;
  employee_name: string;
  initials: string;
  avatar_color: string;
  resolved: number;
  sla_percent: number;
  avg_time: number;
  is_on_leave: boolean;
}

export interface WeeklyResolutionTime {
  week: string;
  avg_time: number;
}

export interface SLAComplianceByPriority {
  priority: TicketPriority;
  target: string;
  actual: string;
  is_met: boolean;
}

// Note types
export interface Note {
  id: string;
  ticket_id: string;
  user_id: string;
  user_name: string;
  content: string;
  created_at: string;
}

export interface NoteCreate {
  content: string;
}
