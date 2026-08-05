/**
 * TypeScript types for AIRE Worklist Dashboard
 */

// Enums
export type TicketStatus = "Open" | "In Progress" | "Resolved" | "Closed";
export type PriorityLevel = "Critical" | "High" | "Medium" | "Low";
export type EmployeeStatus = "Available" | "Busy" | "On Leave" | "Unavailable";
export type EmployeeLevel = "Junior" | "Mid" | "Senior";
export type ActivityType = "assignment" | "status_change" | "comment" | "note" | "created";

// Category
export interface Category {
  id: string;
  name: string;
  icon: string;
  is_active: boolean;
}

// Priority
export interface Priority {
  id: string;
  name: string;
  level: number;
  response_hours: number;
  resolution_hours: number;
  color: string;
}

// User
export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  avatar_url?: string | null;
}

// Employee
export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  level: EmployeeLevel;
  specialty: string;
  skills: string[];
  status: EmployeeStatus;
  leave_start?: string | null;
  leave_end?: string | null;
  joined_at: string;
  avatar_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  role: string;
  level?: EmployeeLevel;
  specialty: string;
  skills?: string[];
  status?: EmployeeStatus;
  leave_start?: string | null;
  leave_end?: string | null;
  joined_at?: string | null;
}

export interface EmployeeUpdate {
  name?: string;
  email?: string;
  role?: string;
  level?: EmployeeLevel;
  specialty?: string;
  skills?: string[];
  status?: EmployeeStatus;
  leave_start?: string | null;
  leave_end?: string | null;
}

// Activity
export interface Activity {
  id: string;
  ticket_id: string;
  actor_id: string;
  actor_name: string;
  type: ActivityType;
  content: string;
  metadata?: Record<string, unknown> | null;
  is_internal: boolean;
  created_at: string;
}

// Ticket
export interface Ticket {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  reporter_id: string;
  reporter_name: string;
  reporter_email: string;
  assignee_id?: string | null;
  assignee_name?: string | null;
  category_id: string;
  category_name: string;
  priority_id: string;
  priority_name: string;
  priority_level: number;
  status: TicketStatus;
  affected_service?: string | null;
  location?: string | null;
  contact_email?: string | null;
  sla_response_at: string;
  sla_resolution_at: string;
  sla_override_at?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketCreate {
  title: string;
  description: string;
  reporter_id: string;
  category_id: string;
  priority_id: string;
  affected_service?: string;
  location?: string;
  contact_email?: string;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  assignee_id?: string | null;
  category_id?: string;
  priority_id?: string;
  status?: TicketStatus;
  affected_service?: string;
  location?: string;
  sla_override_at?: string | null;
}

export interface TicketAssign {
  employee_id: string;
  sla_override_at?: string | null;
}

// Dashboard
export interface DashboardMetrics {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time_hours: number;
  last_updated: string;
}

export interface TicketsByStatus {
  status: TicketStatus;
  count: number;
  tickets: Ticket[];
}

export interface TicketsByPriority {
  priority: string;
  count: number;
  color: string;
}

export interface TopCategory {
  category_id: string;
  category_name: string;
  icon: string;
  count: number;
}

export interface EmployeeWorkload {
  employee_id: string;
  employee_name: string;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  status: EmployeeStatus;
}

export interface SLAHealth {
  within_sla_count: number;
  within_sla_percent: number;
  at_risk_count: number;
  at_risk_percent: number;
  breached_count: number;
  breached_percent: number;
}

export interface BreachedTicket {
  ticket_id: string;
  ticket_display_id: string;
  title: string;
  assignee_name?: string | null;
  overdue_hours: number;
}

// Reports
export interface MonthlyReport {
  month: number;
  year: number;
  total_tickets: number;
  resolved_tickets: number;
  sla_met_percent: number;
  avg_resolve_time_hours: number;
  reopened_count: number;
  csat_score: number;
}

export interface TicketVolume {
  date: string;
  count: number;
  spike: boolean;
}

export interface TicketsByCategory {
  category_name: string;
  count: number;
  icon: string;
}

export interface EmployeePerformance {
  employee_id: string;
  employee_name: string;
  resolved_count: number;
  sla_met_percent: number;
  avg_resolve_time_hours: number;
}

export interface SLACompliance {
  priority: string;
  target_hours: number;
  actual_hours: number;
  compliance_percent: number;
}

// Attachment
export interface Attachment {
  id: string;
  ticket_id: string;
  filename: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  uploaded_by: string;
  created_at: string;
}

// Status lookup
export interface StatusOption {
  value: TicketStatus;
  label: string;
}

// Employee stats
export interface EmployeeStats {
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  avg_resolve_time_hours: number;
}
