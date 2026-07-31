export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const PHASE_OPTIONS = ['phase_1', 'phase_2a', 'phase_2b', 'phase_2c', 'phase_3a', 'phase_3b'] as const;
export type Phase = typeof PHASE_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];

export const ROLE_OPTIONS = ['engineer', 'contractor', 'consultant', 'lead'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export const DEFECT_STATUS_OPTIONS = ['open', 'investigating', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  phase: Phase;
  status: ComponentStatus;
  complexity: Complexity;
  story_points: number;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  notes: string | null;
  test_coverage: number | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string | null;
  angular_path: string;
  react_path?: string | null;
  phase: Phase;
  complexity: Complexity;
  story_points: number;
  assignee_id?: string | null;
  due_date?: string | null;
  notes?: string | null;
}

export interface ComponentUpdate {
  name?: string;
  description?: string | null;
  angular_path?: string;
  react_path?: string | null;
  phase?: Phase;
  status?: ComponentStatus;
  complexity?: Complexity;
  story_points?: number;
  assignee_id?: string | null;
  due_date?: string | null;
  notes?: string | null;
  test_coverage?: number | null;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  phase?: Phase;
  assignee_id?: string;
  complexity?: Complexity;
  sort_by?: 'name' | 'story_points' | 'due_date' | 'created_at';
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

export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  react_experience: boolean;
  start_date: string | null;
  end_date: string | null;
  skills: string | null;
  assigned_components_count: number;
  completed_story_points: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  react_experience?: boolean;
  start_date?: string | null;
  end_date?: string | null;
  skills?: string | null;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  react_experience?: boolean;
  start_date?: string | null;
  end_date?: string | null;
  skills?: string | null;
}

export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  react_experience?: boolean;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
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
  severity: Severity;
  status: DefectStatus;
  component_id: string;
  component_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  title: string;
  description?: string | null;
  severity: Severity;
  component_id: string;
  assignee_id?: string | null;
  steps_to_reproduce?: string | null;
  expected_behavior?: string | null;
  actual_behavior?: string | null;
}

export interface DefectUpdate {
  title?: string;
  description?: string | null;
  severity?: Severity;
  status?: DefectStatus;
  component_id?: string;
  assignee_id?: string | null;
  steps_to_reproduce?: string | null;
  expected_behavior?: string | null;
  actual_behavior?: string | null;
  resolution_notes?: string | null;
}

export interface DefectListParams {
  search?: string;
  severity?: Severity;
  status?: DefectStatus;
  component_id?: string;
  assignee_id?: string;
  sort_by?: 'created_at' | 'severity' | 'title';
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
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    completed: number;
    blocked: number;
  };
  components_by_phase: {
    phase_1: number;
    phase_2a: number;
    phase_2b: number;
    phase_2c: number;
    phase_3a: number;
    phase_3b: number;
  };
  total_story_points: number;
  completed_story_points: number;
  completion_percentage: number;
  total_defects: number;
  open_defects: number;
  defects_by_severity: {
    p0: number;
    p1: number;
    p2: number;
    p3: number;
  };
  team_members_count: number;
  overdue_components_count: number;
  average_test_coverage: number | null;
}