export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  phase: 'planning' | 'in_progress' | 'completed' | 'on_hold';
  status: '0' | '1a' | '1b' | '2' | '3' | '4';
  start_date: string;
  end_date: string | null;
  budget: number;
  team_size: number;
  component_count: number;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string;
  phase: '0' | '1a' | '1b' | '2' | '3' | '4';
  status: 'planning' | 'in_progress' | 'completed' | 'on_hold';
  start_date: string;
  end_date?: string | null;
  budget: number;
  team_size: number;
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: 'planning' | 'in_progress' | 'completed' | 'on_hold';
  end_date?: string | null;
  budget?: number;
  team_size?: number;
}

export interface Component {
  id: string;
  project_id: string;
  name: string;
  path: string;
  status: 'not_started' | 'in_progress' | 'testing' | 'completed' | 'blocked';
  complexity: 'low' | 'medium' | 'high';
  estimated_hours: number;
  actual_hours: number | null;
  assignee: string | null;
  notes: string | null;
  dependencies: string[];
  test_coverage: number | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  project_id: string;
  name: string;
  path: string;
  status: 'not_started' | 'in_progress' | 'testing' | 'completed' | 'blocked';
  complexity: 'low' | 'medium' | 'high';
  estimated_hours: number;
  assignee?: string | null;
  notes?: string | null;
  dependencies?: string[];
}

export interface ComponentUpdate {
  name?: string;
  status?: 'not_started' | 'in_progress' | 'testing' | 'completed' | 'blocked';
  complexity?: 'low' | 'medium' | 'high';
  estimated_hours?: number;
  actual_hours?: number | null;
  assignee?: string | null;
  notes?: string | null;
  dependencies?: string[];
  test_coverage?: number | null;
}

export interface Team {
  id: string;
  name: string;
  lead: string;
  members: string[];
  skills: string[];
  capacity_hours: number;
  utilization: number;
  created_at: string;
  updated_at: string;
}

export interface TeamCreate {
  name: string;
  lead: string;
  members?: string[];
  skills?: string[];
  capacity_hours: number;
}

export interface TeamUpdate {
  name?: string;
  lead?: string;
  members?: string[];
  skills?: string[];
  capacity_hours?: number;
}

export interface ProjectListParams {
  status?: string;
  phase?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ComponentListParams {
  project_id?: string;
  status?: string[];
  complexity?: string[];
  assignee?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  items: Component[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TeamListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TeamListResponse {
  items: Team[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  blocked_components: number;
  active_projects: number;
  completion_percentage: number;
  current_phase: string;
  weeks_remaining: number;
}

export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'completed', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const PROJECT_PHASE_OPTIONS = ['0', '1a', '1b', '2', '3', '4'] as const;
export type ProjectPhase = typeof PROJECT_PHASE_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPONENT_COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type ComponentComplexity = typeof COMPONENT_COMPLEXITY_OPTIONS[number];