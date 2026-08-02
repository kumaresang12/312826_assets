/**
 * TypeScript interfaces for AIRE Worklist API
 */

// Enums
export type PriorityLevel = "Critical" | "High" | "Medium" | "Low";
export type TicketStatus = "Open" | "In Progress" | "Resolved" | "Closed";
export type AvailabilityStatus = "Available" | "Busy" | "On leave" | "Unavailable";
export type EmployeeLevel = "Junior" | "Mid" | "Senior";
export type ActivityType = "assignment" | "status_change" | "note_added" | "comment" | "created";

// Category
export interface Category {
  id: string;
  name: string;
  icon: string | null;
}

// Priority
export interface Priority {
  id: string;
  name: PriorityLevel;
  response_target: number;
  resolution_target: number;
  color: string;
}

// Employee role
export interface EmployeeRole {
  level: EmployeeLevel;
  title: string;
  specialty: string;
}

// Employee
export interface Employee {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatar_color: string;
  role: EmployeeRole;
  skills: string[];
  availability: AvailabilityStatus;
  leave_start: string | null;
  leave_end: string | null;
  join_date: string;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  initials: string;
  avatar_color?: string;
  role: EmployeeRole;
  skills?: string[];
  availability?: AvailabilityStatus;
  leave_start?: string | null;
  leave_end?: string | null;
}

export interface EmployeeUpdate {
  name?: string;
  email?: string;
  role?: EmployeeRole;
  skills?: string[];
  availability?: AvailabilityStatus;
  leave_start?: string | null;
  leave_end?: string | null;
}

// Employee with stats
export interface EmployeeWithStats extends Employee {
  active_tickets: number;
  critical_count: number;
  resolved_this_month: number;
  avg_resolve_time: number;
}

// Employee workload
export interface EmployeeWorkload {
  employee_id: string;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
  avg_resolve_time: number;
  critical_count: number;
}

// Ticket
export interface Ticket {
  id: string;
  title: string;
  description: string;
  category_id: string;
  priority: PriorityLevel;
  status: TicketStatus;
  assignee_id: string | null;
  reported_by_name: string;
  reported_by_email: string | null;
  affected_service: string | null;
  location: string | null;
  created_at: string;
  updated_at: string;
  sla_deadline: string;
  sla_due_override: string | null;
}

export interface TicketCreate {
  title: string;
  description: string;
  category_id: string;
  priority: PriorityLevel;
  reported_by_name: string;
  reported_by_email?: string | null;
  affected_service?: string | null;
  location?: string | null;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  status?: TicketStatus;
  assignee_id?: string | null;
  priority?: PriorityLevel;
  sla_due_override?: string | null;
}

// Ticket with details
export interface TicketWithDetails extends Ticket {
  category_name: string;
  assignee_name: string | null;
  assignee_initials: string | null;
  assignee_avatar_color: string | null;
  sla_status: string;
  sla_at_risk: boolean;
}

// Activity
export interface Activity {
  id: string;
  ticket_id: string;
  type: ActivityType;
  description: string;
  actor_id: string | null;
  actor_name: string;
  timestamp: string;
}

export interface NoteCreate {
  content: string;
  actor_id?: string | null;
  actor_name: string;
}

// Dashboard
export interface DashboardSummary {
  total_tickets: number;
  open_count: number;
  in_progress_count: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time: number;
  last_updated: string;
}

export interface SLAHealth {
  within_sla_percent: number;
  at_risk_percent: number;
  breached_percent: number;
}

export interface BreachedTicket {
  ticket_id: string;
  title: string;
  assignee_name: string | null;
  overdue_hours: number;
}

// Reports
export interface CategoryCount {
  category_id: string;
  category_name: string;
  count: number;
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface EmployeePerformance {
  employee_id: string;
  employee_name: string;
  employee_initials: string;
  resolved: number;
  sla_percent: number;
  avg_time: number;
}

export interface SLACompliance {
  priority: PriorityLevel;
  target: string;
  actual: string;
  met: boolean;
}

export interface WeeklyTrend {
  week: string;
  value: number;
}

export interface MonthlyReport {
  period: string;
  total_tickets: number;
  resolved: number;
  sla_met_percent: number;
  avg_resolve_time: number;
  reopened: number;
  csat_score: number;
  tickets_by_category: CategoryCount[];
  tickets_by_day: DailyCount[];
  employee_performance: EmployeePerformance[];
  sla_by_priority: SLACompliance[];
  weekly_resolution_trend: WeeklyTrend[];
}
