export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];

export const DEFECT_SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];

export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];

export const WAVE_OPTIONS = [1, 2, 3, 4, 5] as const;
export type Wave = typeof WAVE_OPTIONS[number];

export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  wave: number;
  team_id: string;
  team_name: string;
  status: ModuleStatus;
  progress: number;
  estimated_hours: number | null;
  actual_hours: number | null;
  due_date: string | null;
  components_count: number;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface ModuleCreate {
  name: string;
  description?: string;
  wave: number;
  team_id: string;
  estimated_hours?: number;
  due_date?: string;
  components_count?: number;
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  wave?: number;
  team_id?: string;
  status?: ModuleStatus;
  progress?: number;
  estimated_hours?: number;
  actual_hours?: number;
  due_date?: string;
  components_count?: number;
}

export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  wave?: number;
  team_id?: string;
  sort_by?: 'name' | 'wave' | 'progress' | 'due_date' | 'created_at';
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

export interface TeamResponse {
  id: string;
  name: string;
  description: string | null;
  member_count: number;
  lead_name: string | null;
  modules_assigned: number;
  created_at: string;
  updated_at: string;
}

export interface TeamCreate {
  name: string;
  description?: string;
  member_count?: number;
  lead_name?: string;
}

export interface TeamUpdate {
  name?: string;
  description?: string;
  member_count?: number;
  lead_name?: string;
}

export interface TeamListParams {
  search?: string;
  sort_by?: 'name' | 'member_count' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TeamListResponse {
  items: TeamResponse[];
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
  severity: DefectSeverity;
  status: DefectStatus;
  module_id: string;
  module_name: string;
  reported_by: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  title: string;
  description?: string;
  severity: DefectSeverity;
  module_id: string;
  reported_by?: string;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  module_id?: string;
  resolution_notes?: string;
}

export interface DefectListParams {
  search?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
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
  total_pages: number;
}

export interface DashboardSummary {
  total_modules: number;
  completed_modules: number;
  in_progress_modules: number;
  blocked_modules: number;
  overall_progress: number;
  total_defects: number;
  open_defects: number;
  p0_defects: number;
  p1_defects: number;
  days_without_critical_defect: number;
  total_teams: number;
}