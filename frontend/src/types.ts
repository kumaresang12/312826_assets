export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface MigrationPhaseRequest {
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  status: 'planning' | 'in_progress' | 'completed' | 'blocked';
  success_criteria: string | null;
}

export interface MigrationPhaseResponse {
  id: string;
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  status: 'planning' | 'in_progress' | 'completed' | 'blocked';
  success_criteria: string | null;
  progress_percentage: number;
  service_count: number;
  created_at: string;
  updated_at: string;
}

export interface ServiceRequest {
  name: string;
  description: string | null;
  service_type: 'stateless' | 'stateful' | 'data_access';
  phase_id: string;
  migration_status: 'pending' | 'in_progress' | 'migrated' | 'rollback';
  legacy_component: string | null;
  target_framework: string | null;
  estimated_effort_days: number | null;
}

export interface ServiceResponse {
  id: string;
  name: string;
  description: string | null;
  service_type: 'stateless' | 'stateful' | 'data_access';
  phase_id: string;
  phase_name: string;
  migration_status: 'pending' | 'in_progress' | 'migrated' | 'rollback';
  legacy_component: string | null;
  target_framework: string | null;
  estimated_effort_days: number | null;
  deployment_count: number;
  created_at: string;
  updated_at: string;
}

export interface DeploymentRequest {
  service_id: string;
  environment: 'dev' | 'staging' | 'prod';
  version: string;
  status: 'pending' | 'in_progress' | 'success' | 'failed' | 'rolled_back';
  deployment_notes: string | null;
  rollout_percentage: number;
}

export interface DeploymentResponse {
  id: string;
  service_id: string;
  service_name: string;
  environment: 'dev' | 'staging' | 'prod';
  version: string;
  status: 'pending' | 'in_progress' | 'success' | 'failed' | 'rolled_back';
  deployment_notes: string | null;
  rollout_percentage: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MigrationPhaseListParams {
  status?: 'planning' | 'in_progress' | 'completed' | 'blocked';
  page?: number;
  page_size?: number;
}

export interface MigrationPhaseListResponse {
  items: MigrationPhaseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ServiceListParams {
  service_type?: 'stateless' | 'stateful' | 'data_access';
  migration_status?: 'pending' | 'in_progress' | 'migrated' | 'rollback';
  phase_id?: string;
  search?: string;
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
  environment?: string[];
  status?: 'pending' | 'in_progress' | 'success' | 'failed' | 'rolled_back';
  page?: number;
  page_size?: number;
}

export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const MIGRATION_PHASE_STATUS_OPTIONS = ['planning', 'in_progress', 'completed', 'blocked'] as const;
export type MigrationPhaseStatus = typeof MIGRATION_PHASE_STATUS_OPTIONS[number];

export const SERVICE_TYPE_OPTIONS = ['stateless', 'stateful', 'data_access'] as const;
export type ServiceType = typeof SERVICE_TYPE_OPTIONS[number];

export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'rollback'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];

export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'success', 'failed', 'rolled_back'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];

export const ENVIRONMENT_OPTIONS = ['dev', 'staging', 'prod'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];