export const PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'deployed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const ROLE_OPTIONS = ['react_expert', 'junior_developer', 'tech_lead', 'qa_engineer'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['critical', 'major', 'minor', 'trivial'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  description: string;
  priority: Priority;
  status: ComponentStatus;
  complexity: Complexity;
  estimated_hours: number;
  actual_hours: number | null;
  test_coverage: number | null;
  assigned_to: string | null;
  assigned_member_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  priority: Priority;
  complexity: Complexity;
  estimated_hours: number;
  assigned_to?: string | null;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  priority?: Priority;
  status?: ComponentStatus;
  complexity?: Complexity;
  estimated_hours?: number;
  actual_hours?: number | null;
  test_coverage?: number | null;
  assigned_to?: string | null;
}

export interface ComponentListParams {
  search?: string;
  priority?: Priority;
  status?: ComponentStatus;
  assigned_to?: string;
  sort_by?: 'name' | 'priority' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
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

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  skills: string | null;
  is_active: boolean;
  components_assigned: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  skills?: string | null;
  is_active?: boolean;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  skills?: string | null;
  is_active?: boolean;
}

export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  page?: number;
  page_size?: number;
}

export interface TeamMemberListResponse {
  items: TeamMember[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Defect {
  id: string;
  defect_number: string;
  title: string;
  description: string;
  severity: Severity;
  status: DefectStatus;
  component_id: string;
  component_name: string;
  reported_by: string;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  title: string;
  description: string;
  severity: Severity;
  component_id: string;
  reported_by: string;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: DefectStatus;
  component_id?: string;
  resolution_notes?: string | null;
}

export interface DefectListParams {
  search?: string;
  severity?: Severity;
  status?: DefectStatus;
  component_id?: string;
  sort_by?: 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DefectListResponse {
  items: Defect[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_components: number;
  components_migrated: number;
  components_in_progress: number;
  components_pending: number;
  migration_percentage: number;
  total_defects: number;
  open_defects: number;
  critical_defects: number;
  average_test_coverage: number | null;
  total_estimated_hours: number;
  total_actual_hours: number;
}