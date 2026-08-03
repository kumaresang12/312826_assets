export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];

export const DEFECT_SEVERITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];

export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];

export const METRIC_TYPE_OPTIONS = ['unit_coverage', 'e2e_coverage', 'lighthouse_score', 'bundle_size', 'load_time'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];

export interface WaveResponse {
  id: string;
  name: string;
  wave_number: number;
  description: string;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  progress_percentage: number;
  target_coverage: number;
  defect_count: number;
  created_at: string;
  updated_at: string;
}

export interface WaveCreate {
  name: string;
  wave_number: number;
  description: string;
  start_date: string;
  end_date: string;
  target_coverage?: number;
}

export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
  progress_percentage?: number;
  target_coverage?: number;
}

export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string;
  severity: DefectSeverity;
  status: DefectStatus;
  wave_id: string;
  wave_name: string;
  affected_component: string;
  assigned_to: string;
  resolution_notes: string;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  title: string;
  description?: string;
  severity: DefectSeverity;
  wave_id: string;
  affected_component?: string;
  assigned_to?: string;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  affected_component?: string;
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
  wave_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface MetricResponse {
  id: string;
  metric_type: MetricType;
  value: number;
  wave_id: string;
  wave_name: string;
  notes: string;
  recorded_at: string;
  created_at: string;
}

export interface MetricCreate {
  metric_type: MetricType;
  value: number;
  wave_id: string;
  notes?: string;
}

export interface MetricListResponse {
  items: MetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MetricListParams {
  wave_id?: string;
  metric_type?: MetricType;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface DashboardSummary {
  total_waves: number;
  completed_waves: number;
  in_progress_waves: number;
  total_defects: number;
  open_defects: number;
  p0_defects: number;
  p1_defects: number;
  current_unit_coverage: number;
  current_e2e_coverage: number;
  current_lighthouse_score: number;
  overall_progress: number;
}

export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: string;
  order?: string;
}