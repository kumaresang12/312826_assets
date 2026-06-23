import type {
  ForecastResponse,
  ForecastCreate,
  ForecastUpdate,
  ForecastVersionResponse,
  ForecastVersionCreate,
  ForecastVersionUpdate,
  TestCaseResponse,
  TestCaseCreate,
  TestCaseUpdate,
  TestExecutionCreate,
  DashboardSummary,
  PaginatedResponse,
  ForecastListParams,
  TestCaseListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_forecasts(params: ForecastListParams = {}): Promise<PaginatedResponse<ForecastResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/forecasts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_forecast(data: ForecastCreate): Promise<ForecastResponse> {
  const res = await fetch(`${BASE}/api/v1/forecasts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_forecast(forecast_id: string): Promise<ForecastResponse> {
  const res = await fetch(`${BASE}/api/v1/forecasts/${forecast_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_forecast(forecast_id: string, data: ForecastUpdate): Promise<ForecastResponse> {
  const res = await fetch(`${BASE}/api/v1/forecasts/${forecast_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_forecast(forecast_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/forecasts/${forecast_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_forecast_versions(forecast_id: string, page = 1, page_size = 20): Promise<PaginatedResponse<ForecastVersionResponse>> {
  const q = new URLSearchParams({ page: String(page), page_size: String(page_size) });
  const res = await fetch(`${BASE}/api/v1/forecasts/${forecast_id}/versions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_forecast_version(forecast_id: string, data: ForecastVersionCreate): Promise<ForecastVersionResponse> {
  const res = await fetch(`${BASE}/api/v1/forecasts/${forecast_id}/versions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_forecast_version(version_id: string): Promise<ForecastVersionResponse> {
  const res = await fetch(`${BASE}/api/v1/forecast-versions/${version_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_forecast_version(version_id: string, data: ForecastVersionUpdate): Promise<ForecastVersionResponse> {
  const res = await fetch(`${BASE}/api/v1/forecast-versions/${version_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_forecast_version(version_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/forecast-versions/${version_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_cases(params: TestCaseListParams = {}): Promise<PaginatedResponse<TestCaseResponse>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-cases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_case(data: TestCaseCreate): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_case(test_case_id: string): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${test_case_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_case(test_case_id: string, data: TestCaseUpdate): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${test_case_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_case(test_case_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${test_case_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function execute_test_case(test_case_id: string, data: TestExecutionCreate): Promise<TestCaseResponse> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${test_case_id}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}