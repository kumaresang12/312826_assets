export const PACKAGE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed'] as const;
export type PackageStatus = typeof PACKAGE_STATUS_OPTIONS[number];

export const FRAMEWORK_OPTIONS = ['playwright', 'jest', 'vitest'] as const;
export type Framework = typeof FRAMEWORK_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const TEST_FILE_STATUS_OPTIONS = ['js', 'ts', 'migrating', 'failed'] as const;
export type TestFileStatus = typeof TEST_FILE_STATUS_OPTIONS[number];

export const MIGRATION_STATUS_OPTIONS = ['running', 'completed', 'failed'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface PackageRequest {
  name: string;
  path: string;
  description?: string;
  framework?: Framework;
  priority?: Priority;
}

export interface PackageResponse {
  id: string;
  name: string;
  path: string;
  description: string | null;
  framework: Framework | null;
  priority: Priority;
  status: PackageStatus;
  test_file_count: number;
  migrated_count: number;
  success_rate: number | null;
  last_migration: string | null;
  created_at: string;
  updated_at: string;
}

export interface PackageListParams {
  status?: PackageStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface PackageListResponse {
  items: PackageResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TestFileRequest {
  status?: TestFileStatus;
  migration_errors?: string;
}

export interface TestFileResponse {
  id: string;
  package_id: string;
  package_name?: string;
  filename: string;
  filepath: string;
  status: TestFileStatus;
  framework: Framework;
  line_count: number | null;
  migration_errors: string | null;
  migrated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestFileListParams {
  package_id?: string;
  status?: TestFileStatus;
  framework?: Framework;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TestFileListResponse {
  items: TestFileResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MigrationResponse {
  id: string;
  package_id: string;
  package_name?: string;
  status: MigrationStatus;
  files_total: number;
  files_completed: number;
  files_failed?: number;
  progress_percent?: number;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}

export interface MigrationListParams {
  package_id?: string;
  status?: MigrationStatus;
  page?: number;
  page_size?: number;
}

export interface MigrationListResponse {
  items: MigrationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_packages: number;
  completed_packages: number;
  total_test_files: number;
  migrated_files: number;
  success_rate: number;
  by_status?: {
    pending?: number;
    in_progress?: number;
    completed?: number;
    failed?: number;
  };
}

export interface HealthResponse {
  status: string;
}