export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ServiceRequest {
  name: string;
  description?: string;
  priority: '1' | '2' | '3';
  complexity_score: number;
  java_ee_components?: string;
  target_architecture?: string;
  estimated_effort_days?: number;
  assigned_team?: string;
}

export interface ServiceResponse {
  id: string;
  name: string;
  description: string;
  priority: '1' | '2' | '3';
  complexity_score: number;
  java_ee_components: string;
  target_architecture: string;
  estimated_effort_days: number;
  assigned_team: string;
  status: 'not_started' | 'in_progress' | 'testing' | 'completed' | 'failed';
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface MilestoneRequest {
  title: string;
  description?: string;
  phase: 'infrastructure' | 'pilot' | 'core_migration' | 'production';
  target_date: string;
  deliverables?: string;
  success_criteria?: string;
}

export interface MilestoneResponse {
  id: string;
  title: string;
  description: string;
  phase: 'infrastructure' | 'pilot' | 'core_migration' | 'production';
  target_date: string;
  actual_date: string | null;
  deliverables: string;
  success_criteria: string;
  status: 'upcoming' | 'in_progress' | 'completed' | 'overdue';
  completion_percentage: number;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeploymentRequest {
  service_id: string;
  environment: 'development' | 'staging' | 'production';
  version: string;
  deployment_type?: 'canary' | 'blue_green' | 'rolling' | 'direct';
  rollout_percentage?: number;
  notes?: string;
}

export interface DeploymentResponse {
  id: string;
  service_id: string;
  service_name: string;
  environment: 'development' | 'staging' | 'production';
  version: string;
  deployment_type: 'canary' | 'blue_green' | 'rolling' | 'direct';
  rollout_percentage: number;
  status: 'pending' | 'deploying' | 'success' | 'failed' | 'rolled_back';
  notes: string;
  started_at: string | null;
  completed_at: string | null;
  duration_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_services: number;
  completed_services: number;
  in_progress_services: number;
  not_started_services: number;
  overall_progress_percentage: number;
  total_milestones: number;
  completed_milestones: number;
  overdue_milestones: number;
  recent_deployments: number;
  successful_deployments: number;
  failed_deployments: number;
}

export interface ServiceListParams {
  priority?: '1' | '2' | '3';
  status?: 'not_started' | 'in_progress' | 'testing' | 'completed' | 'failed';
  page?: number;
  page_size?: number;
}

export interface ServiceListResponse {
  items: ServiceResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface MilestoneListParams {
  phase?: 'infrastructure' | 'pilot' | 'core_migration' | 'production';
  status?: 'upcoming' | 'in_progress' | 'completed' | 'overdue';
  page?: number;
  page_size?: number;
}

export interface MilestoneListResponse {
  items: MilestoneResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface DeploymentListParams {
  service_id?: string;
  environment?: 'development' | 'staging' | 'production';
  status?: 'pending' | 'deploying' | 'success' | 'failed' | 'rolled_back';
  page?: number;
  page_size?: number;
}

export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export const PRIORITY_OPTIONS = ['1', '2', '3'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const SERVICE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'failed'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];

export const PHASE_OPTIONS = ['infrastructure', 'pilot', 'core_migration', 'production'] as const;
export type Phase = typeof PHASE_OPTIONS[number];

export const MILESTONE_STATUS_OPTIONS = ['upcoming', 'in_progress', 'completed', 'overdue'] as const;
export type MilestoneStatus = typeof MILESTONE_STATUS_OPTIONS[number];

export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];

export const DEPLOYMENT_TYPE_OPTIONS = ['canary', 'blue_green', 'rolling', 'direct'] as const;
export type DeploymentType = typeof DEPLOYMENT_TYPE_OPTIONS[number];

export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'deploying', 'success', 'failed', 'rolled_back'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];