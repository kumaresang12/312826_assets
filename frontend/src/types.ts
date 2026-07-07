export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const SYSTEM_TYPE_OPTIONS = ['production', 'testing', 'development'] as const;
export type SystemType = typeof SYSTEM_TYPE_OPTIONS[number];

export const SYSTEM_STATUS_OPTIONS = ['active', 'maintenance', 'offline'] as const;
export type SystemStatus = typeof SYSTEM_STATUS_OPTIONS[number];

export interface SystemRequest {
  name: string;
  description?: string;
  type: SystemType;
  status: SystemStatus;
  location: string;
  capacity?: number;
}

export interface SystemResponse {
  id: string;
  name: string;
  description?: string;
  type: SystemType;
  status: SystemStatus;
  location: string;
  capacity?: number;
  created_at: string;
  updated_at: string;
}

export interface SystemListParams {
  search?: string;
  status?: SystemStatus;
  type?: SystemType;
  page?: number;
  page_size?: number;
}

export interface SystemListResponse {
  items: SystemResponse[];
  total: number;
  page: number;
  pages: number;
}

export const CAPABILITY_CATEGORY_OPTIONS = ['automation', 'quality', 'monitoring', 'control'] as const;
export type CapabilityCategory = typeof CAPABILITY_CATEGORY_OPTIONS[number];

export interface CapabilityRequest {
  name: string;
  description?: string;
  category: CapabilityCategory;
  system_id: string;
  version?: string;
  is_critical?: boolean;
}

export interface CapabilityResponse {
  id: string;
  name: string;
  description?: string;
  category: CapabilityCategory;
  system_id: string;
  system_name?: string;
  version?: string;
  is_critical: boolean;
  created_at: string;
  updated_at: string;
}

export interface CapabilityListParams {
  search?: string;
  category?: CapabilityCategory;
  system_id?: string;
  page?: number;
  page_size?: number;
}

export interface CapabilityListResponse {
  items: CapabilityResponse[];
  total: number;
  page: number;
  pages: number;
}

export const PERSONNEL_ROLE_OPTIONS = ['operator', 'technician', 'engineer', 'supervisor', 'manager'] as const;
export type PersonnelRole = typeof PERSONNEL_ROLE_OPTIONS[number];

export const PERSONNEL_DEPARTMENT_OPTIONS = ['production', 'maintenance', 'quality', 'engineering'] as const;
export type PersonnelDepartment = typeof PERSONNEL_DEPARTMENT_OPTIONS[number];

export interface PersonnelRequest {
  employee_id: string;
  name: string;
  email: string;
  role: PersonnelRole;
  department: PersonnelDepartment;
  phone?: string;
  skills?: string[];
  certifications?: string[];
}

export interface PersonnelResponse {
  id: string;
  employee_id: string;
  name: string;
  email: string;
  role: PersonnelRole;
  department: PersonnelDepartment;
  phone?: string;
  skills: string[];
  certifications: string[];
  created_at: string;
  updated_at: string;
}

export interface PersonnelListParams {
  search?: string;
  role?: PersonnelRole;
  department?: PersonnelDepartment;
  page?: number;
  page_size?: number;
}

export interface PersonnelListResponse {
  items: PersonnelResponse[];
  total: number;
  page: number;
  pages: number;
}