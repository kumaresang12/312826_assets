export const COMPONENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_PHASE_OPTIONS = ['foundation', 'pilot', 'core_features', 'complex_features', 'optimization'] as const;
export type ComponentPhase = typeof COMPONENT_PHASE_OPTIONS[number];
export const COMPONENT_COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type ComponentComplexity = typeof COMPONENT_COMPLEXITY_OPTIONS[number];
export const DEFECT_PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type DefectPriority = typeof DEFECT_PRIORITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['test_coverage', 'performance', 'build_time', 'error_rate'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  angular_path: string | null;
  react_path: string | null;
  phase: ComponentPhase;
  status: ComponentStatus;
  complexity: ComponentComplexity | null;
  assignee: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  phase: ComponentPhase;
  status?: ComponentStatus;
  complexity?: ComponentComplexity;
  assignee?: string;
  estimated_hours?: number;
  actual_hours?: number;
  notes?: string;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  phase?: ComponentPhase;
  status?: ComponentStatus;
  complexity?: ComponentComplexity;
  assignee?: string;
  estimated_hours?: number;
  actual_hours?: number;
  notes?: string;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  phase?: ComponentPhase;
  sort_by?: 'name' | 'status' | 'phase' | 'created_at';
  order?: 'asc' | 'desc';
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

export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  priority: DefectPriority;
  status: DefectStatus;
  component_id: string | null;
  component_name: string | null;
  assignee: string | null;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  title: string;
  description?: string;
  priority: DefectPriority;
  status?: DefectStatus;
  component_id?: string;
  assignee?: string;
  steps_to_reproduce?: string;
  expected_behavior?: string;
  actual_behavior?: string;
  resolution_notes?: string;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  component_id?: string;
  assignee?: string;
  steps_to_reproduce?: string;
  expected_behavior?: string;
  actual_behavior?: string;
  resolution_notes?: string;
}

export interface DefectListParams {
  search?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  component_id?: string;
  sort_by?: 'title' | 'priority' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MetricResponse {
  id: string;
  metric_type: MetricType;
  value: number;
  target_value: number | null;
  unit: string | null;
  notes: string | null;
  recorded_at: string;
  created_at: string;
}

export interface MetricCreate {
  metric_type: MetricType;
  value: number;
  target_value?: number;
  unit?: string;
  notes?: string;
}

export interface MetricListParams {
  metric_type?: MetricType;
  start_date?: string;
  end_date?: string;
  sort_by?: 'recorded_at' | 'metric_type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MetricListResponse {
  items: MetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardSummary {
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  open_defects: number;
  p0_p1_defects: number;
  latest_test_coverage: number | null;
  latest_performance_score: number | null;
  migration_progress_percent: number;
}