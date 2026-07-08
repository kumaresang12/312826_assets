export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface Wave {
  id: string;
  name: string;
  phase: 'phase_0' | 'phase_1a' | 'phase_1b' | 'phase_2';
  status: 'planning' | 'in_progress' | 'completed' | 'blocked';
  priority: 'high' | 'medium' | 'low';
  description?: string | null;
  start_date: string;
  end_date: string;
  component_count: number;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface WaveCreateRequest {
  name: string;
  phase: 'phase_0' | 'phase_1a' | 'phase_1b' | 'phase_2';
  status: 'planning' | 'in_progress' | 'completed' | 'blocked';
  priority: 'high' | 'medium' | 'low';
  description?: string | null;
  start_date: string;
  end_date: string;
}

export interface WaveUpdateRequest {
  name?: string;
  status?: 'planning' | 'in_progress' | 'completed' | 'blocked';
  priority?: 'high' | 'medium' | 'low';
  description?: string | null;
  start_date?: string;
  end_date?: string;
}

export interface Component {
  id: string;
  name: string;
  current_framework: 'angular' | 'react';
  target_framework: 'angular' | 'react';
  status: 'not_started' | 'in_progress' | 'testing' | 'completed';
  wave_id: string;
  file_path?: string | null;
  complexity: 'low' | 'medium' | 'high';
  estimated_hours?: number | null;
  actual_hours?: number | null;
  test_coverage?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreateRequest {
  name: string;
  current_framework: 'angular' | 'react';
  target_framework: 'angular' | 'react';
  status: 'not_started' | 'in_progress' | 'testing' | 'completed';
  wave_id: string;
  file_path?: string | null;
  complexity: 'low' | 'medium' | 'high';
  estimated_hours?: number | null;
}

export interface ComponentUpdateRequest {
  name?: string;
  status?: 'not_started' | 'in_progress' | 'testing' | 'completed';
  wave_id?: string;
  file_path?: string | null;
  complexity?: 'low' | 'medium' | 'high';
  estimated_hours?: number | null;
  actual_hours?: number | null;
  test_coverage?: number | null;
}

export interface Module {
  id: string;
  name: string;
  type: 'shell' | 'remote' | 'shared';
  status: 'configured' | 'deployed' | 'active' | 'disabled';
  remote_entry: string;
  version: string;
  exposed_modules: string[];
  shared_dependencies: Record<string, string>;
  health_check_url?: string | null;
  rollback_version?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleCreateRequest {
  name: string;
  type: 'shell' | 'remote' | 'shared';
  status: 'configured' | 'deployed' | 'active' | 'disabled';
  remote_entry: string;
  version: string;
  exposed_modules?: string[];
  shared_dependencies?: Record<string, string>;
  health_check_url?: string | null;
}

export interface ModuleUpdateRequest {
  name?: string;
  status?: 'configured' | 'deployed' | 'active' | 'disabled';
  remote_entry?: string;
  version?: string;
  exposed_modules?: string[];
  shared_dependencies?: Record<string, string>;
  health_check_url?: string | null;
  rollback_version?: string | null;
}

export interface DashboardMetrics {
  total_components: number;
  completed_components: number;
  active_waves: number;
  overall_progress: number;
  sprint_velocity: number;
  lcp_improvement: number;
  test_coverage: number;
  waves_by_status?: Record<string, number>;
  components_by_framework?: Record<string, number>;
}

export interface WaveListParams {
  status?: 'planning' | 'in_progress' | 'completed' | 'blocked';
  priority?: 'high' | 'medium' | 'low';
  page?: number;
  page_size?: number;
}

export interface WaveListResponse {
  items: Wave[];
  total: number;
  page: number;
  page_size: number;
}

export interface ComponentListParams {
  wave_id?: string;
  status?: 'not_started' | 'in_progress' | 'testing' | 'completed';
  framework?: 'angular' | 'react';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  items: Component[];
  total: number;
  page: number;
  page_size: number;
}

export interface ModuleListParams {
  status?: 'configured' | 'deployed' | 'active' | 'disabled';
  type?: 'shell' | 'remote' | 'shared';
  page?: number;
  page_size?: number;
}

export interface ModuleListResponse {
  items: Module[];
  total: number;
  page: number;
  page_size: number;
}

export const PHASE_OPTIONS = ['phase_0', 'phase_1a', 'phase_1b', 'phase_2'] as const;
export type Phase = typeof PHASE_OPTIONS[number];

export const WAVE_STATUS_OPTIONS = ['planning', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const FRAMEWORK_OPTIONS = ['angular', 'react'] as const;
export type Framework = typeof FRAMEWORK_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];

export const MODULE_TYPE_OPTIONS = ['shell', 'remote', 'shared'] as const;
export type ModuleType = typeof MODULE_TYPE_OPTIONS[number];

export const MODULE_STATUS_OPTIONS = ['configured', 'deployed', 'active', 'disabled'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];