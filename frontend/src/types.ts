export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const FEATURE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type FeatureStatus = typeof FEATURE_STATUS_OPTIONS[number];
export const FEATURE_PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type FeaturePriority = typeof FEATURE_PRIORITY_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['critical', 'major', 'minor', 'trivial'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface WaveResponse {
  id: string;
  wave_number: number;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  target_traffic_percentage: number;
  status: WaveStatus;
  progress_percentage: number;
  feature_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  wave_number: number;
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  target_traffic_percentage: number;
  status?: WaveStatus;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  target_traffic_percentage?: number;
  status?: WaveStatus;
  progress_percentage?: number;
}
export interface FeatureResponse {
  id: string;
  feature_code: string;
  name: string;
  description: string | null;
  wave_id: string;
  wave_name: string;
  priority: FeaturePriority;
  status: FeatureStatus;
  angular_component: string | null;
  react_component: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  assigned_to: string | null;
  test_coverage: number;
  defect_count: number;
  created_at: string;
  updated_at: string;
}
export interface FeatureCreate {
  name: string;
  description?: string;
  wave_id: string;
  priority: FeaturePriority;
  angular_component?: string;
  react_component?: string;
  estimated_hours?: number;
  assigned_to?: string;
}
export interface FeatureUpdate {
  name?: string;
  description?: string;
  wave_id?: string;
  priority?: FeaturePriority;
  status?: FeatureStatus;
  angular_component?: string;
  react_component?: string;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_to?: string;
  test_coverage?: number;
}
export interface FeatureListResponse {
  items: FeatureResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface FeatureListParams {
  wave_id?: string;
  status?: FeatureStatus;
  priority?: FeaturePriority;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DefectResponse {
  id: string;
  defect_code: string;
  title: string;
  description: string | null;
  feature_id: string;
  feature_name: string;
  severity: DefectSeverity;
  status: DefectStatus;
  reported_by: string | null;
  assigned_to: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  feature_id: string;
  severity: DefectSeverity;
  reported_by?: string;
  assigned_to?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  feature_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  assigned_to?: string;
  resolution_notes?: string;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectListParams {
  feature_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ActiveWave {
  id: string;
  name: string;
  progress_percentage: number;
}
export interface DashboardSummary {
  total_waves: number;
  active_wave: ActiveWave | null;
  total_features: number;
  features_completed: number;
  features_in_progress: number;
  features_blocked: number;
  total_defects: number;
  open_defects: number;
  critical_defects: number;
  overall_progress_percentage: number;
  current_traffic_percentage: number;
}
export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: string;
  order?: string;
}