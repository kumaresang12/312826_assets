export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const TIER_OPTIONS = ['tier_1', 'tier_2', 'tier_3'] as const;
export type Tier = typeof TIER_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface WaveCreate {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  target_test_coverage: number;
  status?: WaveStatus;
}

export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  target_test_coverage?: number;
  status?: WaveStatus;
}

export interface WaveResponse {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  target_test_coverage: number;
  status: WaveStatus;
  component_count: number;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  tier: Tier;
  wave_id: string;
  priority?: number;
  status?: ComponentStatus;
  angular_path?: string;
  react_path?: string;
  estimated_hours?: number;
  assignee?: string;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  tier?: Tier;
  wave_id?: string;
  priority?: number;
  status?: ComponentStatus;
  angular_path?: string;
  react_path?: string;
  estimated_hours?: number;
  actual_hours?: number;
  assignee?: string;
}

export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  tier: Tier;
  wave_id: string;
  wave_name: string;
  priority: number;
  status: ComponentStatus;
  angular_path: string | null;
  react_path: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  assignee: string | null;
  test_coverage: number | null;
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
  tier?: Tier;
  search?: string;
  sort_by?: 'name' | 'priority' | 'test_coverage' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: 'start_date' | 'end_date' | 'name';
  order?: 'asc' | 'desc';
}

export interface QualityMetricCreate {
  component_id: string;
  test_coverage: number;
  lcp_ms: number;
  fid_ms: number;
  cls_score: number;
  bundle_size_kb: number;
  accessibility_score: number;
  notes?: string;
}

export interface QualityMetricResponse {
  id: string;
  component_id: string;
  component_name: string;
  test_coverage: number;
  lcp_ms: number;
  fid_ms: number;
  cls_score: number;
  bundle_size_kb: number;
  accessibility_score: number;
  passed_gate: boolean;
  notes: string | null;
  recorded_at: string;
}

export interface QualityMetricListResponse {
  items: QualityMetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface QualityMetricListParams {
  component_id?: string;
  wave_id?: string;
  passed_gate?: boolean;
  sort_by?: 'recorded_at' | 'test_coverage' | 'lcp_ms';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DashboardSummary {
  total_waves: number;
  waves_in_progress: number;
  waves_completed: number;
  total_components: number;
  components_completed: number;
  components_in_progress: number;
  components_blocked: number;
  average_test_coverage: number | null;
  average_lcp_ms: number | null;
  quality_gates_passed: number;
  quality_gates_failed: number;
}