import type {
  PlaywrightTestResponse, PlaywrightTestCreate, PlaywrightTestUpdate, PlaywrightTestListParams, PlaywrightTestListResponse,
  PageObjectResponse, PageObjectCreate, PageObjectUpdate, PageObjectListParams, PageObjectListResponse,
  SeleniumTestResponse, SeleniumTestCreate, SeleniumTestUpdate, SeleniumTestListParams, SeleniumTestListResponse,
  TestExecutionResponse, TestExecutionCreate, TestExecutionListParams, TestExecutionListResponse,
  DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectListResponse,
  ParityValidationResponse, ParityValidationCreate, ParityValidationListParams, ParityValidationListResponse,
  TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamMemberListResponse,
  DocumentationResponse, DocumentationCreate, DocumentationUpdate, DocumentationListParams, DocumentationListResponse,
  DashboardStatsResponse, MigrationProgressResponse, QualityMetricsResponse, BatchImportResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers }
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

function buildParams(params: object): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) v.forEach(item => q.append(k, String(item)));
    else q.set(k, String(v));
  });
  return q.toString();
}

export async function get_health(): Promise<{ status: string }> {
  return request('/api/v1/health');
}
export async function list_playwright_tests(params: PlaywrightTestListParams = {}): Promise<PlaywrightTestListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/playwright-tests${q ? `?${q}` : ''}`);
}
export async function create_playwright_test(data: PlaywrightTestCreate): Promise<PlaywrightTestResponse> {
  return request('/api/v1/playwright-tests', { method: 'POST', body: JSON.stringify(data) });
}
export async function import_playwright_tests_batch(tests: PlaywrightTestCreate[]): Promise<BatchImportResponse> {
  return request('/api/v1/playwright-tests/import-batch', { method: 'POST', body: JSON.stringify({ tests }) });
}
export async function get_playwright_test(id: string): Promise<PlaywrightTestResponse> {
  return request(`/api/v1/playwright-tests/${id}`);
}
export async function update_playwright_test(id: string, data: PlaywrightTestUpdate): Promise<PlaywrightTestResponse> {
  return request(`/api/v1/playwright-tests/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_playwright_test(id: string): Promise<void> {
  return request(`/api/v1/playwright-tests/${id}`, { method: 'DELETE' });
}
export async function list_page_objects(params: PageObjectListParams = {}): Promise<PageObjectListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/page-objects${q ? `?${q}` : ''}`);
}
export async function create_page_object(data: PageObjectCreate): Promise<PageObjectResponse> {
  return request('/api/v1/page-objects', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_page_object(id: string): Promise<PageObjectResponse> {
  return request(`/api/v1/page-objects/${id}`);
}
export async function update_page_object(id: string, data: PageObjectUpdate): Promise<PageObjectResponse> {
  return request(`/api/v1/page-objects/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_page_object(id: string): Promise<void> {
  return request(`/api/v1/page-objects/${id}`, { method: 'DELETE' });
}
export async function list_selenium_tests(params: SeleniumTestListParams = {}): Promise<SeleniumTestListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/selenium-tests${q ? `?${q}` : ''}`);
}
export async function create_selenium_test(data: SeleniumTestCreate): Promise<SeleniumTestResponse> {
  return request('/api/v1/selenium-tests', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_selenium_test(id: string): Promise<SeleniumTestResponse> {
  return request(`/api/v1/selenium-tests/${id}`);
}
export async function update_selenium_test(id: string, data: SeleniumTestUpdate): Promise<SeleniumTestResponse> {
  return request(`/api/v1/selenium-tests/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_selenium_test(id: string): Promise<void> {
  return request(`/api/v1/selenium-tests/${id}`, { method: 'DELETE' });
}
export async function list_test_executions(params: TestExecutionListParams = {}): Promise<TestExecutionListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/test-executions${q ? `?${q}` : ''}`);
}
export async function create_test_execution(data: TestExecutionCreate): Promise<TestExecutionResponse> {
  return request('/api/v1/test-executions', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_test_execution(id: string): Promise<TestExecutionResponse> {
  return request(`/api/v1/test-executions/${id}`);
}
export async function delete_test_execution(id: string): Promise<void> {
  return request(`/api/v1/test-executions/${id}`, { method: 'DELETE' });
}
export async function list_defects(params: DefectListParams = {}): Promise<DefectListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/defects${q ? `?${q}` : ''}`);
}
export async function create_defect(data: DefectCreate): Promise<DefectResponse> {
  return request('/api/v1/defects', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_defect(id: string): Promise<DefectResponse> {
  return request(`/api/v1/defects/${id}`);
}
export async function update_defect(id: string, data: DefectUpdate): Promise<DefectResponse> {
  return request(`/api/v1/defects/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_defect(id: string): Promise<void> {
  return request(`/api/v1/defects/${id}`, { method: 'DELETE' });
}
export async function list_parity_validations(params: ParityValidationListParams = {}): Promise<ParityValidationListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/parity-validations${q ? `?${q}` : ''}`);
}
export async function create_parity_validation(data: ParityValidationCreate): Promise<ParityValidationResponse> {
  return request('/api/v1/parity-validations', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_parity_validation(id: string): Promise<ParityValidationResponse> {
  return request(`/api/v1/parity-validations/${id}`);
}
export async function delete_parity_validation(id: string): Promise<void> {
  return request(`/api/v1/parity-validations/${id}`, { method: 'DELETE' });
}
export async function list_team_members(params: TeamMemberListParams = {}): Promise<TeamMemberListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/team-members${q ? `?${q}` : ''}`);
}
export async function create_team_member(data: TeamMemberCreate): Promise<TeamMemberResponse> {
  return request('/api/v1/team-members', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_team_member(id: string): Promise<TeamMemberResponse> {
  return request(`/api/v1/team-members/${id}`);
}
export async function update_team_member(id: string, data: TeamMemberUpdate): Promise<TeamMemberResponse> {
  return request(`/api/v1/team-members/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_team_member(id: string): Promise<void> {
  return request(`/api/v1/team-members/${id}`, { method: 'DELETE' });
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  return request('/api/v1/dashboard/stats');
}
export async function get_migration_progress(): Promise<MigrationProgressResponse> {
  return request('/api/v1/dashboard/migration-progress');
}
export async function get_quality_metrics(days?: number): Promise<QualityMetricsResponse> {
  const q = days ? `?days=${days}` : '';
  return request(`/api/v1/dashboard/quality-metrics${q}`);
}
export async function list_documentation(params: DocumentationListParams = {}): Promise<DocumentationListResponse> {
  const q = buildParams(params);
  return request(`/api/v1/documentation${q ? `?${q}` : ''}`);
}
export async function create_documentation(data: DocumentationCreate): Promise<DocumentationResponse> {
  return request('/api/v1/documentation', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_documentation(id: string): Promise<DocumentationResponse> {
  return request(`/api/v1/documentation/${id}`);
}
export async function update_documentation(id: string, data: DocumentationUpdate): Promise<DocumentationResponse> {
  return request(`/api/v1/documentation/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_documentation(id: string): Promise<void> {
  return request(`/api/v1/documentation/${id}`, { method: 'DELETE' });
}