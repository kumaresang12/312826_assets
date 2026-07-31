export const WAVE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['unit_coverage', 'integration_coverage', 'e2e_coverage', 'performance', 'accessibility'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export interface WaveCreate {
  name: string;
  wave_number: number;
  description?: string;
  target_component_count: number;
  estimated_hours_min: number;
  estimated_hours_max: number;
  start_date?: string;
  target_end_date?: string;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  status?: WaveStatus;
  target_component_count?: number;
  estimated_hours_min?: number;
  estimated_hours_max?: number;
  start_date?: string;
  target_end_date?: string;
  actual_end_date?: string;
}
export interface WaveResponse {
  id: string;
  name: string;
  wave_number: number;
  description: string | null;
  status: WaveStatus;
  target_component_count: number;
  migrated_component_count: number;
  progress_percent: number;
  estimated_hours_min: number;
  estimated_hours_max: number;
  start_date: string | null;
  target_end_date: string | null;
  actual_end_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  wave_id: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  complexity: Complexity;
  assignee?: string;
}
export interface ComponentUpdate {
  name?: string;
  wave_id?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  complexity?: Complexity;
  status?: ComponentStatus;
  assignee?: string;
  notes?: string;
}
export interface ComponentResponse {
  id: string;
  name: string;
  wave_id: string;
  wave_name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  complexity: Complexity;
  status: ComponentStatus;
  assignee: string | null;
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
  wave_id?: string;
  status?: ComponentStatus;
  complexity?: Complexity;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface QualityMetricCreate {
  wave_id: string;
  metric_type: MetricType;
  value: number;
  target_value: number;
  notes?: string;
}
export interface QualityMetricResponse {
  id: string;
  wave_id: string;
  wave_name: string;
  metric_type: MetricType;
  value: number;
  target_value: number;
  meets_target: boolean;
  notes: string | null;
  recorded_at: string;
  created_at: string;
}
export interface QualityMetricListResponse {
  items: QualityMetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface QualityMetricListParams {
  wave_id?: string;
  metric_type?: MetricType;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface WaveSummary {
  wave_id: string;
  wave_name: string;
  wave_number: number;
  status: string;
  progress_percent: number;
  component_count: number;
}
export interface ComponentsByStatus {
  pending: number;
  in_progress: number;
  migrated: number;
  testing: number;
  verified: number;
}
export interface LatestMetrics {
  unit_coverage: number | null;
  integration_coverage: number | null;
  e2e_coverage: number | null;
  performance: number | null;
  accessibility: number | null;
}
export interface DashboardSummary {
  total_components: number;
  migrated_components: number;
  overall_progress_percent: number;
  waves_summary: WaveSummary[];
  components_by_status: ComponentsByStatus;
  latest_metrics: LatestMetrics;
}