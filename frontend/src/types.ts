export const SERVICE_STATUS_OPTIONS = ['running', 'stopped', 'deploying', 'failed'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];
export const AVAILABILITY_ZONE_OPTIONS = ['us-east-1a', 'us-east-1b', 'us-east-1c'] as const;
export type AvailabilityZone = typeof AVAILABILITY_ZONE_OPTIONS[number];
export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'canary', 'stable', 'rolled_back', 'failed'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];
export const DEPLOYMENT_TYPE_OPTIONS = ['standard', 'canary', 'blue_green'] as const;
export type DeploymentType = typeof DEPLOYMENT_TYPE_OPTIONS[number];
export const HEALTH_STATUS_OPTIONS = ['healthy', 'unhealthy', 'unknown'] as const;
export type HealthStatus = typeof HEALTH_STATUS_OPTIONS[number];
export interface ServiceResponse {
  id: string;
  name: string;
  cluster_arn: string;
  task_definition_arn: string;
  desired_count: number;
  running_count: number;
  min_tasks: number;
  max_tasks: number;
  cpu_threshold: number;
  memory_threshold: number;
  health_check_path: string;
  port: number;
  status: ServiceStatus;
  availability_zones: string[];
  last_deployment_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ServiceCreate {
  name: string;
  cluster_arn: string;
  task_definition_arn: string;
  desired_count: number;
  min_tasks?: number;
  max_tasks?: number;
  cpu_threshold?: number;
  memory_threshold?: number;
  health_check_path?: string;
  port?: number;
  availability_zones?: AvailabilityZone[];
}
export interface ServiceUpdate {
  task_definition_arn?: string;
  desired_count?: number;
  min_tasks?: number;
  max_tasks?: number;
  cpu_threshold?: number;
  memory_threshold?: number;
  health_check_path?: string;
  port?: number;
  status?: 'running' | 'stopped';
}
export interface DeploymentResponse {
  id: string;
  service_id: string;
  service_name: string;
  image_tag: string;
  deployment_type: DeploymentType;
  canary_weight: number | null;
  status: DeploymentStatus;
  description: string | null;
  error_rate: number | null;
  latency_p99_ms: number | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DeploymentCreate {
  service_id: string;
  image_tag: string;
  deployment_type: DeploymentType;
  canary_weight?: number;
  description?: string;
}
export interface HealthCheckResponse {
  id: string;
  service_id: string;
  service_name: string;
  status: HealthStatus;
  response_time_ms: number | null;
  http_status_code: number | null;
  error_message: string | null;
  checked_at: string;
  created_at: string;
}
export interface HealthCheckCreate {
  service_id: string;
  status: HealthStatus;
  response_time_ms?: number;
  http_status_code?: number;
  error_message?: string | null;
}
export interface DashboardStats {
  total_services: number;
  running_services: number;
  total_deployments_today: number;
  failed_deployments_today: number;
  healthy_services: number;
  unhealthy_services: number;
  active_canary_deployments: number;
}
export interface ServiceListParams {
  search?: string;
  status?: ServiceStatus;
  availability_zone?: AvailabilityZone;
  sort_by?: 'name' | 'status' | 'task_count' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ServiceListResponse {
  items: ServiceResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DeploymentListParams {
  service_id?: string;
  status?: DeploymentStatus;
  deployment_type?: DeploymentType;
  sort_by?: 'created_at' | 'status' | 'service_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface HealthCheckListParams {
  service_id?: string;
  status?: HealthStatus;
  sort_by?: 'checked_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface HealthCheckListResponse {
  items: HealthCheckResponse[];
  total: number;
  page: number;
  page_size: number;
}