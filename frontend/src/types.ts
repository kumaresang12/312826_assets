export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'hypercare', 'completed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'regression', 'smoke'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'blocked'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const TICKET_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type TicketStatus = typeof TICKET_STATUS_OPTIONS[number];
export const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string;
  legacy_tech_stack: string | null;
  status: ApplicationStatus;
  priority: Priority;
  target_date: string;
  owner_name: string | null;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description: string;
  legacy_tech_stack?: string;
  priority: Priority;
  target_date: string;
  owner_name?: string;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  legacy_tech_stack?: string;
  status?: ApplicationStatus;
  priority?: Priority;
  target_date?: string;
  owner_name?: string;
  completion_percentage?: number;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  priority?: Priority;
  sort_by?: string;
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
export interface TestCaseResponse {
  id: string;
  application_id: string;
  application_name: string;
  title: string;
  description: string | null;
  test_type: TestType;
  status: TestStatus;
  preconditions: string | null;
  test_steps: string | null;
  expected_result: string;
  actual_result: string | null;
  executed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestCaseCreate {
  application_id: string;
  title: string;
  description?: string;
  test_type: TestType;
  preconditions?: string;
  test_steps?: string;
  expected_result: string;
}
export interface TestCaseUpdate {
  title?: string;
  description?: string;
  test_type?: TestType;
  status?: TestStatus;
  preconditions?: string;
  test_steps?: string;
  expected_result?: string;
  actual_result?: string;
  executed_at?: string;
}
export interface TestCaseListParams {
  search?: string;
  application_id?: string;
  status?: TestStatus;
  test_type?: TestType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestCaseListResponse {
  items: TestCaseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SupportTicketResponse {
  id: string;
  ticket_number: string;
  application_id: string;
  application_name: string;
  title: string;
  description: string;
  status: TicketStatus;
  severity: Severity;
  reported_by: string;
  assigned_to: string | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface SupportTicketCreate {
  application_id: string;
  title: string;
  description: string;
  severity: Severity;
  reported_by: string;
}
export interface SupportTicketUpdate {
  title?: string;
  description?: string;
  status?: TicketStatus;
  severity?: Severity;
  resolution_notes?: string;
  assigned_to?: string;
  resolved_at?: string;
}
export interface SupportTicketListParams {
  search?: string;
  application_id?: string;
  status?: TicketStatus;
  severity?: Severity;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SupportTicketListResponse {
  items: SupportTicketResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_applications: number;
  applications_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    hypercare: number;
    completed: number;
  };
  total_test_cases: number;
  test_cases_by_status: {
    pending: number;
    passed: number;
    failed: number;
    blocked: number;
  };
  total_support_tickets: number;
  open_tickets: number;
  critical_tickets: number;
}