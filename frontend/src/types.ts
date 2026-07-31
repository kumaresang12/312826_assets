export const STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'completed'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export const ROLE_OPTIONS = ['architect', 'senior_developer', 'mid_developer', 'junior_developer', 'qa_lead', 'product_manager'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export interface Component {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  status: Status;
  priority: Priority;
  phase: number;
  estimated_hours: number;
  actual_hours: number | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  test_coverage: number | null;
  lighthouse_score: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  status?: Status;
  priority: Priority;
  phase: number;
  estimated_hours: number;
  assigned_to_id?: string;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  status?: Status;
  priority?: Priority;
  phase?: number;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_to_id?: string;
  test_coverage?: number;
  lighthouse_score?: number;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: Status;
  priority?: Priority;
  phase?: number;
  assigned_to?: string;
  sort_by?: 'name' | 'priority' | 'status' | 'created_at' | 'estimated_hours';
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
  skill_level: number;
  fte_allocation: number;
  components_assigned: number;
  components_completed: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  skill_level: number;
  fte_allocation: number;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  skill_level?: number;
  fte_allocation?: number;
}
export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  sort_by?: 'name' | 'role' | 'skill_level' | 'created_at';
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
export interface Phase {
  id: string;
  phase_number: number;
  name: string;
  description: string;
  status: PhaseStatus;
  start_date: string | null;
  end_date: string | null;
  budget_allocated: number;
  budget_spent: number;
  target_components: number;
  completed_components: number;
  test_coverage: number | null;
  lighthouse_score: number | null;
  created_at: string;
  updated_at: string;
}
export interface PhaseUpdate {
  status?: PhaseStatus;
  start_date?: string;
  end_date?: string;
  budget_spent?: number;
  test_coverage?: number;
  lighthouse_score?: number;
}
export interface PhaseListResponse {
  items: Phase[];
}
export interface DashboardStats {
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  pending_components: number;
  completion_percentage: number;
  current_phase: number;
  total_budget: number;
  budget_spent: number;
  budget_remaining: number;
  average_lighthouse_score: number | null;
  average_test_coverage: number | null;
  team_size: number;
  average_skill_level: number;
  components_by_status: Record<string, number>;
  components_by_priority: Record<string, number>;
}