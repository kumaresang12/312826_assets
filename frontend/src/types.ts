export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ProjectRequest {
  name: string;
  description: string;
  priority: Priority;
  status?: ProjectStatus;
  estimated_hours: number;
  actual_hours?: number;
  laravel_version?: string;
  target_spring_boot_version?: string;
  database_type?: DatabaseType;
  codebase_size?: CodebaseSize;
  deadline?: string | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  priority: Priority;
  status: ProjectStatus;
  estimated_hours: number;
  actual_hours: number;
  laravel_version: string | null;
  target_spring_boot_version: string | null;
  database_type: DatabaseType;
  codebase_size: CodebaseSize;
  deadline: string | null;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface TaskRequest {
  project_id: string;
  title: string;
  description?: string;
  task_type: TaskType;
  status?: TaskStatus;
  priority?: Priority;
  assigned_to?: string | null;
  estimated_hours: number;
  actual_hours?: number;
  laravel_file_path?: string | null;
  spring_boot_file_path?: string | null;
  notes?: string | null;
}

export interface TaskResponse {
  id: string;
  project_id: string;
  project_name: string;
  title: string;
  description: string | null;
  task_type: TaskType;
  status: TaskStatus;
  priority: Priority;
  assigned_to: string | null;
  assigned_developer_name: string | null;
  estimated_hours: number;
  actual_hours: number;
  laravel_file_path: string | null;
  spring_boot_file_path: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeveloperRequest {
  name: string;
  email: string;
  skills: Skill[];
  hourly_rate?: number | null;
  available?: boolean;
  current_project_id?: string | null;
}

export interface DeveloperResponse {
  id: string;
  name: string;
  email: string;
  skills: Skill[];
  hourly_rate: number | null;
  available: boolean;
  current_project_id: string | null;
  current_project_name: string | null;
  active_tasks_count: number;
  total_hours_logged: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListParams {
  status?: ProjectStatus;
  priority?: Priority;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ProjectListResponse {
  projects: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TaskListParams {
  project_id?: string;
  status?: TaskStatus;
  assigned_to?: string;
  task_type?: TaskType[];
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  tasks: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DeveloperListParams {
  skill?: Skill[];
  available?: boolean;
  search?: string;
}

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'testing', 'completed', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const DATABASE_TYPE_OPTIONS = ['mysql', 'postgresql', 'oracle'] as const;
export type DatabaseType = typeof DATABASE_TYPE_OPTIONS[number];

export const CODEBASE_SIZE_OPTIONS = ['small', 'medium', 'large'] as const;
export type CodebaseSize = typeof CODEBASE_SIZE_OPTIONS[number];

export const TASK_TYPE_OPTIONS = [
  'controller_migration',
  'model_migration', 
  'middleware_migration',
  'validation_migration',
  'test_migration',
  'configuration',
  'optimization'
] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const SKILL_OPTIONS = ['laravel', 'spring_boot', 'mysql', 'jpa', 'rest_api', 'junit'] as const;
export type Skill = typeof SKILL_OPTIONS[number];

export interface CreateProjectInput {
  name: string;
  description: string;
  priority: Priority;
  estimated_hours: number;
  laravel_version?: string;
  target_spring_boot_version?: string;
  database_type?: DatabaseType;
  codebase_size?: CodebaseSize;
  deadline?: string;
}

export interface UpdateProjectInput {
  name: string;
  description: string;
  priority: Priority;
  status: ProjectStatus;
  estimated_hours: number;
  actual_hours: number;
  laravel_version?: string;
  target_spring_boot_version?: string;
  database_type: DatabaseType;
  codebase_size: CodebaseSize;
  deadline?: string;
}

export interface CreateTaskInput {
  project_id: string;
  title: string;
  description?: string;
  task_type: TaskType;
  priority: Priority;
  assigned_to?: string;
  estimated_hours: number;
  laravel_file_path?: string;
  spring_boot_file_path?: string;
  notes?: string;
}

export interface UpdateTaskInput {
  project_id: string;
  title: string;
  description?: string;
  task_type: TaskType;
  status: TaskStatus;
  priority: Priority;
  assigned_to?: string;
  estimated_hours: number;
  actual_hours: number;
  laravel_file_path?: string;
  spring_boot_file_path?: string;
  notes?: string;
}

export interface CreateDeveloperInput {
  name: string;
  email: string;
  skills: Skill[];
  hourly_rate?: number;
  available: boolean;
  current_project_id?: string;
}

export interface UpdateDeveloperInput {
  name: string;
  email: string;
  skills: Skill[];
  hourly_rate?: number;
  available: boolean;
  current_project_id?: string;
}