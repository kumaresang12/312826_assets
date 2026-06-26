export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'deployed', 'deprecated'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const AUDIT_TYPE_OPTIONS = ['security_scan', 'performance_test', 'compliance_check', 'code_review'] as const;
export type AuditType = typeof AUDIT_TYPE_OPTIONS[number];
export const AUDIT_RESULT_OPTIONS = ['passed', 'failed', 'pending'] as const;
export type AuditResult = typeof AUDIT_RESULT_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'blocked', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  wave: number;
  description: string;
  status: ModuleStatus;
  progress_percent: number;
  traffic_percent: number;
  target_load_time_ms: number;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  wave: number;
  description: string;
  traffic_percent?: number;
  target_load_time_ms?: number;
}
export interface ModuleUpdate {
  name?: string;
  wave?: number;
  description?: string;
  status?: ModuleStatus;
  progress_percent?: number;
  traffic_percent?: number;
  target_load_time_ms?: number;
}
export interface ModuleListParams {
  search?: string;
  wave?: number;
  status?: ModuleStatus;
  sort_by?: 'name' | 'wave' | 'status' | 'progress_percent' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AuditResponse {
  id: string;
  module_id: string;
  module_name: string;
  audit_type: AuditType;
  audit_date: string;
  result: AuditResult;
  findings: string;
  auditor_name: string;
  created_at: string;
  updated_at: string;
}
export interface AuditCreate {
  module_id: string;
  audit_type: AuditType;
  audit_date: string;
  result?: AuditResult;
  findings?: string;
  auditor_name?: string;
}
export interface AuditUpdate {
  audit_type?: AuditType;
  audit_date?: string;
  result?: AuditResult;
  findings?: string;
  auditor_name?: string;
}
export interface AuditListParams {
  module_id?: string;
  audit_type?: AuditType;
  result?: AuditResult;
  sort_by?: 'audit_date' | 'audit_type' | 'result' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AuditListResponse {
  items: AuditResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TaskResponse {
  id: string;
  module_id: string;
  module_name: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  assignee: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  module_id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  due_date?: string;
  assignee?: string;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  due_date?: string;
  assignee?: string;
}
export interface TaskListParams {
  module_id?: string;
  search?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  sort_by?: 'title' | 'priority' | 'status' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_modules: number;
  modules_completed: number;
  modules_in_progress: number;
  overall_progress_percent: number;
  total_tasks: number;
  tasks_done: number;
  tasks_overdue: number;
  audits_passed: number;
  audits_failed: number;
  audits_pending: number;
}