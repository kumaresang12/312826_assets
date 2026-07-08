export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  organization: string;
  status: 'planning' | 'in_progress' | 'testing' | 'completed' | 'on_hold';
  codebase_size: 'small' | 'medium' | 'large';
  angular_version: string | null;
  react_version: string | null;
  target_completion: string | null;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface CreateProjectRequest {
  name: string;
  description?: string | null;
  organization: string;
  codebase_size: 'small' | 'medium' | 'large';
  angular_version?: string | null;
  react_version?: string | null;
  target_completion?: string | null;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string | null;
  status?: 'planning' | 'in_progress' | 'testing' | 'completed' | 'on_hold';
  angular_version?: string | null;
  react_version?: string | null;
  target_completion?: string | null;
}

export interface Component {
  id: string;
  project_id: string;
  name: string;
  component_type: 'component' | 'service' | 'directive' | 'pipe' | 'guard' | 'resolver';
  status: 'pending' | 'in_progress' | 'migrated' | 'tested' | 'deployed';
  complexity: 'low' | 'medium' | 'high';
  angular_path: string | null;
  react_path: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateComponentRequest {
  project_id: string;
  name: string;
  component_type: 'component' | 'service' | 'directive' | 'pipe' | 'guard' | 'resolver';
  complexity: 'low' | 'medium' | 'high';
  angular_path?: string | null;
  estimated_hours?: number | null;
  notes?: string | null;
}

export interface UpdateComponentRequest {
  name?: string;
  status?: 'pending' | 'in_progress' | 'migrated' | 'tested' | 'deployed';
  complexity?: 'low' | 'medium' | 'high';
  angular_path?: string | null;
  react_path?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  notes?: string | null;
}

export interface Task {
  id: string;
  project_id: string;
  component_id: string | null;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'review' | 'completed';
  priority: 'low' | 'medium' | 'high' | null;
  assignee: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskRequest {
  project_id: string;
  component_id?: string | null;
  title: string;
  description?: string | null;
  priority?: 'low' | 'medium' | 'high' | null;
  assignee?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}

export interface UpdateTaskRequest {
  component_id?: string | null;
  title?: string;
  description?: string | null;
  status?: 'todo' | 'in_progress' | 'review' | 'completed';
  priority?: 'low' | 'medium' | 'high' | null;
  assignee?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
}

export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'testing', 'completed', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const CODEBASE_SIZE_OPTIONS = ['small', 'medium', 'large'] as const;
export type CodebaseSize = typeof CODEBASE_SIZE_OPTIONS[number];

export const COMPONENT_TYPE_OPTIONS = ['component', 'service', 'directive', 'pipe', 'guard', 'resolver'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'tested', 'deployed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export interface ProjectListParams {
  status?: ProjectStatus;
  organization?: string;
  sort_by?: 'name' | 'created_at' | 'target_completion';
  order?: 'asc' | 'desc';
}

export interface ComponentListParams {
  project_id?: string;
  status?: ComponentStatus;
  component_type?: ComponentType[];
  complexity?: Complexity;
}

export interface TaskListParams {
  project_id?: string;
  component_id?: string;
  status?: TaskStatus;
  assignee?: string;
}