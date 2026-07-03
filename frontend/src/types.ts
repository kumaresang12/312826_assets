export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'review', 'completed'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const CATEGORY_OPTIONS = ['hooks', 'components', 'state', 'routing', 'forms', 'utilities'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const SKILL_LEVEL_OPTIONS = ['junior', 'mid', 'senior'] as const;
export type SkillLevel = typeof SKILL_LEVEL_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description?: string;
  vue_file_path: string;
  react_file_path?: string;
  complexity: Complexity;
  migration_status: MigrationStatus;
  assigned_to: string | null;
  assigned_developer_name: string | null;
  notes?: string;
  estimated_hours: number | null;
  actual_hours: number | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreateRequest {
  name: string;
  description?: string;
  vue_file_path: string;
  react_file_path?: string;
  complexity: Complexity;
  migration_status?: MigrationStatus;
  assigned_to?: string | null;
  notes?: string;
  estimated_hours?: number;
}
export interface ComponentUpdateRequest {
  name?: string;
  description?: string;
  vue_file_path?: string;
  react_file_path?: string;
  complexity?: Complexity;
  migration_status?: MigrationStatus;
  assigned_to?: string | null;
  notes?: string;
  estimated_hours?: number;
  actual_hours?: number;
}
export interface ComponentListParams {
  search?: string;
  migration_status?: MigrationStatus;
  complexity?: Complexity;
  assigned_to?: string;
  sort_by?: string;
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
export interface PatternResponse {
  id: string;
  name: string;
  description?: string;
  category: Category;
  vue_example: string;
  react_example: string;
  usage_notes?: string;
  usage_count: number;
  created_at: string;
  updated_at: string;
}
export interface PatternCreateRequest {
  name: string;
  description?: string;
  category: Category;
  vue_example: string;
  react_example: string;
  usage_notes?: string;
}
export interface PatternUpdateRequest {
  name?: string;
  description?: string;
  category?: Category;
  vue_example?: string;
  react_example?: string;
  usage_notes?: string;
}
export interface PatternListParams {
  search?: string;
  category?: Category;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PatternListResponse {
  items: PatternResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DeveloperResponse {
  id: string;
  name: string;
  email: string;
  skill_level: SkillLevel;
  avatar_url: string | null;
  components_assigned: number;
  components_completed: number;
  created_at: string;
  updated_at: string;
}
export interface DeveloperCreateRequest {
  name: string;
  email: string;
  skill_level: SkillLevel;
  avatar_url?: string | null;
}
export interface DeveloperUpdateRequest {
  name?: string;
  email?: string;
  skill_level?: SkillLevel;
  avatar_url?: string | null;
}
export interface DeveloperListParams {
  search?: string;
  skill_level?: SkillLevel;
  page?: number;
  page_size?: number;
}
export interface DeveloperListResponse {
  items: DeveloperResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_components: number;
  pending_count: number;
  in_progress_count: number;
  review_count: number;
  completed_count: number;
  completion_percentage: number;
  total_patterns: number;
  total_developers: number;
  total_estimated_hours: number;
  total_actual_hours: number;
}