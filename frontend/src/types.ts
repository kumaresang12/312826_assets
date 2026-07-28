/**
 * TypeScript types for ServiceDesk API
 */

// Enums as string literal unions
export type Priority = 'critical' | 'high' | 'medium' | 'low';
export type Status = 'open' | 'in_progress' | 'resolved' | 'closed';
export type Category = 'infrastructure' | 'email_comms' | 'network' | 'hardware' | 'onboarding' | 'software' | 'facilities';
export type Availability = 'available' | 'busy' | 'on_leave' | 'unavailable';
export type EmployeeRole = 'junior_engineer' | 'mid_engineer' | 'senior_engineer' | 'admin';
export type ActionType = 'created' | 'assigned' | 'status_changed' | 'comment_added' | 'note_added' | 'reassigned' | 'resolved' | 'closed';

// Employee types
export interface Employee {
  id: string;
  name: string;
  email: string;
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
  sla_percentage: number;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  role: EmployeeRole;
  specialization: string;
  skills: string[];
  availability?: Availability;
  leave_start?: string | null;
  leave_end?: string | null;
  join_date: string;
}

export interface EmployeeUpdate {
  name?: string;
  email?: string;
  role?: EmployeeRole;
  specialization?: string;
  skills?: string[];
  availability?: Availability;
  leave_start?: string | null;
  leave_end?: string | null;
}

// Activity Log
export interface ActivityLog {
  id: string;
  request_id: string;
  actor_id: string | null;
  actor_name: string;
  action_type: ActionType;
  description: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

// Internal Note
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

// Request types
export interface Request {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  status: Status;
  reporter_id: string;
  reporter_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  affected_service: string | null;
  location: string | null;
  contact_email: string | null;
  sla_deadline: string;
  sla_response_deadline: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface RequestWithActivity extends Request {
  activities: ActivityLog[];
  internal_notes: InternalNote[];
}

export interface RequestCreate {
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  reporter_name: string;
  affected_service?: string | null;
  location?: string | null;
  contact_email?: string | null;
}

export interface RequestUpdate {
  title?: string;
  description?: string;
  category?: Category;
  priority?: Priority;
  affected_service?: string | null;
  location?: string | null;
  contact_email?: string | null;
}

export interface RequestAssign {
  assignee_id: string;
  due_date_override?: string | null;
}

export interface RequestStatusUpdate {
  status: Status;
}

// Dashboard types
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
}

export interface BreachedTicket {
  id: string;
  ticket_id: string;
  title: string;
  assignee_name: string | null;
  overdue_hours: number;
}

export interface TicketsByStatus {
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
}

export interface TicketsByPriority {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface CategoryCount {
  category: Category;
  count: number;
  label: string;
}

export interface EmployeeWorkload {
  id: string;
  name: string;
  initials: string;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
  status: Availability;
}

export interface DashboardData {
  summary: DashboardSummary;
  tickets_by_status: TicketsByStatus;
  tickets_by_priority: TicketsByPriority;
  top_categories: CategoryCount[];
  employee_workload: EmployeeWorkload[];
  sla_health: SLAHealth;
  breached_tickets: BreachedTicket[];
}

// Reports types
export interface MonthlyReport {
  month: string;
  year: number;
  total_tickets: number;
  resolved: number;
  sla_met_percent: number;
  avg_resolve_time_hours: number;
  reopened: number;
  csat_score: number;
}

export interface DailyTicketVolume {
  day: number;
  count: number;
  has_spike: boolean;
}

export interface CategoryBreakdown {
  category: Category;
  label: string;
  count: number;
}

export interface EmployeePerformance {
  id: string;
  name: string;
  initials: string;
  resolved: number;
  sla_percent: number;
  avg_time_hours: number;
}

export interface WeeklyResolutionTime {
  week: string;
  avg_hours: number;
}

export interface SLAComplianceByPriority {
  priority: Priority;
  target_hours: number;
  actual_hours: number;
  is_met: boolean;
}

export interface ReportData {
  monthly_summary: MonthlyReport;
  daily_volume: DailyTicketVolume[];
  category_breakdown: CategoryBreakdown[];
  employee_performance: EmployeePerformance[];
  weekly_resolution: WeeklyResolutionTime[];
  sla_compliance: SLAComplianceByPriority[];
  overall_sla_percent: number;
  csat_score: number;
  comparison_improvement: number | null;
}

// API filter types
export interface RequestFilters {
  status?: Status;
  priority?: Priority;
  category?: Category;
  assignee_id?: string;
  search?: string;
}

// Helper constants
export const CATEGORY_LABELS: Record<Category, string> = {
  infrastructure: 'Infrastructure',
  email_comms: 'Email / Comms',
  network: 'Network',
  hardware: 'Hardware',
  onboarding: 'Onboarding',
  software: 'Software',
  facilities: 'Facilities',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const STATUS_LABELS: Record<Status, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const ROLE_LABELS: Record<EmployeeRole, string> = {
  junior_engineer: 'Junior Engineer',
  mid_engineer: 'Mid Engineer',
  senior_engineer: 'Senior Engineer',
  admin: 'Admin',
};

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  available: 'Available',
  busy: 'Busy',
  on_leave: 'On leave',
  unavailable: 'Unavailable',
};

// SLA config
export const SLA_CONFIG: Record<Priority, { response: number; resolution: number }> = {
  critical: { response: 4, resolution: 8 },
  high: { response: 8, resolution: 24 },
  medium: { response: 24, resolution: 72 },
  low: { response: 72, resolution: 168 },
};
