export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'rolled_back'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PHASE_OPTIONS = ['phase_2', 'phase_3'] as const;
export type ModulePhase = typeof MODULE_PHASE_OPTIONS[number];
export const DEFECT_PRIORITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type DefectPriority = typeof DEFECT_PRIORITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];

export interface Module {
  id: string;
  name: string;
  description: string;
  phase: ModulePhase;
  status: ModuleStatus;
  total_components: number;
  migrated_components: number;
  progress_percent: number;
  target_date: string;
  assigned_lead: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleCreate {
  name: string;
  description?: string;
  phase: ModulePhase;
  total_components: number;
  target_date: string;
  assigned_lead: string;
  notes?: string | null;
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  status?: ModuleStatus;
  total_components?: number;
  migrated_components?: number;
  target_date?: string;
  assigned_lead?: string;
  notes?: string | null;
}

export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: ModulePhase;
  sort_by?: 'name' | 'status' | 'progress_percent' | 'target_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ModuleListResponse {
  items: Module[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Defect {
  id: string;
  defect_number: string;
  module_id: string;
  module_name: string;
  title: string;
  description: string;
  priority: DefectPriority;
  status: DefectStatus;
  reporter: string;
  assignee: string | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  module_id: string;
  title: string;
  description: string;
  priority: DefectPriority;
  reporter: string;
  assignee?: string | null;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  assignee?: string | null;
  resolution_notes?: string | null;
}

export interface DefectListParams {
  search?: string;
  module_id?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  sort_by?: 'title' | 'priority' | 'status' | 'created_at' | 'resolved_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DefectListResponse {
  items: Defect[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Metric {
  id: string;
  module_id: string;
  module_name: string;
  unit_test_coverage: number;
  integration_test_coverage: number;
  e2e_test_coverage: number;
  lighthouse_score: number;
  bundle_size_kb: number;
  build_time_seconds: number;
  recorded_at: string;
  created_at: string;
}

export interface MetricCreate {
  module_id: string;
  unit_test_coverage: number;
  integration_test_coverage: number;
  e2e_test_coverage: number;
  lighthouse_score: number;
  bundle_size_kb: number;
  build_time_seconds: number;
}

export interface MetricListParams {
  module_id?: string;
  sort_by?: 'recorded_at' | 'unit_test_coverage' | 'lighthouse_score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MetricListResponse {
  items: Metric[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardSummary {
  total_modules: number;
  completed_modules: number;
  in_progress_modules: number;
  overall_progress_percent: number;
  total_components: number;
  migrated_components: number;
  open_defects: number;
  critical_defects: number;
  avg_unit_test_coverage: number;
  avg_lighthouse_score: number;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}