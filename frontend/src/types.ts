/** Type definitions for AIRE-Worklist */

// Enums
export type Priority = "Critical" | "High" | "Medium" | "Low";
export type Status = "Open" | "In Progress" | "Resolved" | "Closed";
export type Availability = "Available" | "Busy" | "On Leave" | "Unavailable";
export type Category =
  | "Infrastructure"
  | "Network"
  | "Software"
  | "Hardware"
  | "Onboarding"
  | "Facilities"
  | "Email / Comms";
export type ActivityType =
  | "created"
  | "assigned"
  | "status_changed"
  | "note_added"
  | "comment_added"
  | "sla_override"
  | "attachment_added";
export type TaskStatus =
  | "Mark as Completed"
  | "Completed"
  | "Input Required"
  | "In Progress"
  | "Pending"
  | "Review"
  | "Approval";

// Reporter
export interface Reporter {
  name: string;
  email?: string | null;
}

// Activity
export interface Activity {
  id: string;
  case_id: string;
  type: ActivityType;
  description: string;
  performed_by: string;
  timestamp: string;
  metadata?: Record<string, unknown> | null;
}

// Employee
export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  skills: string[];
  joined_date: string;
  availability: Availability;
  leave_start?: string | null;
  leave_end?: string | null;
  active_tickets: number;
  critical_tickets: number;
  resolved_count: number;
  avg_resolve_time: number;
  avatar_color: string;
}

// Case
export interface Case {
  id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  status: Status;
  reported_by: Reporter;
  assignee_id?: string | null;
  assignee?: Employee | null;
  affected_service?: string | null;
  location?: string | null;
  contact_email?: string | null;
  created_at: string;
  updated_at: string;
  sla_deadline: string;
  sla_response_deadline: string;
  sla_override?: string | null;
  sla_remaining?: string;
  activities: Activity[];
}

export interface CaseCreate {
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  reported_by: Reporter;
  affected_service?: string;
  location?: string;
  contact_email?: string;
}

export interface CaseUpdate {
  title?: string;
  description?: string;
  category?: Category;
  priority?: Priority;
  status?: Status;
  assignee_id?: string;
  sla_override?: string;
  internal_note?: string;
}

export interface AssignRequest {
  employee_id: string;
  sla_override?: string | null;
}

// Case list response
export interface CaseListResponse {
  items: Case[];
  total: number;
  stats: {
    total: number;
    open: number;
    in_progress: number;
    resolved: number;
    critical: number;
    sla_breached: number;
  };
}

// Employee list response
export interface EmployeeListResponse {
  items: Employee[];
  total: number;
  stats: {
    total: number;
    available: number;
    busy: number;
    on_leave: number;
    avg_tickets_per_person: number;
    team_avg_resolve: number;
  };
}

// Dashboard types
export interface DashboardMetrics {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time: number;
}

export interface StatusBoard {
  distribution: {
    open: number;
    in_progress: number;
    resolved: number;
  };
  open_cases: Case[];
  in_progress_cases: Case[];
  resolved_cases: Case[];
}

export interface PriorityDistribution {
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
  employee: Employee;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
}

export interface SLAHealth {
  within_sla_percent: number;
  at_risk_percent: number;
  breached_percent: number;
  breached_cases: BreachedCase[];
}

export interface BreachedCase {
  id: string;
  title: string;
  assignee_name: string | null;
  hours_overdue: number;
}

// Reports types
export interface MonthlyMetrics {
  total_tickets: number;
  resolved: number;
  sla_met_percent: number;
  avg_resolve_time: number;
  reopened: number;
  csat_score: number;
}

export interface DailyVolume {
  day: number;
  count: number;
  is_spike: boolean;
}

export interface CategoryVolume {
  category: string;
  count: number;
  color: string;
}

export interface EmployeePerformance {
  employee: Employee;
  resolved: number;
  sla_percent: number;
  avg_time: number;
}

export interface SLACompliance {
  priority: string;
  target_hours: number;
  actual_hours: number;
}

export interface WeeklyResolveTime {
  week: string;
  hours: number;
}

export interface MonthlyReport {
  month: string;
  metrics: MonthlyMetrics;
  daily_volume: DailyVolume[];
  category_volume: CategoryVolume[];
  employee_performance: EmployeePerformance[];
  sla_compliance: SLACompliance[];
  weekly_resolve_time: WeeklyResolveTime[];
}

// Worklist types
export interface WorklistTask {
  id: string;
  client: string;
  project: string;
  step: string;
  task_name: string;
  status: TaskStatus;
  assigned_to: string;
  due_date?: string | null;
}

export interface WorklistResponse {
  items: WorklistTask[];
  total: number;
  clients: string[];
  projects: string[];
}

// Filters
export interface WorklistFilters {
  clients: string[];
  projects: string[];
  statuses: TaskStatus[];
}
