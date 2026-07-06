export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['admin', 'manager', 'developer', 'viewer'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];

export const DEPLOYMENT_ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type DeploymentEnvironment = typeof DEPLOYMENT_ENVIRONMENT_OPTIONS[number];

export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'running', 'success', 'failed'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];

export const PROJECT_SORT_OPTIONS = ['name', 'created_at', 'deadline'] as const;
export type ProjectSort = typeof PROJECT_SORT_OPTIONS[number];

export const USER_SORT_OPTIONS = ['name', 'email', 'created_at'] as const;
export type UserSort = typeof USER_SORT_OPTIONS[number];

export const DEPLOYMENT_SORT_OPTIONS = ['created_at', 'environment'] as const;
export type DeploymentSort = typeof DEPLOYMENT_SORT_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface ProjectRequest {
  name: string;
  description: string;
  owner_id: string;
  status?: ProjectStatus;
  deadline?: string | null;
  budget?: number | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  owner_id: string;
  owner_name: string;
  status: ProjectStatus;
  deadline: string | null;
  budget: number | null;
  created_at: string;
  updated_at: string;
}

export interface UserRequest {
  name: string;
  email: string;
  role: UserRole;
  status?: UserStatus;
  avatar_url?: string | null;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeploymentRequest {
  project_id: string;
  environment: DeploymentEnvironment;
  version: string;
  notes?: string | null;
}

export interface DeploymentResponse {
  id: string;
  project_id: string;
  project_name: string;
  environment: DeploymentEnvironment;
  version: string;
  status: DeploymentStatus;
  notes: string | null;
  duration_seconds: number | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  owner?: string;
  sort_by?: ProjectSort;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  sort_by?: UserSort;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface DeploymentListParams {
  project_id?: string;
  environment?: DeploymentEnvironment[];
  status?: DeploymentStatus[];
  sort_by?: DeploymentSort;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_projects: number;
  active_projects: number;
  total_users: number;
  recent_deployments: number;
  success_rate: number;
}

export interface HealthResponse {
  status: string;
}