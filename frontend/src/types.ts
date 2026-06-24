export const WAVE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'failed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const ORIGINAL_LANGUAGE_OPTIONS = ['cpp', 'c', 'java'] as const;
export type OriginalLanguage = typeof ORIGINAL_LANGUAGE_OPTIONS[number];
export const TARGET_LANGUAGE_OPTIONS = ['python'] as const;
export type TargetLanguage = typeof TARGET_LANGUAGE_OPTIONS[number];
export const GATE_TYPE_OPTIONS = ['functional_parity', 'test_coverage', 'defect_density', 'performance', 'data_integrity'] as const;
export type GateType = typeof GATE_TYPE_OPTIONS[number];
export const GATE_RESULT_OPTIONS = ['pass', 'fail', 'pending'] as const;
export type GateResult = typeof GATE_RESULT_OPTIONS[number];
export interface WaveResponse {
  id: string;
  name: string;
  wave_number: number;
  description?: string;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  component_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  wave_number: number;
  description?: string;
  start_date: string;
  end_date: string;
  status?: WaveStatus;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
}
export interface ComponentResponse {
  id: string;
  name: string;
  wave_id: string;
  wave_name?: string;
  description?: string;
  original_language: OriginalLanguage;
  target_language: TargetLanguage;
  status: ComponentStatus;
  test_coverage: number;
  defect_count: number;
  lines_of_code?: number;
  defect_density?: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  wave_id: string;
  description?: string;
  original_language?: OriginalLanguage;
  target_language?: TargetLanguage;
  status?: ComponentStatus;
  test_coverage?: number;
  defect_count?: number;
  lines_of_code?: number;
}
export interface ComponentUpdate {
  name?: string;
  wave_id?: string;
  description?: string;
  status?: ComponentStatus;
  test_coverage?: number;
  defect_count?: number;
  lines_of_code?: number;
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
  status?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface QualityGateResponse {
  id: string;
  wave_id: string;
  wave_name?: string;
  component_id: string;
  component_name?: string;
  gate_type: GateType;
  result: GateResult;
  threshold_value?: number;
  actual_value?: number;
  notes?: string;
  assessed_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityGateCreate {
  wave_id: string;
  component_id: string;
  gate_type: GateType;
  result?: GateResult;
  threshold_value?: number;
  actual_value?: number;
  notes?: string;
}
export interface QualityGateUpdate {
  result?: GateResult;
  actual_value?: number;
  notes?: string;
}
export interface QualityGateListResponse {
  items: QualityGateResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface QualityGateListParams {
  wave_id?: string;
  component_id?: string;
  result?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_waves: number;
  waves_completed: number;
  waves_in_progress: number;
  total_components: number;
  components_completed: number;
  components_in_progress: number;
  components_failed: number;
  average_test_coverage: number;
  total_quality_gates: number;
  quality_gates_passed: number;
  quality_gates_failed: number;
  quality_gates_pending: number;
}
export interface WaveListParams {
  status?: string;
  sort_by?: string;
  order?: string;
}