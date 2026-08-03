export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['test_coverage', 'performance', 'accessibility', 'bundle_size'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const INCIDENT_PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type IncidentPriority = typeof INCIDENT_PRIORITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string;
  wave: number;
  priority: number;
  status: ModuleStatus;
  estimated_hours: number;
  actual_hours: number;
  assigned_engineer: string;
  angular_components_count: number;
  react_components_count: number;
  rollout_percentage: number;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  wave: number;
  priority: number;
  estimated_hours?: number;
  assigned_engineer?: string;
  angular_components_count?: number;
  notes?: string;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  wave?: number;
  priority?: number;
  status?: ModuleStatus;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_engineer?: string;
  angular_components_count?: number;
  react_components_count?: number;
  rollout_percentage?: number;
  notes?: string;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  wave?: number;
  sort_by?: string;
  order?: string;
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
export interface QualityMetricResponse {
  id: string;
  module_id: string;
  module_name: string;
  metric_type: MetricType;
  value: number;
  target_value: number;
  meets_target: boolean;
  notes: string;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricCreate {
  module_id: string;
  metric_type: MetricType;
  value: number;
  target_value?: number;
  notes?: string;
}
export interface QualityMetricUpdate {
  value?: number;
  target_value?: number;
  notes?: string;
}
export interface QualityMetricListParams {
  module_id?: string;
  metric_type?: MetricType;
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
export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description: string;
  module_id: string;
  module_name: string;
  priority: IncidentPriority;
  status: IncidentStatus;
  reported_by: string;
  assigned_to: string;
  resolution_notes: string;
  resolved_at: string;
  created_at: string;
  updated_at: string;
}
export interface IncidentCreate {
  title: string;
  description?: string;
  module_id?: string;
  priority: IncidentPriority;
  reported_by?: string;
  assigned_to?: string;
}
export interface IncidentUpdate {
  title?: string;
  description?: string;
  module_id?: string;
  priority?: IncidentPriority;
  status?: IncidentStatus;
  assigned_to?: string;
  resolution_notes?: string;
}
export interface IncidentListParams {
  search?: string;
  module_id?: string;
  priority?: IncidentPriority;
  status?: IncidentStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface IncidentListResponse {
  items: IncidentResponse[];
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
    completed: number;
    blocked: number;
  };
  modules_by_wave: {
    wave_1: number;
    wave_2: number;
    wave_3: number;
    wave_4: number;
  };
  overall_progress_percent: number;
  avg_test_coverage: number;
  avg_performance_score: number;
  open_incidents_count: number;
  p0_incidents_count: number;
}