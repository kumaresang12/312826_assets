export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'deployed', 'completed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const DEFECT_PRIORITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type DefectPriority = typeof DEFECT_PRIORITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'accessibility', 'performance', 'security'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'running'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export const WAVE_OPTIONS = [1, 2, 3, 4] as const;
export type Wave = typeof WAVE_OPTIONS[number];

export interface ApplicationResponse {
  id: string;
  name: string;
  description: string;
  wave: number;
  status: ApplicationStatus;
  progress: number;
  owner: string;
  target_date: string;
  created_at: string;
  updated_at: string;
}

export interface ApplicationCreate {
  name: string;
  description: string;
  wave: number;
  status?: ApplicationStatus;
  progress?: number;
  owner?: string;
  target_date?: string;
}

export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave?: number;
  status?: ApplicationStatus;
  progress?: number;
  owner?: string;
  target_date?: string;
}

export interface ApplicationListParams {
  search?: string;
  wave?: number;
  status?: ApplicationStatus;
  sort_by?: 'name' | 'wave' | 'status' | 'progress' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DefectResponse {
  id: string;
  defect_number: string;
  application_id: string;
  application_name: string;
  title: string;
  description: string;
  priority: DefectPriority;
  status: DefectStatus;
  assignee: string;
  resolution_notes: string;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  application_id: string;
  title: string;
  description: string;
  priority: DefectPriority;
  status?: DefectStatus;
  assignee?: string;
  resolution_notes?: string;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  assignee?: string;
  resolution_notes?: string;
}

export interface DefectListParams {
  search?: string;
  application_id?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  sort_by?: 'title' | 'priority' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TestRunResponse {
  id: string;
  application_id: string;
  application_name: string;
  test_type: TestType;
  run_date: string;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  coverage_percentage: number;
  result: TestResult;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface TestRunCreate {
  application_id: string;
  test_type: TestType;
  run_date?: string;
  total_tests?: number;
  passed_tests?: number;
  failed_tests?: number;
  coverage_percentage?: number;
  result?: TestResult;
  notes?: string;
}

export interface TestRunUpdate {
  total_tests?: number;
  passed_tests?: number;
  failed_tests?: number;
  coverage_percentage?: number;
  result?: TestResult;
  notes?: string;
}

export interface TestRunListParams {
  application_id?: string;
  test_type?: TestType;
  result?: TestResult;
  sort_by?: 'run_date' | 'test_type' | 'coverage_percentage' | 'result';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TestRunListResponse {
  items: TestRunResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardSummary {
  total_applications: number;
  applications_by_status: {
    not_started: number;
    in_progress: number;
    testing: number;
    deployed: number;
    completed: number;
  };
  applications_by_wave: {
    wave_1: number;
    wave_2: number;
    wave_3: number;
    wave_4: number;
  };
  open_defects: number;
  defects_by_priority: {
    p0: number;
    p1: number;
    p2: number;
    p3: number;
  };
  average_test_coverage: number;
  overall_progress: number;
}