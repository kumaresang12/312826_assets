export interface ServiceRequest {
  name: string;
  description?: string;
  complexity: 'low' | 'medium' | 'high';
  java_framework: string;
  target_framework: string;
  repository_url?: string;
  dependencies?: string[];
  migration_notes?: string;
}

export interface ServiceResponse {
  id: string;
  name: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  complexity: 'low' | 'medium' | 'high';
  java_framework: string;
  target_framework: string;
  repository_url?: string;
  dependencies: string[];
  migration_notes?: string;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface ServiceListResponse {
  results: ServiceResponse[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface ServiceListParams {
  status?: 'pending' | 'in_progress' | 'completed' | 'failed';
  complexity?: 'low' | 'medium' | 'high';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ValidationTestRequest {
  service_id: string;
  test_type: 'authentication' | 'authorization' | 'api_compatibility' | 'regression' | 'security' | 'performance';
  name: string;
  description?: string;
  test_configuration?: Record<string, unknown>;
}

export interface ValidationTestResponse {
  id: string;
  service_id: string;
  test_type: 'authentication' | 'authorization' | 'api_compatibility' | 'regression' | 'security' | 'performance';
  name: string;
  description?: string;
  status: 'pending' | 'running' | 'passed' | 'failed';
  test_configuration?: Record<string, unknown>;
  test_results?: Record<string, unknown> | null;
  error_message?: string | null;
  execution_time_ms?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ValidationTestListResponse {
  results: ValidationTestResponse[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface ValidationTestListParams {
  service_id?: string;
  test_type?: string[];
  status?: 'pending' | 'running' | 'passed' | 'failed';
  page?: number;
  page_size?: number;
}

export interface ChecklistItemRequest {
  service_id: string;
  category: 'monitoring' | 'security' | 'deployment' | 'documentation' | 'rollback';
  title: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high';
  assignee?: string;
}

export interface ChecklistItemResponse {
  id: string;
  service_id: string;
  category: 'monitoring' | 'security' | 'deployment' | 'documentation' | 'rollback';
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  assignee?: string;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChecklistItemListParams {
  service_id?: string;
  category?: string[];
  status?: 'pending' | 'in_progress' | 'completed';
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const SERVICE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];

export const SERVICE_COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type ServiceComplexity = typeof SERVICE_COMPLEXITY_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['authentication', 'authorization', 'api_compatibility', 'regression', 'security', 'performance'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const TEST_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];

export const CHECKLIST_CATEGORY_OPTIONS = ['monitoring', 'security', 'deployment', 'documentation', 'rollback'] as const;
export type ChecklistCategory = typeof CHECKLIST_CATEGORY_OPTIONS[number];

export const CHECKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed'] as const;
export type ChecklistStatus = typeof CHECKLIST_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];