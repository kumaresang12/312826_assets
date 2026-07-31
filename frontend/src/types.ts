export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export const FEATURE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'rolled_back'] as const;
export type FeatureStatus = typeof FEATURE_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export interface PhaseResponse {
  id: string;
  phase_number: number;
  name: string;
  description: string | null;
  duration_weeks: number;
  traffic_percent: number;
  target_test_coverage: number | null;
  target_lighthouse_score: number | null;
  target_accessibility_percent: number | null;
  start_date: string | null;
  status: PhaseStatus;
  progress_percent: number;
  feature_count: number;
  created_at: string;
  updated_at: string;
}
export interface PhaseCreate {
  phase_number: number;
  name: string;
  description?: string;
  duration_weeks: number;
  traffic_percent: number;
  target_test_coverage?: number;
  target_lighthouse_score?: number;
  target_accessibility_percent?: number;
  start_date?: string;
  status?: PhaseStatus;
}
export interface PhaseUpdate {
  name?: string;
  description?: string;
  duration_weeks?: number;
  traffic_percent?: number;
  target_test_coverage?: number;
  target_lighthouse_score?: number;
  target_accessibility_percent?: number;
  start_date?: string;
  status?: PhaseStatus;
  progress_percent?: number;
}
export interface FeatureResponse {
  id: string;
  name: string;
  description: string | null;
  phase_id: string;
  phase_name: string;
  complexity: Complexity;
  angular_components_count: number | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  assigned_developer: string | null;
  status: FeatureStatus;
  test_coverage: number;
  rollout_percent: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface FeatureCreate {
  name: string;
  description?: string;
  phase_id: string;
  complexity: Complexity;
  angular_components_count?: number;
  estimated_hours?: number;
  assigned_developer?: string;
  status?: FeatureStatus;
}
export interface FeatureUpdate {
  name?: string;
  description?: string;
  phase_id?: string;
  complexity?: Complexity;
  angular_components_count?: number;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_developer?: string;
  status?: FeatureStatus;
  test_coverage?: number;
  rollout_percent?: number;
  notes?: string;
}
export interface FeatureListResponse {
  items: FeatureResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface FeatureListParams {
  search?: string;
  phase_id?: string;
  status?: FeatureStatus | '';
  complexity?: Complexity | '';
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityMetricResponse {
  id: string;
  phase_id: string;
  phase_name: string;
  recorded_date: string;
  test_coverage: number | null;
  lighthouse_score: number | null;
  accessibility_score: number | null;
  lcp_seconds: number | null;
  bundle_size_kb: number | null;
  build_time_seconds: number | null;
  critical_bugs: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricCreate {
  phase_id: string;
  recorded_date: string;
  test_coverage?: number;
  lighthouse_score?: number;
  accessibility_score?: number;
  lcp_seconds?: number;
  bundle_size_kb?: number;
  build_time_seconds?: number;
  critical_bugs?: number;
  notes?: string;
}
export interface QualityMetricUpdate {
  recorded_date?: string;
  test_coverage?: number;
  lighthouse_score?: number;
  accessibility_score?: number;
  lcp_seconds?: number;
  bundle_size_kb?: number;
  build_time_seconds?: number;
  critical_bugs?: number;
  notes?: string;
}
export interface QualityMetricListResponse {
  items: QualityMetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface QualityMetricListParams {
  phase_id?: string;
  recorded_after?: string;
  recorded_before?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PhaseListParams {
  status?: PhaseStatus | '';
  sort_by?: string;
  order?: 'asc' | 'desc';
}
export interface DashboardSummary {
  total_phases: number;
  completed_phases: number;
  current_phase: string | null;
  total_features: number;
  features_completed: number;
  features_in_progress: number;
  features_pending: number;
  overall_progress_percent: number;
  current_test_coverage: number | null;
  current_lighthouse_score: number | null;
  current_accessibility_score: number | null;
}