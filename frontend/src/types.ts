/* TypeScript types for ServiceDesk API */

export type Priority = "critical" | "high" | "medium" | "low";
export type Status = "open" | "in_progress" | "resolved" | "closed";
export type Category =
  | "Infrastructure"
  | "Email / Comms"
  | "Network"
  | "Hardware"
  | "Onboarding"
  | "Software"
  | "Facilities";
export type Availability = "available" | "busy" | "on_leave" | "unavailable";
export type EmployeeRole =
  | "junior_engineer"
  | "mid_engineer"
  | "senior_engineer"
  | "admin";
export type ActionType =
  | "created"
  | "assigned"
  | "status_changed"
  | "comment_added"
  | "note_added"
  | "priority_changed"
  | "resolved"
  | "closed"
  | "reopened";

export interface Employee {
  id: string;
  email: string;
  name: string;
  role: EmployeeRole;
  specialization: string;
  skills: string[];
  availability: Availability;
  leave_start: string | null;
  leave_end: string | null;
  join_date: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeWithMetrics extends Employee {
  active_tickets: number;
  critical_tickets: number;
  resolved_this_month: number;
  avg_resolve_time_hours: number;
  sla_compliance_percent: number;
}

export interface Request {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  reporter_id: string;
  reporter_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  status: Status;
  affected_service: string | null;
  location: string | null;
  contact_email: string | null;
  sla_deadline: string;
  sla_response_deadline: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface RequestCreate {
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  reporter_id: string;
  affected_service?: string | null;
  location?: string | null;
  contact_email?: string | null;
}

export interface RequestUpdate {
  title?: string;
  description?: string;
  category?: Category;
  priority?: Priority;
  status?: Status;
  affected_service?: string | null;
  location?: string | null;
  contact_email?: string | null;
}

export interface RequestListResponse {
  items: Request[];
  total: number;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  closed_count: number;
  sla_breached_count: number;
  critical_count: number;
}

export interface ActivityLog {
  id: string;
  request_id: string;
  actor_id: string;
  actor_name: string;
  action_type: ActionType;
  description: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface InternalNote {
  id: string;
  request_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface InternalNoteCreate {
  content: string;
}

export interface AssignRequest {
  assignee_id: string;
  due_date_override?: string | null;
}

export interface StatusUpdateRequest {
  status: Status;
}

export interface DashboardSummary {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time_hours: number;
  last_updated: string;
}

export interface SLAHealth {
  within_sla_percent: number;
  at_risk_percent: number;
  breached_percent: number;
  within_sla_count: number;
  at_risk_count: number;
  breached_count: number;
}

export interface BreachedTicket {
  id: string;
  ticket_id: string;
  title: string;
  assignee_name: string | null;
  overdue_hours: number;
}

export interface EmployeeWorkload {
  employee_id: string;
  employee_name: string;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
  availability: Availability;
}

export interface CategoryCount {
  category: Category;
  count: number;
}

export interface PriorityCount {
  priority: Priority;
  count: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  sla_health: SLAHealth;
  breached_tickets: BreachedTicket[];
  employee_workload: EmployeeWorkload[];
  tickets_by_category: CategoryCount[];
  tickets_by_priority: PriorityCount[];
}

export interface MonthlyReport {
  month: string;
  year: number;
  total_tickets: number;
  resolved_tickets: number;
  sla_met_percent: number;
  avg_resolve_time_hours: number;
  reopened_count: number;
  csat_score: number;
  daily_volume: { date: string; count: number }[];
  tickets_by_category: CategoryCount[];
}

export interface EmployeePerformance {
  employee_id: string;
  employee_name: string;
  resolved_count: number;
  sla_percent: number;
  avg_resolve_time_hours: number;
}

export interface SLACompliance {
  priority: Priority;
  target_hours: number;
  actual_avg_hours: number;
  compliance_percent: number;
}

export interface ReportData {
  monthly_report: MonthlyReport;
  employee_performance: EmployeePerformance[];
  sla_compliance: SLACompliance[];
  previous_period_comparison: number | null;
}
