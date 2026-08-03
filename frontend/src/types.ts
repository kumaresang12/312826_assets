export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'deployed', 'stable'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'rolling_out', 'validating', 'completed', 'rolled_back', 'failed'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export const WAVE_OPTIONS = [0, 1, 2, 3, 4] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface ModuleResponse {
  id: string;
  name: string;
  wave: number;
  description: string;
  status: ModuleStatus;
  target_bundle_size_kb: number;
  target_lcp_seconds: number;
  target_test_coverage: number;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  wave: number;
  description: string;
  target_bundle_size_kb?: number;
  target_lcp_seconds?: number;
  target_test_coverage?: number;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  status?: ModuleStatus;
  target_bundle_size_kb?: number;
  target_lcp_seconds?: number;
  target_test_coverage?: number;
}
export interface ModuleListParams {
  search?: string;
  wave?: number;
  status?: ModuleStatus;
  sort_by?: 'name' | 'wave' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DeploymentResponse {
  id: string;
  module_id: string;
  module_name: string;
  environment: Environment;
  version: string;
  status: DeploymentStatus;
  rollout_percentage: number;
  error_rate: number | null;
  notes: string | null;
  deployed_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DeploymentCreate {
  module_id: string;
  environment: Environment;
  version: string;
  rollout_percentage?: number;
  notes?: string;
}
export interface DeploymentUpdate {
  status?: DeploymentStatus;
  rollout_percentage?: number;
  notes?: string;
  error_rate?: number;
  completed_at?: string;
}
export interface DeploymentListParams {
  module_id?: string;
  status?: DeploymentStatus;
  environment?: Environment;
  sort_by?: 'deployed_at' | 'rollout_percentage' | 'status';
  order?: 'asc' | 'desc';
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
export interface RollbackRequest {
  reason: string;
}
export interface QualityMetricResponse {
  id: string;
  module_id: string;
  module_name: string;
  deployment_id: string | null;
  test_coverage: number;
  bundle_size_kb: number;
  lcp_seconds: number;
  fid_ms: number | null;
  cls_score: number | null;
  lighthouse_score: number | null;
  passes_threshold: boolean;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricCreate {
  module_id: string;
  deployment_id?: string | null;
  test_coverage: number;
  bundle_size_kb: number;
  lcp_seconds: number;
  fid_ms?: number | null;
  cls_score?: number | null;
  lighthouse_score?: number | null;
}
export interface QualityMetricListParams {
  module_id?: string;
  deployment_id?: string;
  passes_threshold?: boolean;
  sort_by?: 'recorded_at' | 'test_coverage' | 'bundle_size_kb' | 'lcp_seconds';
  order?: 'asc' | 'desc';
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
  total_modules: number;
  modules_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    deployed: number;
    stable: number;
  };
  active_deployments: number;
  completed_deployments: number;
  failed_deployments: number;
  average_test_coverage: number;
  average_bundle_size_kb: number;
  average_lcp_seconds: number;
  quality_pass_rate: number;
}