export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const BUNDLE_STATUS_OPTIONS = ['planned', 'active', 'completed'] as const;
export type BundleStatus = typeof BUNDLE_STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['render_count', 'state_latency', 'memory_usage', 'bundle_size', 'load_time'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description?: string;
  original_path: string;
  target_path?: string;
  complexity: Complexity;
  status: ComponentStatus;
  bundle_id?: string;
  bundle_name?: string;
  has_memory_leak?: boolean;
  orphaned_listeners?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  original_path: string;
  target_path?: string;
  complexity: Complexity;
  status?: ComponentStatus;
  bundle_id?: string;
  has_memory_leak?: boolean;
  orphaned_listeners?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  target_path?: string;
  complexity?: Complexity;
  status?: ComponentStatus;
  bundle_id?: string;
  has_memory_leak?: boolean;
  orphaned_listeners?: number;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  bundle_id?: string;
  complexity?: Complexity;
  sort_by?: string;
  order?: string;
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
export interface BundleResponse {
  id: string;
  name: string;
  description?: string;
  priority: number;
  status: BundleStatus;
  target_completion_date?: string;
  component_count?: number;
  migrated_count?: number;
  created_at: string;
  updated_at: string;
}
export interface BundleCreate {
  name: string;
  description?: string;
  priority: number;
  status?: BundleStatus;
  target_completion_date?: string;
}
export interface BundleUpdate {
  name?: string;
  description?: string;
  priority?: number;
  status?: BundleStatus;
  target_completion_date?: string;
}
export interface BundleListParams {
  search?: string;
  status?: BundleStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface BundleListResponse {
  items: BundleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MetricResponse {
  id: string;
  component_id: string;
  component_name?: string;
  metric_type: MetricType;
  value: number;
  unit?: string;
  recorded_at: string;
  created_at: string;
}
export interface MetricCreate {
  component_id: string;
  metric_type: MetricType;
  value: number;
  unit?: string;
  recorded_at?: string;
}
export interface MetricListParams {
  component_id?: string;
  metric_type?: MetricType;
  recorded_after?: string;
  sort_by?: string;
  order?: string;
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
  pending_count: number;
  in_progress_count: number;
  migrated_count: number;
  verified_count: number;
  total_bundles: number;
  active_bundles: number;
  completed_bundles: number;
  components_with_memory_leaks: number;
  total_orphaned_listeners: number;
  migration_progress_percent: number;
}