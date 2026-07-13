export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface AuthResponse {
  token: string;
  user: UserResponse;
  expires_at: string;
}

export interface UserResponse {
  id: string;
  email: string;
  role_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateEmployeeRequest {
  employee_id?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  department_id: string;
  role_id: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE';
  employment_type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT';
  user_id?: string;
}

export interface UpdateEmployeeRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  department_id?: string;
  role_id?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE';
  employment_type?: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT';
}

export interface EmployeeResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department_id: string;
  role_id: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE';
  employment_type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT';
  user_id: string;
  department: DepartmentResponse;
  role: RoleResponse;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
}

export interface EmployeeListResponse {
  data: EmployeeResponse[];
  pagination: {
    page: number;
    page_size: number;
    total_count: number;
    total_pages: number;
  };
}

export interface EmployeeListParams {
  page?: number;
  page_size?: number;
  search?: string;
  department_id?: string;
  status?: string[];
  employment_type?: string[];
  sort_by?: 'first_name' | 'last_name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface CreateDepartmentRequest {
  name: string;
  description?: string;
  manager_id?: string;
}

export interface UpdateDepartmentRequest {
  name?: string;
  description?: string;
  manager_id?: string;
}

export interface DepartmentResponse {
  id: string;
  name: string;
  description: string;
  manager_id: string;
  employee_count: number;
  manager: EmployeeResponse;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
}

export interface DepartmentListParams {
  search?: string;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface CreateRoleRequest {
  name: string;
  description?: string;
  department_id?: string;
  is_company_wide: boolean;
  permissions?: object;
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
  department_id?: string;
  is_company_wide?: boolean;
  permissions?: object;
}

export interface RoleResponse {
  id: string;
  name: string;
  description: string;
  department_id: string;
  is_company_wide: boolean;
  permissions: object;
  department: DepartmentResponse;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
}

export interface RoleListParams {
  department_id?: string;
  is_company_wide?: boolean;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface AuditLogResponse {
  id: string;
  entity_type: 'employee' | 'department' | 'role';
  entity_id: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  old_values: object;
  new_values: object;
  changed_by: string;
  changed_at: string;
  changed_by_user: UserResponse;
}

export interface AuditLogListResponse {
  data: AuditLogResponse[];
  pagination: {
    page: number;
    page_size: number;
    total_count: number;
    total_pages: number;
  };
}

export interface AuditLogListParams {
  page?: number;
  page_size?: number;
  entity_type?: 'employee' | 'department' | 'role';
  entity_id?: string;
  action?: 'CREATE' | 'UPDATE' | 'DELETE';
  changed_by?: string;
  date_from?: string;
  date_to?: string;
}

export const STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'ON_LEAVE'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['FULL_TIME', 'PART_TIME', 'CONTRACT'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['employee', 'department', 'role'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE'] as const;
export type Action = typeof ACTION_OPTIONS[number];

export const SORT_BY_EMPLOYEE_OPTIONS = ['first_name', 'last_name', 'email', 'created_at'] as const;
export type SortByEmployee = typeof SORT_BY_EMPLOYEE_OPTIONS[number];

export const SORT_BY_DEPARTMENT_OPTIONS = ['name', 'created_at'] as const;
export type SortByDepartment = typeof SORT_BY_DEPARTMENT_OPTIONS[number];

export const SORT_BY_ROLE_OPTIONS = ['name', 'created_at'] as const;
export type SortByRole = typeof SORT_BY_ROLE_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const ROLE_OPTIONS = ['admin', 'employee'] as const;
export type Role = typeof ROLE_OPTIONS[number];