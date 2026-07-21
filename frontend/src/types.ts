/**
 * TypeScript types for Service Desk Application
 */

// Enums as string literal unions
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';
export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';
export type AvailabilityStatus = 'Available' | 'Busy' | 'On Leave' | 'Unavailable';
export type EmployeeLevel = 'Junior' | 'Mid' | 'Senior';
export type ActivityType = 'Created' | 'Assigned' | 'Status Changed' | 'Note Added' | 'Updated';

// Category
export interface Category {
  id: string;
  name: string;
  icon: string;
  sla_response_hours: number;
  sla_resolution_hours: number;
}

// Employee
export interface Employee {
  id: string;
  employee_code: string;
  full_name: string;
  email: string;
  role: string;
  level: EmployeeLevel;
  department: string;
  skills: string[];
  availability_status: AvailabilityStatus;
  leave_start_date: string | null;
  leave_end_date: string | null;
  joined_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmployeeWithStats extends Employee {
  active_tickets: number;
  critical_tickets: number;
  resolved_this_month: number;
  avg_resolve_time_hours: number;
}

export interface EmployeeCreate {
  full_name: string;
  email: string;
  role: string;
  level: EmployeeLevel;
  department: string;
  skills: string[];
  joined_at: string;
}

export interface EmployeeUpdate {
  full_name?: string;
  email?: string;
  role?: string;
  level?: EmployeeLevel;
  department?: string;
  skills?: string[];
  availability_status?: AvailabilityStatus;
  leave_start_date?: string | null;
  leave_end_date?: string | null;
}

// Ticket
export interface Ticket {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  category_id: string;
  priority: Priority;
  status: TicketStatus;
  reporter_name: string;
  reporter_email: string | null;
  assignee_id: string | null;
  affected_service: string | null;
  location: string | null;
  sla_response_due: string;
  sla_resolution_due: string;
  sla_response_met: boolean | null;
  sla_resolution_met: boolean | null;
  resolved_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketWithDetails extends Ticket {
  category_name: string;
  assignee_name: string | null;
  assignee_code: string | null;
}

export interface TicketCreate {
  title: string;
  description: string;
  category_id: string;
  priority: Priority;
  reporter_name: string;
  reporter_email?: string;
  affected_service?: string;
  location?: string;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  category_id?: string;
  priority?: Priority;
  affected_service?: string;
  location?: string;
}

export interface TicketStatusUpdate {
  status: TicketStatus;
}

export interface TicketAssignment {
  assignee_id: string | null;
  sla_override_date?: string;
}

// Activity Log
export interface ActivityLog {
  id: string;
  ticket_id: string;
  user_name: string;
  action_type: ActivityType;
  old_value: string | null;
  new_value: string | null;
  note: string | null;
  is_internal: boolean;
  created_at: string;
}

export interface ActivityLogCreate {
  note: string;
  is_internal: boolean;
}

// Dashboard
export interface DashboardSummary {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time_hours: number;
  last_updated: string;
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

export interface CategoryTicketCount {
  category_id: string;
  category_name: string;
  icon: string;
  count: number;
}

export interface EmployeeWorkload {
  employee_id: string;
  employee_name: string;
  employee_code: string;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  status: AvailabilityStatus;
}

export interface SLAHealth {
  within_sla_percent: number;
  at_risk_percent: number;
  breached_percent: number;
}

export interface BreachedTicket {
  ticket_id: string;
  ticket_number: string;
  title: string;
  assignee_name: string | null;
  overdue_hours: number;
}

// Reports
export interface MonthlyReport {
  month: string;
  total_tickets: number;
  resolved: number;
  sla_met_percent: number;
  avg_resolve_time_hours: number;
  reopened: number;
  csat_score: number;
}

export interface DailyVolume {
  date: string;
  count: number;
}

export interface CategoryBreakdown {
  category_name: string;
  count: number;
}

export interface EmployeePerformance {
  employee_id: string;
  employee_name: string;
  employee_code: string;
  resolved_count: number;
  sla_percent: number;
  avg_time_hours: number;
}

export interface WeeklyResolveTime {
  week: string;
  avg_hours: number;
}

export interface SLAComplianceByPriority {
  priority: Priority;
  target_hours: number;
  actual_hours: number;
}

export interface ReportData {
  summary: MonthlyReport;
  daily_volume: DailyVolume[];
  categories: CategoryBreakdown[];
  employee_performance: EmployeePerformance[];
  weekly_resolve_time: WeeklyResolveTime[];
  sla_compliance: SLAComplianceByPriority[];
  overall_sla_compliance: number;
  csat_score: number;
  improvement_vs_last_month: number;
}
