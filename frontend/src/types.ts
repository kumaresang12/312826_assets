// =============================================================================
// Enums as string literal unions
// =============================================================================

export type ProjectStatus = "On track" | "At risk" | "Planning" | "Overdue";
export type UserRole = "Admin" | "Member";
export type UserStatus = "Active" | "Pending";
export type TaskStatus = "Review" | "Approval" | "Input Required" | "Completed";
export type TicketPriority = "Critical" | "High" | "Medium" | "Low";
export type TicketStatus = "Open" | "In Progress" | "Resolved";
export type EmployeeAvailability = "Available" | "Busy" | "Unavailable" | "On leave";

// =============================================================================
// Project Types
// =============================================================================

export interface ProjectMember {
  id: string;
  name: string;
  initials: string;
  color: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  members: ProjectMember[];
  total_tasks: number;
  completed_tasks: number;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface ProjectsSummary {
  total: number;
  on_track: number;
  at_risk: number;
  planning: number;
  overdue: number;
  total_tasks: number;
}

// =============================================================================
// User Types
// =============================================================================

export interface AssignedProject {
  id: string;
  name: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  initials: string;
  avatar_color: string;
  assigned_projects: AssignedProject[];
  task_count: number;
  joined_at: string;
}

export interface UserCreate {
  name: string;
  email: string;
  role?: UserRole;
  avatar_color?: string;
}

export interface UserUpdate {
  name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar_color?: string;
}

export interface UsersSummary {
  total: number;
  admins: number;
  members: number;
  pending: number;
  total_tasks: number;
}

// =============================================================================
// Client Types
// =============================================================================

export interface Client {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
}

// =============================================================================
// Step Types
// =============================================================================

export interface Step {
  id: string;
  name: string;
  project_id: string;
  task_count: number;
}

// =============================================================================
// Task Types
// =============================================================================

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  project_id: string;
  step_id: string;
  client_id: string;
  assignee_id: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  project_id: string;
  step_id: string;
  client_id: string;
  assignee_id?: string | null;
  due_date?: string | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  assignee_id?: string | null;
  due_date?: string | null;
}

// =============================================================================
// Employee Types
// =============================================================================

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  initials: string;
  avatar_color: string;
  skills: string[];
  availability: EmployeeAvailability;
  leave_return_date: string | null;
  active_tickets: number;
  resolved_tickets: number;
  avg_resolve_time: number;
  joined_at: string;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  role?: string;
  skills?: string[];
  availability?: EmployeeAvailability;
  leave_return_date?: string | null;
}

export interface EmployeeUpdate {
  name?: string;
  email?: string;
  role?: string;
  skills?: string[];
  availability?: EmployeeAvailability;
  leave_return_date?: string | null;
}

export interface EmployeesSummary {
  total: number;
  available: number;
  busy: number;
  on_leave: number;
  avg_tickets_per_person: number;
  team_avg_resolve_time: number;
}

// =============================================================================
// Ticket Types
// =============================================================================

export interface TicketActivity {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
  details: string | null;
}

export interface Ticket {
  id: string;
  ticket_number: string;
  title: string;
  description: string | null;
  priority: TicketPriority;
  status: TicketStatus;
  category: string;
  reporter: string;
  affected_services: string[];
  location: string | null;
  assignee_id: string | null;
  sla_response_deadline: string | null;
  sla_resolution_deadline: string | null;
  due_date: string | null;
  activities: TicketActivity[];
  created_at: string;
  updated_at: string;
}

export interface TicketCreate {
  title: string;
  description?: string | null;
  priority?: TicketPriority;
  status?: TicketStatus;
  category?: string;
  reporter: string;
  affected_services?: string[];
  location?: string | null;
}

export interface TicketUpdate {
  title?: string;
  description?: string | null;
  priority?: TicketPriority;
  status?: TicketStatus;
  category?: string;
  assignee_id?: string | null;
  due_date?: string | null;
}

// =============================================================================
// Dashboard Types
// =============================================================================

export interface DashboardMetrics {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time: number;
  last_updated: string;
}

export interface TicketsByStatus {
  open: number;
  in_progress: number;
  resolved: number;
}

export interface TicketsByPriority {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface TopCategory {
  name: string;
  count: number;
  icon: string;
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
  overdue_duration: string;
}

export interface EmployeeWorkload {
  id: string;
  name: string;
  open: number;
  in_progress: number;
  resolved: number;
  status: EmployeeAvailability;
}

// =============================================================================
// Worklist Types
// =============================================================================

export interface WorklistTask {
  id: string;
  title: string;
  status: TaskStatus;
}

export interface WorklistStep {
  id: string;
  name: string;
  tasks: WorklistTask[];
}

export interface WorklistProject {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  steps: WorklistStep[];
}

export interface WorklistClient {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: WorklistProject[];
}

export interface WorklistResponse {
  clients: WorklistClient[];
  total_tasks: number;
  total_clients: number;
}
