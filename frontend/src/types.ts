export const STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['fcp', 'lcp', 'bundle_size', 'a11y_score', 'test_coverage'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const GATE_TYPE_OPTIONS = ['performance', 'accessibility', 'test_coverage', 'bundle_size'] as const;
export type GateType = typeof GATE_TYPE_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  react_path: string;
  angular_path: string | null;
  priority: Priority;
  status: Status;
  description: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreateRequest {
  name: string;
  react_path: string;
  angular_path?: string | null;
  priority: Priority;
  status?: Status;
  description?: string | null;
  estimated_hours?: number | null;
  assigned_to?: string | null;
}
export interface ComponentUpdateRequest {
  name?: string;
  react_path?: string;
  angular_path?: string | null;
  priority?: Priority;
  status?: Status;
  description?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  assigned_to?: string | null;
}
export interface ComponentListParams {
  search?: string;
  status?: Status;
  priority?: Priority;
  sort_by?: 'name' | 'status' | 'priority' | 'created_at' | 'updated_at';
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
export interface MetricResponse {
  id: string;
  component_id: string;
  component_name: string;
  metric_type: MetricType;
  value: number;
  target_value: number | null;
  unit: string | null;
  meets_target: boolean;
  notes: string | null;
  recorded_at: string;
  created_at: string;
}
export interface MetricCreateRequest {
  component_id: string;
  metric_type: MetricType;
  value: number;
  target_value?: number | null;
  unit?: string | null;
  notes?: string | null;
}
export interface MetricListParams {
  component_id?: string;
  metric_type?: MetricType;
  from_date?: string;
  to_date?: string;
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
export interface QualityGateResponse {
  id: string;
  component_id: string;
  component_name: string;
  gate_type: GateType;
  passed: boolean;
  threshold: number | null;
  actual_value: number | null;
  failure_reason: string | null;
  checked_by: string | null;
  checked_at: string;
  created_at: string;
}
export interface QualityGateCreateRequest {
  component_id: string;
  gate_type: GateType;
  passed: boolean;
  threshold?: number | null;
  actual_value?: number | null;
  failure_reason?: string | null;
  checked_by?: string | null;
}
export interface QualityGateListParams {
  component_id?: string;
  gate_type?: GateType;
  passed?: boolean;
  page?: number;
  page_size?: number;
}
export interface QualityGateListResponse {
  items: QualityGateResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummaryResponse {
  total_components: number;
  pending_count: number;
  in_progress_count: number;
  migrated_count: number;
  verified_count: number;
  completion_percentage: number;
  quality_gates_passed: number;
  quality_gates_failed: number;
  avg_fcp: number | null;
  avg_lcp: number | null;
  avg_bundle_size: number | null;
  avg_a11y_score: number | null;
}