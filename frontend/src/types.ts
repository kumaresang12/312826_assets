export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PHASE_OPTIONS = ['security_hardening', 'operational_readiness', 'dependency_decoupling', 'production_cutover'] as const;
export type TaskPhase = typeof TASK_PHASE_OPTIONS[number];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['compute', 'database', 'cache', 'storage', 'network', 'security'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['planned', 'provisioning', 'active', 'degraded', 'decommissioned'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const CHECK_TYPE_OPTIONS = ['data_integrity', 'performance', 'security', 'functional', 'connectivity'] as const;
export type CheckType = typeof CHECK_TYPE_OPTIONS[number];
export const CHECK_RESULT_OPTIONS = ['passed', 'failed', 'warning', 'pending'] as const;
export type CheckResult = typeof CHECK_RESULT_OPTIONS[number];
export interface MigrationTaskResponse {
  id: string;
  task_number: string;
  name: string;
  description?: string;
  phase: TaskPhase;
  status: TaskStatus;
  priority: Priority;
  assigned_to?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  completion_notes?: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface MigrationTaskCreate {
  name: string;
  description?: string;
  phase: TaskPhase;
  priority: Priority;
  assigned_to?: string;
  due_date?: string;
  estimated_hours?: number;
}
export interface MigrationTaskUpdate {
  name?: string;
  description?: string;
  phase?: TaskPhase;
  status?: TaskStatus;
  priority?: Priority;
  assigned_to?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  completion_notes?: string;
}
export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  phase?: TaskPhase;
  priority?: Priority;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationTaskListResponse {
  items: MigrationTaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface InfrastructureComponentResponse {
  id: string;
  name: string;
  component_type: ComponentType;
  aws_service: string;
  status: ComponentStatus;
  configuration?: string;
  region?: string;
  availability_zones?: string;
  monthly_cost?: number;
  resource_arn?: string;
  created_at: string;
  updated_at: string;
}
export interface InfrastructureComponentCreate {
  name: string;
  component_type: ComponentType;
  aws_service: string;
  configuration?: string;
  region?: string;
  availability_zones?: string;
  monthly_cost?: number;
}
export interface InfrastructureComponentUpdate {
  name?: string;
  component_type?: ComponentType;
  aws_service?: string;
  status?: ComponentStatus;
  configuration?: string;
  region?: string;
  availability_zones?: string;
  monthly_cost?: number;
  resource_arn?: string;
}
export interface InfrastructureComponentListParams {
  search?: string;
  component_type?: ComponentType;
  status?: ComponentStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InfrastructureComponentListResponse {
  items: InfrastructureComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationCheckResponse {
  id: string;
  name: string;
  check_type: CheckType;
  description?: string;
  expected_result?: string;
  result: CheckResult;
  actual_result?: string;
  error_message?: string;
  executed_at?: string;
  migration_task_id: string;
  migration_task_name?: string;
  created_at: string;
  updated_at: string;
}
export interface ValidationCheckCreate {
  name: string;
  check_type: CheckType;
  description?: string;
  expected_result?: string;
  migration_task_id: string;
}
export interface ValidationCheckUpdate {
  name?: string;
  check_type?: CheckType;
  description?: string;
  expected_result?: string;
  result?: CheckResult;
  actual_result?: string;
  error_message?: string;
}
export interface ValidationCheckListParams {
  search?: string;
  check_type?: CheckType;
  result?: CheckResult;
  migration_task_id?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ValidationCheckListResponse {
  items: ValidationCheckResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TasksByStatus {
  pending: number;
  in_progress: number;
  completed: number;
  failed: number;
  blocked: number;
}
export interface TasksByPhase {
  security_hardening: number;
  operational_readiness: number;
  dependency_decoupling: number;
  production_cutover: number;
}
export interface ComponentsByStatus {
  planned: number;
  provisioning: number;
  active: number;
  degraded: number;
  decommissioned: number;
}
export interface ValidationSummary {
  total_checks: number;
  passed: number;
  failed: number;
  warning: number;
  pending: number;
}
export interface DashboardSummary {
  total_tasks: number;
  tasks_by_status: TasksByStatus;
  tasks_by_phase: TasksByPhase;
  total_components: number;
  components_by_status: ComponentsByStatus;
  total_monthly_cost: number;
  validation_summary: ValidationSummary;
  overdue_tasks_count: number;
}