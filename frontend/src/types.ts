/**
 * TypeScript interfaces for AIRE Worklist
 */

// === Enums as string literal unions ===

export type RequestStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';

export type EmployeeAvailability = 'available' | 'busy' | 'on_leave' | 'unavailable';

export type TaskStatus = 'review' | 'approval' | 'input_required' | 'completed';

export type ActivityType = 'created' | 'assigned' | 'status_changed' | 'note_added' | 'comment' | 'sla_overridden';

// === Reference Data ===

export interface Category {
  id: string;
  name: string;
  icon: string | null;
}

export interface Priority {
  id: string;
  name: string;
  level: number;
  sla_response_hours: number;
  sla_resolution_hours: number;
  color: string;
}

export interface Status {
  id: string;
  name: string;
  order: number;
}

// === Reporter ===

export interface Reporter {
  id: string | null;
  name: string;
  email: string;
  department: string | null;
}

// === Activity ===

export interface Activity {
  id: string;
  request_id: string;
  type: ActivityType;
  actor: string;
  description: string;
  timestamp: string;
  metadata: Record<string, unknown> | null;
}

// === Note ===

export interface Note {
  id: string;
  content: string;
  author_id: string;
  author_name: string;
  created_at: string;
}

// === Attachment ===

export interface Attachment {
  id: string;
  filename: string;
  mime_type: string;
  size: number;
  url: string;
  uploaded_at: string;
}

// === Employee ===

export interface EmployeeStats {
  active_tickets: number;
  critical_tickets: number;
  resolved_this_month: number;
  avg_resolve_time_hours: number;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  specialty: string;
  skills: string[];
  availability: EmployeeAvailability;
  leave_end_date: string | null;
  joined_at: string;
  stats: EmployeeStats;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  role: string;
  specialty: string;
  skills: string[];
  availability: EmployeeAvailability;
}

export interface EmployeeUpdate {
  name?: string;
  email?: string;
  role?: string;
  specialty?: string;
  skills?: string[];
  availability?: EmployeeAvailability;
  leave_end_date?: string;
}

// === Request ===

export interface Request {
  id: string;
  title: string;
  description: string;
  category_id: string;
  category_name: string;
  priority: PriorityLevel;
  status: RequestStatus;
  assignee_id: string | null;
  assignee_name: string | null;
  reporter: Reporter;
  affected_service: string | null;
  location: string | null;
  attachments: Attachment[];
  internal_notes: Note[];
  activity_log: Activity[];
  sla_deadline: string;
  sla_overridden: boolean;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
}

export interface RequestCreate {
  title: string;
  description: string;
  category_id: string;
  priority: PriorityLevel;
  reporter_name: string;
  reporter_email: string;
  reporter_department?: string;
  affected_service?: string;
  location?: string;
}

export interface RequestUpdate {
  title?: string;
  description?: string;
  category_id?: string;
  priority?: PriorityLevel;
  status?: RequestStatus;
  affected_service?: string;
  location?: string;
}

// === API Responses ===

export interface RequestListSummary {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
  critical: number;
  sla_breached: number;
}

export interface RequestListResponse {
  items: Request[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  summary: RequestListSummary;
}

export interface EmployeeListSummary {
  total: number;
  available: number;
  busy: number;
  on_leave: number;
  avg_tickets_per_person: number;
  team_avg_resolve_time: number;
}

export interface EmployeeListResponse {
  items: Employee[];
  total: number;
  summary: EmployeeListSummary;
}

// === Dashboard ===

export interface DashboardMetrics {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  sla_breached: number;
  avg_resolve_time_hours: number;
  last_updated: string;
}

export interface TicketCard {
  id: string;
  title: string;
  priority: string;
}

export interface TicketsByStatus {
  status: string;
  count: number;
  tickets: TicketCard[];
}

export interface SlaHealth {
  within_sla_percent: number;
  at_risk_percent: number;
  breached_percent: number;
}

export interface EmployeeWorkload {
  employee_id: string;
  employee_name: string;
  avatar: string | null;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  status: string;
}

export interface BreachedTicket {
  ticket_id: string;
  title: string;
  assignee_name: string | null;
  overdue_hours: number;
}

export interface PriorityCount {
  priority: string;
  count: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

// === Reports ===

export interface VolumeByDay {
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
  avatar: string | null;
  resolved: number;
  sla_percent: number;
  avg_time_hours: number;
}

export interface SlaTierCompliance {
  priority: string;
  target_hours: number;
  actual_hours: number;
}

export interface WeeklyAvg {
  week: string;
  hours: number;
}

export interface MonthlyReport {
  period: string;
  total_tickets: number;
  resolved: number;
  sla_met_percentage: number;
  avg_resolve_time_hours: number;
  reopened: number;
  csat_score: number;
  volume_by_day: VolumeByDay[];
  by_category: CategoryBreakdown[];
  employee_performance: EmployeePerformance[];
  sla_compliance: SlaTierCompliance[];
  weekly_avg_resolution: WeeklyAvg[];
  overall_sla_compliance: number;
  csat_display: string;
}

// === Worklist ===

export interface WorklistTaskItem {
  id: string;
  step_name: string;
  task_name: string;
  status: string;
}

export interface WorklistProject {
  id: string;
  name: string;
  tasks: WorklistTaskItem[];
}

export interface WorklistClient {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: WorklistProject[];
}
