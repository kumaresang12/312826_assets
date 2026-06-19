export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'failed'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const WAVE_STATUS_OPTIONS = ['planned', 'active', 'completed', 'on_hold'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];

export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];

export const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export interface ModuleResponse {
  id: string;
  name: string;
  description: string;
  status: ModuleStatus;
  priority: Priority;
  wave_id: string | null;
  wave_name: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  dependencies: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleCreate {
  name: string;
  description: string;
  priority: Priority;
  wave_id?: string | null;
  estimated_hours?: number | null;
  dependencies?: string | null;
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  status?: ModuleStatus;
  priority?: Priority;
  wave_id?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  dependencies?: string | null;
  notes?: string | null;
}

export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  wave_id?: string;
  priority?: Priority;
  sort_by?: 'name' | 'priority' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface WaveResponse {
  id: string;
  name: string;
  description: string | null;
  status: WaveStatus;
  start_date: string;
  end_date: string;
  module_count: number;
  created_at: string;
  updated_at: string;
}

export interface WaveCreate {
  name: string;
  description?: string | null;
  start_date: string;
  end_date: string;
}

export interface WaveUpdate {
  name?: string;
  description?: string | null;
  status?: WaveStatus;
  start_date?: string;
  end_date?: string;
}

export interface WaveListParams {
  search?: string;
  status?: WaveStatus;
  sort_by?: 'name' | 'start_date' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string;
  status: DefectStatus;
  severity: Severity;
  module_id: string;
  module_name: string;
  steps_to_reproduce: string | null;
  assignee: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  title: string;
  description: string;
  severity: Severity;
  module_id: string;
  steps_to_reproduce?: string | null;
  assignee?: string | null;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  status?: DefectStatus;
  severity?: Severity;
  module_id?: string;
  steps_to_reproduce?: string | null;
  assignee?: string | null;
  resolution_notes?: string | null;
}

export interface DefectListParams {
  search?: string;
  status?: DefectStatus;
  severity?: Severity;
  module_id?: string;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_modules: number;
  modules_pending: number;
  modules_in_progress: number;
  modules_migrated: number;
  modules_failed: number;
  total_waves: number;
  active_waves: number;
  open_defects: number;
  critical_defects: number;
}