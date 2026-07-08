export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ServiceRequest {
  name: string;
  description?: string;
  team: string;
  java_repo_url: string;
  go_repo_url: string;
  status?: ServiceStatus;
  test_coverage?: number;
  performance_improvement?: number;
}

export interface ServiceResponse {
  id: string;
  name: string;
  description?: string;
  team: string;
  java_repo_url: string;
  go_repo_url: string;
  status: ServiceStatus;
  test_coverage?: number;
  performance_improvement?: number;
  created_at: string;
  updated_at: string;
}

export const SERVICE_STATUS_OPTIONS = ['planning', 'in_progress', 'parallel_run', 'validated', 'failed'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];

export interface ServiceListParams {
  status?: ServiceStatus;
  team?: string;
  page?: number;
  page_size?: number;
}

export interface ServiceListResponse {
  items: ServiceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ParallelRunRequest {
  service_id: string;
  environment: ParallelRunEnvironment;
  data_volume: number;
  duration_hours?: number;
  configuration?: Record<string, unknown>;
}

export interface ParallelRunResponse {
  id: string;
  service_id: string;
  environment: ParallelRunEnvironment;
  data_volume: number;
  duration_hours?: number;
  status: ParallelRunStatus;
  configuration?: Record<string, unknown>;
  started_at?: string;
  completed_at?: string;
  data_consistency_score?: number;
  created_at: string;
  updated_at: string;
}

export const PARALLEL_RUN_ENVIRONMENT_OPTIONS = ['staging', 'production', 'load_test'] as const;
export type ParallelRunEnvironment = typeof PARALLEL_RUN_ENVIRONMENT_OPTIONS[number];

export const PARALLEL_RUN_STATUS_OPTIONS = ['scheduled', 'running', 'completed', 'failed'] as const;
export type ParallelRunStatus = typeof PARALLEL_RUN_STATUS_OPTIONS[number];

export interface ParallelRunListParams {
  service_id?: string;
  status?: ParallelRunStatus;
  page?: number;
  page_size?: number;
}

export interface ParallelRunListResponse {
  items: ParallelRunResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DefectRequest {
  service_id: string;
  title: string;
  description?: string;
  priority: DefectPriority;
  category: DefectCategory;
  assigned_to?: string;
  due_date?: string;
  root_cause?: string;
  resolution?: string;
}

export interface DefectResponse {
  id: string;
  defect_number: string;
  service_id: string;
  title: string;
  description?: string;
  priority: DefectPriority;
  category: DefectCategory;
  status: DefectStatus;
  assigned_to?: string;
  due_date?: string;
  root_cause?: string;
  resolution?: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export const DEFECT_PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type DefectPriority = typeof DEFECT_PRIORITY_OPTIONS[number];

export const DEFECT_CATEGORY_OPTIONS = ['data_consistency', 'performance', 'security', 'functionality', 'integration'] as const;
export type DefectCategory = typeof DEFECT_CATEGORY_OPTIONS[number];

export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];

export interface DefectListParams {
  service_id?: string;
  priority?: DefectPriority[];
  status?: DefectStatus;
  assigned_to?: string;
  page?: number;
  page_size?: number;
}

export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateServiceInput {
  name: string;
  description?: string;
  team: string;
  java_repo_url: string;
  go_repo_url: string;
  status?: ServiceStatus;
  test_coverage?: number;
  performance_improvement?: number;
}

export interface UpdateServiceInput {
  name?: string;
  description?: string;
  team?: string;
  java_repo_url?: string;
  go_repo_url?: string;
  status?: ServiceStatus;
  test_coverage?: number;
  performance_improvement?: number;
}

export interface CreateParallelRunInput {
  service_id: string;
  environment: ParallelRunEnvironment;
  data_volume: number;
  duration_hours?: number;
  configuration?: Record<string, unknown>;
}

export interface UpdateParallelRunInput {
  service_id?: string;
  environment?: ParallelRunEnvironment;
  data_volume?: number;
  duration_hours?: number;
  configuration?: Record<string, unknown>;
}

export interface CreateDefectInput {
  service_id: string;
  title: string;
  description?: string;
  priority: DefectPriority;
  category: DefectCategory;
  assigned_to?: string;
  due_date?: string;
  root_cause?: string;
  resolution?: string;
}

export interface UpdateDefectInput {
  service_id?: string;
  title?: string;
  description?: string;
  priority?: DefectPriority;
  category?: DefectCategory;
  assigned_to?: string;
  due_date?: string;
  root_cause?: string;
  resolution?: string;
}