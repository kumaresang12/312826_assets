export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified', 'rolled_back'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['error_rate', 'response_time', 'test_coverage', 'lighthouse_score', 'bundle_size'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const SORT_BY_COMPONENT_OPTIONS = ['name', 'wave', 'complexity', 'status', 'created_at'] as const;
export type SortByComponent = typeof SORT_BY_COMPONENT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  wave: number;
  complexity: Complexity;
  dependencies?: string[];
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  react_path?: string;
  wave?: number;
  complexity?: Complexity;
  status?: Status;
  dependencies?: string[];
  notes?: string;
  test_coverage?: number;
}
export interface ComponentResponse {
  id: string;
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  wave: number;
  complexity: Complexity;
  status: Status;
  dependencies: string[];
  notes?: string;
  test_coverage?: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentListParams {
  search?: string;
  status?: Status;
  wave?: number;
  complexity?: Complexity;
  sort_by?: SortByComponent;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface QualityMetricCreate {
  component_id: string;
  metric_type: MetricType;
  value: number;
  target_value?: number;
  unit?: string;
  notes?: string;
}
export interface QualityMetricResponse {
  id: string;
  component_id: string;
  component_name?: string;
  metric_type: MetricType;
  value: number;
  target_value?: number;
  unit?: string;
  is_passing?: boolean;
  notes?: string;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricListParams {
  component_id?: string;
  metric_type?: MetricType;
  sort_by?: string;
  order?: Order;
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
export interface FeatureFlagCreate {
  name: string;
  description?: string;
  component_id: string;
  is_enabled?: boolean;
  rollout_percentage?: number;
  targeting_rules?: string;
}
export interface FeatureFlagUpdate {
  name?: string;
  description?: string;
  is_enabled?: boolean;
  rollout_percentage?: number;
  targeting_rules?: string;
}
export interface FeatureFlagResponse {
  id: string;
  name: string;
  description?: string;
  component_id: string;
  component_name?: string;
  is_enabled: boolean;
  rollout_percentage: number;
  targeting_rules?: string;
  created_at: string;
  updated_at: string;
}
export interface FeatureFlagListParams {
  search?: string;
  is_enabled?: boolean;
  component_id?: string;
  sort_by?: string;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface FeatureFlagListResponse {
  items: FeatureFlagResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentsByStatus {
  pending: number;
  in_progress: number;
  migrated: number;
  verified: number;
  rolled_back: number;
}
export interface ComponentsByWave {
  wave_1: number;
  wave_2: number;
  wave_3: number;
  wave_4: number;
}
export interface DashboardSummary {
  total_components: number;
  components_by_status: ComponentsByStatus;
  components_by_wave: ComponentsByWave;
  active_feature_flags: number;
  average_test_coverage: number;
  quality_gate_pass_rate: number;
}