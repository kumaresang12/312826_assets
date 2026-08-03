export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const RISK_TYPE_OPTIONS = ['risk', 'assumption', 'issue', 'dependency'] as const;
export type RiskType = typeof RISK_TYPE_OPTIONS[number];
export const RISK_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskSeverity = typeof RISK_SEVERITY_OPTIONS[number];
export const RISK_STATUS_OPTIONS = ['open', 'mitigated', 'closed', 'accepted'] as const;
export type RiskStatus = typeof RISK_STATUS_OPTIONS[number];
export interface PhaseResponse {
  id: string;
  phase_number: number;
  name: string;
  description: string | null;
  start_month: number;
  end_month: number;
  status: PhaseStatus;
  progress_percent: number;
  objectives: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface PhaseCreate {
  phase_number: number;
  name: string;
  description?: string;
  start_month: number;
  end_month: number;
  status?: PhaseStatus;
  progress_percent?: number;
  objectives?: string;
}
export interface PhaseUpdate {
  name?: string;
  description?: string;
  start_month?: number;
  end_month?: number;
  status?: PhaseStatus;
  progress_percent?: number;
  objectives?: string;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  phase_id: string;
  phase_name: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  tags: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string;
  phase_id: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  tags?: string;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  phase_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  tags?: string;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskListParams {
  phase_id?: string;
  status?: string;
  priority?: string;
  assignee?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface RiskResponse {
  id: string;
  risk_number: string;
  title: string;
  description: string | null;
  type: RiskType;
  severity: RiskSeverity;
  status: RiskStatus;
  owner: string | null;
  mitigation_plan: string | null;
  impact: string | null;
  created_at: string;
  updated_at: string;
}
export interface RiskCreate {
  title: string;
  description?: string;
  type: RiskType;
  severity: RiskSeverity;
  status?: RiskStatus;
  owner?: string;
  mitigation_plan?: string;
  impact?: string;
}
export interface RiskUpdate {
  title?: string;
  description?: string;
  type?: RiskType;
  severity?: RiskSeverity;
  status?: RiskStatus;
  owner?: string;
  mitigation_plan?: string;
  impact?: string;
}
export interface RiskListResponse {
  items: RiskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RiskListParams {
  type?: string;
  severity?: string;
  status?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_phases: number;
  completed_phases: number;
  overall_progress_percent: number;
  total_tasks: number;
  tasks_completed: number;
  tasks_in_progress: number;
  tasks_blocked: number;
  tasks_overdue: number;
  open_risks: number;
  critical_risks: number;
  current_phase_name: string | null;
  current_phase_progress: number | null;
}
export interface PhaseListParams {
  status?: string;
  sort_by?: string;
  order?: string;
}