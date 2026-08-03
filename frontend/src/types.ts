export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'deployed', 'completed'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PHASE_OPTIONS = ['phase_0', 'phase_1', 'phase_2', 'phase_3', 'phase_4'] as const;
export type ModulePhase = typeof MODULE_PHASE_OPTIONS[number];
export const DEFECT_PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type DefectPriority = typeof DEFECT_PRIORITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['test_coverage', 'lighthouse_score', 'bundle_size', 'fcp', 'tti'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  phase: ModulePhase;
  status: ModuleStatus;
  traffic_percentage: number;
  owner: string | null;
  target_week: number | null;
  defect_count: number;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  phase: ModulePhase;
  status?: ModuleStatus;
  traffic_percentage?: number;
  owner?: string;
  target_week?: number;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: ModulePhase;
  status?: ModuleStatus;
  traffic_percentage?: number;
  owner?: string;
  target_week?: number;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: ModulePhase;
  sort_by?: string;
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
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  module_id: string;
  module_name: string;
  priority: DefectPriority;
  status: DefectStatus;
  assignee: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  module_id: string;
  priority: DefectPriority;
  status?: DefectStatus;
  assignee?: string;
  resolution_notes?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  assignee?: string;
  resolution_notes?: string;
}
export interface DefectListParams {
  search?: string;
  module_id?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  sort_by?: string;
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
export interface QualityMetricResponse {
  id: string;
  module_id: string;
  module_name: string;
  metric_type: MetricType;
  value: number;
  target_value: number | null;
  passes_threshold: boolean;
  notes: string | null;
  recorded_at: string;
}
export interface QualityMetricCreate {
  module_id: string;
  metric_type: MetricType;
  value: number;
  target_value?: number;
  notes?: string;
}
export interface QualityMetricListParams {
  module_id?: string;
  metric_type?: MetricType;
  sort_by?: string;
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
    not_started: number;
    in_progress: number;
    testing: number;
    deployed: number;
    completed: number;
  };
  modules_by_phase: {
    phase_0: number;
    phase_1: number;
    phase_2: number;
    phase_3: number;
    phase_4: number;
  };
  total_defects: number;
  open_defects: number;
  defects_by_priority: {
    P0: number;
    P1: number;
    P2: number;
    P3: number;
  };
  average_traffic_percentage: number;
  quality_gates_passed: number;
  quality_gates_total: number;
}