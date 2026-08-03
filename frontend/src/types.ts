export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const MODULE_OPTIONS = ['dashboard', 'user_management', 'reporting', 'settings', 'search', 'routing'] as const;
export type Module = typeof MODULE_OPTIONS[number];
export const DEPLOYMENT_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'rolled_back', 'failed'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['test_coverage', 'lighthouse_score', 'bundle_size', 'tti', 'error_rate'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export interface MigrationTaskResponse {
  id: string;
  task_number: string;
  name: string;
  description: string | null;
  module: Module;
  sprint: number;
  priority: TaskPriority;
  status: TaskStatus;
  estimated_hours: number | null;
  actual_hours: number | null;
  assignee: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationTaskCreate {
  name: string;
  description?: string;
  module: Module;
  sprint: number;
  priority: TaskPriority;
  estimated_hours?: number;
  assignee?: string;
}
export interface MigrationTaskUpdate {
  name?: string;
  description?: string;
  module?: Module;
  sprint?: number;
  priority?: TaskPriority;
  status?: TaskStatus;
  estimated_hours?: number;
  actual_hours?: number;
  assignee?: string;
  notes?: string;
}
export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  sprint?: number;
  priority?: TaskPriority;
  sort_by?: string;
  order?: string;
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
export interface DeploymentResponse {
  id: string;
  deployment_number: string;
  version: string;
  environment: Environment;
  status: DeploymentStatus;
  rollout_percentage: number;
  error_rate: number | null;
  api_latency_ms: number | null;
  notes: string | null;
  deployed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DeploymentCreate {
  version: string;
  environment: Environment;
  rollout_percentage?: number;
  notes?: string;
}
export interface DeploymentUpdate {
  version?: string;
  environment?: Environment;
  status?: DeploymentStatus;
  rollout_percentage?: number;
  error_rate?: number;
  api_latency_ms?: number;
  notes?: string;
}
export interface DeploymentListParams {
  search?: string;
  status?: DeploymentStatus;
  environment?: Environment;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface QualityMetricResponse {
  id: string;
  metric_type: MetricType;
  current_value: number;
  target_value: number;
  unit: string | null;
  is_passing: boolean;
  notes: string | null;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricCreate {
  metric_type: MetricType;
  current_value: number;
  target_value: number;
  unit?: string;
  notes?: string;
}
export interface QualityMetricUpdate {
  current_value?: number;
  target_value?: number;
  unit?: string;
  notes?: string;
}
export interface QualityMetricListParams {
  metric_type?: MetricType;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface QualityMetricListResponse {
  items: QualityMetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  blocked_tasks: number;
  completion_percentage: number;
  current_sprint: number;
  latest_deployment_version: string | null;
  latest_deployment_status: string | null;
  production_rollout_percentage: number;
  test_coverage: number;
  lighthouse_score: number;
  bundle_size_kb: number;
}