export interface Lead {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  company: string;
  job_title: string | null;
  territory: string;
  lead_score: number;
  expected_revenue: number | null;
  expected_revenue_validated: boolean;
  priority: LeadPriority;
  priority_score: number;
  assignment_tier: AssignmentTier;
  assigned_rep_id: string | null;
  assigned_rep_name: string | null;
  assignment_timestamp: string | null;
  priority_override: boolean;
  override_reason: string | null;
  source: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface LeadCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  company: string;
  job_title?: string | null;
  territory: string;
  lead_score: number;
  expected_revenue?: number | null;
  source?: string | null;
  notes?: string | null;
}
export interface LeadUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  company?: string;
  job_title?: string | null;
  territory?: string;
  lead_score?: number;
  expected_revenue?: number | null;
  expected_revenue_validated?: boolean;
  source?: string | null;
  notes?: string | null;
}
export interface LeadAssignment {
  assigned_rep_id: string;
}
export interface PriorityOverride {
  priority: LeadPriority;
  reason: string;
}
export interface LeadListResponse {
  items: Lead[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LeadListParams {
  search?: string;
  priority?: LeadPriority;
  assignment_tier?: AssignmentTier;
  assigned_rep_id?: string;
  sort_by?: 'created_at' | 'lead_score' | 'expected_revenue' | 'priority_score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Task {
  id: string;
  lead_id: string;
  lead_name: string;
  assigned_rep_id: string | null;
  assigned_rep_name: string | null;
  task_type: TaskType;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_at: string;
  completed_at: string | null;
  completion_notes: string | null;
  escalation_count: number;
  last_escalated_at: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  lead_id: string;
  assigned_rep_id?: string | null;
  task_type: TaskType;
  title: string;
  description?: string | null;
  priority?: TaskPriority;
  due_at: string;
}
export interface TaskUpdate {
  assigned_rep_id?: string | null;
  task_type?: TaskType;
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_at?: string;
}
export interface TaskCompletion {
  completion_notes?: string | null;
}
export interface TaskListResponse {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskListParams {
  lead_id?: string;
  assigned_rep_id?: string;
  status?: TaskStatus;
  task_type?: TaskType;
  due_before?: string;
  due_after?: string;
  sort_by?: 'due_at' | 'created_at' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SalesRep {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  tier: RepTier;
  territory: string;
  is_active: boolean;
  max_hot_leads: number;
  max_warm_leads: number;
  current_hot_leads: number;
  current_warm_leads: number;
  created_at: string;
  updated_at: string;
}
export interface SalesRepCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  tier: RepTier;
  territory: string;
  max_hot_leads?: number;
  max_warm_leads?: number;
}
export interface SalesRepUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  tier?: RepTier;
  territory?: string;
  is_active?: boolean;
  max_hot_leads?: number;
  max_warm_leads?: number;
}
export interface SalesRepListResponse {
  items: SalesRep[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SalesRepListParams {
  search?: string;
  tier?: RepTier;
  territory?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface WorkloadStats {
  rep_id: string;
  rep_name: string;
  current_hot_leads: number;
  max_hot_leads: number;
  current_warm_leads: number;
  max_warm_leads: number;
  pending_tasks: number;
  overdue_tasks: number;
  hot_capacity_percent: number;
  warm_capacity_percent: number;
}
export interface DashboardStats {
  total_leads: number;
  hot_leads: number;
  warm_leads: number;
  cold_leads: number;
  unassigned_leads: number;
  total_tasks: number;
  pending_tasks: number;
  overdue_tasks: number;
  completed_tasks_today: number;
  active_reps: number;
  total_expected_revenue: number;
}
export const LEAD_PRIORITY_OPTIONS = ['Hot', 'Warm', 'Cold', 'Unqualified'] as const;
export type LeadPriority = typeof LEAD_PRIORITY_OPTIONS[number];
export const ASSIGNMENT_TIER_OPTIONS = ['Senior', 'Standard', 'Queue', 'Unassigned'] as const;
export type AssignmentTier = typeof ASSIGNMENT_TIER_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['Phone Call', 'Email', 'Demo', 'Follow-up', 'Check-in'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Pending', 'In Progress', 'Completed', 'Overdue', 'Escalated'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['Urgent', 'High', 'Normal', 'Low'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const REP_TIER_OPTIONS = ['Senior', 'Standard'] as const;
export type RepTier = typeof REP_TIER_OPTIONS[number];