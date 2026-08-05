/**
 * TypeScript types for Worklist UI API
 */

// Enums as string literal unions
export type TicketPriority = "Critical" | "High" | "Medium" | "Low";
export type TicketStatus = "Open" | "In Progress" | "Resolved";
export type EmployeeAvailability = "Available" | "Busy" | "Unavailable" | "On Leave";
export type EmployeeRoleLevel = "Junior" | "Mid" | "Senior";
export type TaskStatus =
  | "Review"
  | "Completed"
  | "Input Required"
  | "Approval"
  | "Implementation Review"
  | "Performance Testing"
  | "Security Patching";
export type ActivityType = "Assignment" | "Status Change" | "Comment" | "Note";

// Category
export interface Category {
  id: string;
  name: string;
  icon: string;
}

// Employee
export interface Employee {
  id: string;
  name: string;
  initials: string;
  email: string;
  department: string;
  role_level: EmployeeRoleLevel;
  availability_status: EmployeeAvailability;
  leave_return_date: string | null;
  avg_resolve_time_hrs: number;
  active_ticket_count: number;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
}

// Ticket Activity
export interface TicketActivity {
  id: string;
  ticket_id: string;
  actor_name: string;
  activity_type: ActivityType;
  description: string;
  is_internal: boolean;
  created_at: string;
}

// Ticket
export interface Ticket {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  category_id: string;
  category_name: string | null;
  reporter_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  created_at: string;
  sla_response_deadline: string;
  sla_resolve_deadline: string;
  due_date_override: string | null;
  affected_services: string[];
  location: string;
  resolved_at: string | null;
  activities: TicketActivity[];
}

export interface TicketUpdate {
  status?: TicketStatus;
  assignee_id?: string;
  due_date_override?: string;
}

export interface TicketAssignment {
  employee_id: string;
  due_date_override?: string;
  internal_note?: string;
}

// Task
export interface Task {
  id: string;
  client_id: string;
  client_name: string | null;
  project_id: string;
  project_name: string | null;
  step_name: string;
  task_name: string;
  assignee_id: string;
  status: TaskStatus;
  created_at: string;
  completed_at: string | null;
}

export interface TaskUpdate {
  status: TaskStatus;
}

// Client & Project
export interface Client {
  id: string;
  name: string;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
}

// Dashboard types
export interface DashboardMetrics {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time_hrs: number;
  within_sla_pct: number;
  at_risk_pct: number;
  breached_pct: number;
  last_updated: string;
}

export interface TicketsByPriority {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface CategoryCount {
  category_id: string;
  category_name: string;
  icon: string;
  count: number;
}

export interface BreachedTicket {
  id: string;
  title: string;
  assignee_name: string | null;
  overdue_hours: number;
}

export interface SLAHealth {
  within_sla_pct: number;
  at_risk_pct: number;
  breached_pct: number;
}

export interface DashboardData {
  metrics: DashboardMetrics;
  tickets_by_priority: TicketsByPriority;
  categories: CategoryCount[];
  breached_tickets: BreachedTicket[];
  sla_health: SLAHealth;
}

// Report types
export interface EmployeePerformance {
  employee_id: string;
  employee_name: string;
  resolved_count: number;
  sla_percentage: number;
  avg_resolution_time_hrs: number;
}

export interface SLAComplianceByPriority {
  priority: string;
  target_pct: number;
  actual_pct: number;
}

export interface DailyTicketVolume {
  date: string;
  count: number;
  is_spike: boolean;
}

export interface WeeklyResolutionTime {
  week: string;
  avg_time_hrs: number;
  prev_period_hrs: number;
}

export interface MonthlyReport {
  month: string;
  total_tickets: number;
  resolved_count: number;
  sla_met_pct: number;
  avg_resolve_time_hrs: number;
  reopened_count: number;
  csat_score: number;
  daily_volume: DailyTicketVolume[];
  tickets_by_category: CategoryCount[];
  employee_performance: EmployeePerformance[];
  weekly_resolution_times: WeeklyResolutionTime[];
  sla_compliance_by_priority: SLAComplianceByPriority[];
  overall_sla_compliance_pct: number;
}

// Worklist response
export interface WorklistResponse {
  tasks: Task[];
  total: number;
  page: number;
  per_page: number;
}

// Health check
export interface HealthCheck {
  status: string;
  timestamp: string;
}
