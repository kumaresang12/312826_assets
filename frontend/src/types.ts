export const STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['page', 'feature', 'shared', 'layout'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const NOTE_TYPE_OPTIONS = ['issue', 'decision', 'todo', 'info'] as const;
export type NoteType = typeof NOTE_TYPE_OPTIONS[number];
export interface Component {
  id: string;
  name: string;
  angular_path: string;
  react_path: string | null;
  component_type: ComponentType;
  status: Status;
  priority: Priority;
  estimated_hours: number;
  actual_hours: number | null;
  assigned_to: string | null;
  assigned_developer_name: string | null;
  description: string | null;
  dependencies: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  angular_path: string;
  react_path?: string | null;
  component_type: ComponentType;
  status?: Status;
  priority: Priority;
  estimated_hours: number;
  assigned_to?: string | null;
  description?: string | null;
  dependencies?: string | null;
}
export interface ComponentUpdate {
  name?: string;
  angular_path?: string;
  react_path?: string | null;
  component_type?: ComponentType;
  status?: Status;
  priority?: Priority;
  estimated_hours?: number;
  actual_hours?: number | null;
  assigned_to?: string | null;
  description?: string | null;
  dependencies?: string | null;
}
export interface ComponentListParams {
  search?: string;
  status?: Status;
  component_type?: ComponentType;
  priority?: Priority;
  assigned_to?: string;
  sort_by?: 'name' | 'status' | 'priority' | 'created_at' | 'estimated_hours';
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
export interface Developer {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
  assigned_components_count: number;
  created_at: string;
  updated_at: string;
}
export interface DeveloperCreate {
  name: string;
  email: string;
  is_active?: boolean;
}
export interface DeveloperUpdate {
  name?: string;
  email?: string;
  is_active?: boolean;
}
export interface DeveloperListParams {
  search?: string;
  is_active?: boolean;
  sort_by?: 'name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DeveloperListResponse {
  items: Developer[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MigrationNote {
  id: string;
  component_id: string;
  component_name: string;
  note_type: NoteType;
  content: string;
  created_at: string;
}
export interface MigrationNoteCreate {
  component_id: string;
  note_type: NoteType;
  content: string;
}
export interface MigrationNoteListParams {
  component_id?: string;
  note_type?: NoteType;
  sort_by?: 'created_at' | 'note_type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationNoteListResponse {
  items: MigrationNote[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_components: number;
  pending_count: number;
  in_progress_count: number;
  completed_count: number;
  blocked_count: number;
  total_estimated_hours: number;
  total_actual_hours: number;
  completion_percentage: number;
  active_developers: number;
}