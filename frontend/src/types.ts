export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface UserResponse {
  id: string;
  email: string;
  role_id: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeRequest {
  employee_id?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  department_id: string;
  role_id: string;
  status: EmployeeStatus;
  employment_type: EmploymentType;
  user_id?: string;
}

export interface EmployeeResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  department_id: string;
  role_id: string;
  status: EmployeeStatus;
  employment_type: EmploymentType;
  user_id?: string;
  department_name?: string;
  role_name?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface DepartmentRequest {
  name: string;
  description: string;
  manager_id?: string;
}

export interface DepartmentResponse {
  id: string;
  name: string;
  description: string;
  manager_id?: string;
  manager_name?: string;
  employee_count?: number;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface RoleRequest {
  name: string;
  description: string;
  department_id?: string;
  is_company_wide: boolean;
  permissions: Record<string, unknown>;
}

export interface RoleResponse {
  id: string;
  name: string;
  description: string;
  department_id?: string;
  department_name?: string;
  is_company_wide: boolean;
  permissions: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: Action;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  changed_by: string;
  changed_by_name?: string;
  changed_at: string;
}

export const EMPLOYEE_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'ON_LEAVE'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['FULL_TIME', 'PART_TIME', 'CONTRACT'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['employee', 'department', 'role'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const ACTION_OPTIONS = ['create', 'update', 'delete'] as const;
export type Action = typeof ACTION_OPTIONS[number];

export const SORT_BY_OPTIONS = ['first_name', 'last_name', 'employee_id', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface EmployeeListParams {
  page?: number;
  page_size?: number;
  search?: string;
  department_id?: string;
  status?: string[];
  employment_type?: string[];
  sort_by?: SortBy;
  order?: Order;
}

export interface EmployeeListResponse {
  data: EmployeeResponse[];
  pagination: PaginationResponse;
}

export interface AuditLogListParams {
  page?: number;
  page_size?: number;
  entity_type?: EntityType;
  entity_id?: string;
  action?: Action;
}

export interface AuditLogListResponse {
  data: AuditLogResponse[];
  pagination: PaginationResponse;
}

export interface RoleListParams {
  department_id?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
}

export interface RegisterRequest {
  email: string;
  password: string;
  role_id: string;
}

export interface HealthResponse {
  status: string;
}

export interface ExportParams {
  department_id?: string;
  status?: EmployeeStatus;
}