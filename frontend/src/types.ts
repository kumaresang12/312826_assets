export const COMPONENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'in_review', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const PHASE_OPTIONS = ['foundation', 'feature_migration', 'critical_path', 'decommission'] as const;
export type Phase = typeof PHASE_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];

export const ROLE_OPTIONS = ['migration_lead', 'technical_lead', 'engineer', 'contractor', 'consultant'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const CERTIFICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'certified'] as const;
export type CertificationStatus = typeof CERTIFICATION_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'done', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  status: ComponentStatus;
  phase: Phase;
  complexity: Complexity;
  estimated_hours: number;
  actual_hours: number | null;
  assigned_to: string | null;
  assigned_to_name: string | null;
  test_coverage: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string | null;
  angular_path: string;
  react_path?: string | null;
  status: ComponentStatus;
  phase: Phase;
  complexity: Complexity;
  estimated_hours: number;
  assigned_to?: string | null;
  notes?: string | null;
}

export interface ComponentUpdate {
  name?: string;
  description?: string | null;
  angular_path?: string;
  react_path?: string | null;
  status?: ComponentStatus;
  phase?: Phase;
  complexity?: Complexity;
  estimated_hours?: number;
  actual_hours?: number | null;
  assigned_to?: string | null;
  test_coverage?: number | null;
  notes?: string | null;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  phase?: Phase;
  assigned_to?: string;
  sort_by?: string;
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
  certification_status: CertificationStatus;
  skills: string | null;
  availability_hours_per_week: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  certification_status: CertificationStatus;
  skills?: string | null;
  availability_hours_per_week: number;
  is_active?: boolean;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  certification_status?: CertificationStatus;
  skills?: string | null;
  availability_hours_per_week?: number;
  is_active?: boolean;
}

export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  certification_status?: CertificationStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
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

export interface MigrationTask {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  component_id: string | null;
  component_name: string | null;
  status: TaskStatus;
  priority: Priority;
  assigned_to: string | null;
  assigned_to_name: string | null;
  due_date: string | null;
  is_overdue: boolean;
  estimated_hours: number | null;
  actual_hours: number | null;
  created_at: string;
  updated_at: string;
}

export interface MigrationTaskCreate {
  title: string;
  description?: string | null;
  component_id?: string | null;
  status: TaskStatus;
  priority: Priority;
  assigned_to?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}

export interface MigrationTaskUpdate {
  title?: string;
  description?: string | null;
  component_id?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  assigned_to?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
}

export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: Priority;
  component_id?: string;
  assigned_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MigrationTaskListResponse {
  items: MigrationTask[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_components: number;
  components_completed: number;
  components_in_progress: number;
  components_blocked: number;
  completion_percentage: number;
  total_tasks: number;
  tasks_completed: number;
  tasks_overdue: number;
  team_members_active: number;
  team_members_certified: number;
  total_estimated_hours: number;
  total_actual_hours: number;
}