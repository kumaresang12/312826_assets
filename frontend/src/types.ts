export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified', 'rollback'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['test_coverage', 'performance_lcp', 'bundle_size', 'e2e_pass_rate'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const QUALITY_GATE_STATUS_OPTIONS = ['pending', 'passed', 'failed'] as const;
export type QualityGateStatus = typeof QUALITY_GATE_STATUS_OPTIONS[number];
export interface WaveCreate {
  wave_number: number;
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  status?: WaveStatus;
  target_coverage?: number;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
  target_coverage?: number;
  actual_coverage?: number;
}
export interface WaveResponse {
  id: string;
  wave_number: number;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  target_coverage: number;
  actual_coverage: number | null;
  component_count: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  wave_id?: string;
  complexity: Complexity;
  status?: ComponentStatus;
  priority_score?: number;
  dependencies?: string;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  wave_id?: string;
  complexity?: Complexity;
  status?: ComponentStatus;
  priority_score?: number;
  dependencies?: string;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  wave_id: string | null;
  wave_name: string | null;
  complexity: Complexity;
  status: ComponentStatus;
  priority_score: number;
  dependencies: string | null;
  test_coverage: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentListParams {
  search?: string;
  wave_id?: string;
  status?: ComponentStatus;
  complexity?: Complexity;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface QualityGateCreate {
  wave_id: string;
  name: string;
  description?: string;
  metric_type: MetricType;
  threshold: number;
  current_value?: number;
  status?: QualityGateStatus;
}
export interface QualityGateUpdate {
  name?: string;
  description?: string;
  metric_type?: MetricType;
  threshold?: number;
  current_value?: number;
  status?: QualityGateStatus;
  checked_at?: string;
}
export interface QualityGateResponse {
  id: string;
  wave_id: string;
  wave_name: string;
  name: string;
  description: string | null;
  metric_type: MetricType;
  threshold: number;
  current_value: number | null;
  status: QualityGateStatus;
  checked_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DashboardStatsResponse {
  total_components: number;
  migrated_components: number;
  in_progress_components: number;
  pending_components: number;
  overall_progress_percent: number;
  average_test_coverage: number;
  active_wave_number: number | null;
  active_wave_name: string | null;
  quality_gates_passed: number;
  quality_gates_failed: number;
  quality_gates_pending: number;
}
export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: string;
  order?: string;
}
export interface QualityGateListParams {
  wave_id?: string;
  status?: QualityGateStatus;
  sort_by?: string;
  order?: string;
}