/**
 * TypeScript types for AIRE Worklist API
 */

// ============================================================================
// Enumerations
// ============================================================================

export type TaskStatus = 'Review' | 'Input Required' | 'Approval' | 'Completed';

export type RequestStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';

export type Category = 
  | 'Infrastructure'
  | 'Email / Comms'
  | 'Network'
  | 'Hardware'
  | 'Onboarding'
  | 'Software'
  | 'Facilities';

export type AvailabilityStatus = 'Available' | 'Busy' | 'On leave' | 'Unavailable';

export type ActivityType = 
  | 'created'
  | 'assigned'
  | 'status_changed'
  | 'comment_added'
  | 'priority_changed'
  | 'due_date_changed';

// ============================================================================
// Core Entities
// ============================================================================

export interface Client {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  client_id: string;
  name: string;
  step_count: number;
  task_count: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Step {
  id: string;
  project_id: string;
  name: string;
  phase: string;
  order: number;
  task_count: number;
}

export interface Task {
  id: string;
  step_id: string;
  project_id: string;
  client_id: string;
  name: string;
  status: TaskStatus;
  assignee_id: string | null;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskUpdate {
  name?: string;
  status?: TaskStatus;
  assignee_id?: string;
  due_date?: string;
}

export interface Attachment {
  id: string;
  filename: string;
  mime_type: string;
  size: number;
  url: string;
  uploaded_at: string;
}

export interface Request {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  status: RequestStatus;
  reported_by_id: string;
  assignee_id: string | null;
  affected_service: string | null;
  location: string | null;
  contact_email: string | null;
  attachments: Attachment[];
  sla_deadline: string;
  sla_response_deadline: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface RequestWithDetails extends Request {
  reported_by_name: string;
  assignee_name: string | null;
}

export interface RequestCreate {
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  reported_by_id: string;
  affected_service?: string;
  location?: string;
  contact_email?: string;
}

export interface RequestUpdate {
  title?: string;
  description?: string;
  category?: Category;
  priority?: Priority;
  status?: RequestStatus;
  assignee_id?: string;
  affected_service?: string;
  location?: string;
}

export interface RequestListItem {
  id: string;
  ticket_id: string;
  title: string;
  category: Category;
  priority: Priority;
  status: RequestStatus;
  assignee_id: string | null;
  assignee_name: string | null;
  reported_by_id: string;
  reported_by_name: string;
  created_at: string;
  sla_deadline: string;
  sla_status: 'ok' | 'at_risk' | 'breached' | 'done';
  sla_time_remaining: string | null;
}

export interface RequestListResponse {
  items: RequestListItem[];
  total: number;
  page: number;
  limit: number;
  stats: {
    total: number;
    open: number;
    in_progress: number;
    resolved: number;
    closed: number;
    sla_breached: number;
  };
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  skills: string[];
  avatar: string | null;
  availability: AvailabilityStatus;
  leave_start_date: string | null;
  leave_end_date: string | null;
  active_ticket_count: number;
  resolved_ticket_count: number;
  average_resolve_time: number;
  joined_at: string;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  role: string;
  department: string;
  skills: string[];
  avatar?: string;
}

export interface EmployeeUpdate {
  name?: string;
  email?: string;
  role?: string;
  department?: string;
  skills?: string[];
  availability?: AvailabilityStatus;
  leave_start_date?: string;
  leave_end_date?: string;
}

export interface EmployeeListResponse {
  items: Employee[];
  total: number;
  page: number;
  limit: number;
  stats: {
    total_employees: number;
    on_leave: number;
    avg_tickets_per_person: number;
    team_avg_resolve_time: number;
  };
}

export interface ActivityEntry {
  id: string;
  request_id: string;
  activity_type: ActivityType;
  actor_id: string;
  actor_name: string;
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

// ============================================================================
// Worklist Types
// ============================================================================

export interface WorklistTask {
  id: string;
  name: string;
  status: TaskStatus;
  step_name: string;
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

export interface FilterOptions {
  clients: Array<{ id: string; name: string }>;
  projects: Array<{ id: string; name: string; client_id: string }>;
  steps: Array<{ id: string; name: string; project_id: string }>;
  statuses: string[];
}

// ============================================================================
// Dashboard Types
// ============================================================================

export interface DashboardSummary {
  total_tickets: number;
  open_count: number;
  in_progress_count: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time: number;
}

export interface StatusBreakdown {
  status: string;
  count: number;
}

export interface PriorityBreakdown {
  priority: string;
  count: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface EmployeeWorkload {
  id: string;
  name: string;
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
  id: string;
  ticket_id: string;
  title: string;
  assignee_name: string | null;
  overdue_hours: number;
}

// ============================================================================
// API Request Types
// ============================================================================

export interface AssignRequest {
  employee_id: string;
  override_due_date?: string;
}

export interface AddNoteRequest {
  content: string;
}
