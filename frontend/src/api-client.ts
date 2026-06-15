import type {
  DashboardSummaryResponse,
  VelocityResponse,
  WaveResponse,
  WaveCreateRequest,
  WaveUpdateRequest,
  ApplicationListResponse,
  ApplicationResponse,
  ApplicationCreateRequest,
  ApplicationUpdateRequest,
  ComponentListResponse,
  ComponentResponse,
  ComponentCreateRequest,
  ComponentUpdateRequest,
  MigrationStartRequest,
  MigrationTaskResponse,
  FeatureFlagListResponse,
  FeatureFlagResponse,
  FeatureFlagCreateRequest,
  FeatureFlagUpdateRequest,
  RolloutUpdateRequest,
  TestSuiteListResponse,
  TestSuiteResponse,
  TestSuiteCreateRequest,
  TestSuiteUpdateRequest,
  TestRunResponse,
  TestRunListResponse,
  DependencyListResponse,
  DependencyResponse,
  DependencyCreateRequest,
  DependencyUpdateRequest,
  TeamMemberListResponse,
  TeamMemberResponse,
  TeamMemberCreateRequest,
  TeamMemberUpdateRequest,
  TrainingModuleResponse,
  TrainingModuleCreateRequest,
  TrainingModuleUpdateRequest,
  TrainingProgressListResponse,
  TrainingProgressResponse,
  TrainingProgressCreateRequest,
  TrainingProgressUpdateRequest,
  QualityGateResponse,
  QualityGateCreateRequest,
  QualityGateUpdateRequest,
  QualityCheckListResponse,
  QualityCheckResponse,
  QualityCheckRunRequest,
  MigrationTaskListResponse,
  MigrationTaskCreateRequest,
  MigrationTaskUpdateRequest,
  TaskStatusUpdateRequest,
  DecommissionRecordListResponse,
  DecommissionRecordResponse,
  DecommissionRecordCreateRequest,
  DecommissionRecordUpdateRequest,
  RollbackRequest,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration_velocity(params: { period?: 'week' | 'month' | 'quarter' } = {}): Promise<VelocityResponse> {
  const q = new URLSearchParams();
  if (params.period) q.set('period', params.period);
  const res = await fetch(`${BASE}/api/v1/dashboard/velocity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_waves(params: { status?: string; sort_by?: string; order?: string } = {}): Promise<WaveResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/waves?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_wave(data: WaveCreateRequest): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_wave(wave_id: string): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_wave(wave_id: string, data: WaveUpdateRequest): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_wave(wave_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_applications(params: {
  search?: string;
  wave_id?: string;
  status?: string;
  priority?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_application(data: ApplicationCreateRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_application(application_id: string, data: ApplicationUpdateRequest): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_application(application_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_components(params: {
  search?: string;
  application_id?: string;
  framework?: string;
  status?: string;
  component_type?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_component(data: ComponentCreateRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_component(component_id: string): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_component(component_id: string, data: ComponentUpdateRequest): Promise<ComponentResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_component(component_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function start_component_migration(component_id: string, data: MigrationStartRequest): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}/migrate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_feature_flags(params: {
  search?: string;
  status?: string;
  component_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<FeatureFlagListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/feature-flags?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_feature_flag(data: FeatureFlagCreateRequest): Promise<FeatureFlagResponse> {
  const res = await fetch(`${BASE}/api/v1/feature-flags`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_feature_flag(flag_id: string): Promise<FeatureFlagResponse> {
  const res = await fetch(`${BASE}/api/v1/feature-flags/${flag_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_feature_flag(flag_id: string, data: FeatureFlagUpdateRequest): Promise<FeatureFlagResponse> {
  const res = await fetch(`${BASE}/api/v1/feature-flags/${flag_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_feature_flag(flag_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/feature-flags/${flag_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_flag_rollout(flag_id: string, data: RolloutUpdateRequest): Promise<FeatureFlagResponse> {
  const res = await fetch(`${BASE}/api/v1/feature-flags/${flag_id}/rollout`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_suites(params: {
  search?: string;
  component_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<TestSuiteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/test-suites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_suite(data: TestSuiteCreateRequest): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_suite(suite_id: string): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${suite_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test_suite(suite_id: string, data: TestSuiteUpdateRequest): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${suite_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_suite(suite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${suite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function run_test_suite(suite_id: string): Promise<TestRunResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${suite_id}/run`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_runs(params: {
  suite_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<TestRunListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/test-runs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_run(run_id: string): Promise<TestRunResponse> {
  const res = await fetch(`${BASE}/api/v1/test-runs/${run_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dependencies(params: {
  component_id?: string;
  dependency_type?: string;
  is_blocking?: boolean;
  page?: number;
  page_size?: number;
} = {}): Promise<DependencyListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/dependencies?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_dependency(data: DependencyCreateRequest): Promise<DependencyResponse> {
  const res = await fetch(`${BASE}/api/v1/dependencies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dependency(dependency_id: string): Promise<DependencyResponse> {
  const res = await fetch(`${BASE}/api/v1/dependencies/${dependency_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_dependency(dependency_id: string, data: DependencyUpdateRequest): Promise<DependencyResponse> {
  const res = await fetch(`${BASE}/api/v1/dependencies/${dependency_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_dependency(dependency_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/dependencies/${dependency_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_team_members(params: {
  search?: string;
  role?: string;
  react_skill_level?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<TeamMemberListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/team-members?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_team_member(data: TeamMemberCreateRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_team_member(member_id: string): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_team_member(member_id: string, data: TeamMemberUpdateRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_team_member(member_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/team-members/${member_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_training_modules(params: {
  search?: string;
  skill_level?: string;
  category?: string;
  sort_by?: string;
  order?: string;
} = {}): Promise<TrainingModuleResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/training-modules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_training_module(data: TrainingModuleCreateRequest): Promise<TrainingModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/training-modules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_training_module(module_id: string): Promise<TrainingModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/training-modules/${module_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_training_module(module_id: string, data: TrainingModuleUpdateRequest): Promise<TrainingModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/training-modules/${module_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_training_module(module_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/training-modules/${module_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_training_progress(params: {
  member_id?: string;
  module_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<TrainingProgressListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/training-progress?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_training_progress(data: TrainingProgressCreateRequest): Promise<TrainingProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/training-progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_training_progress_detail(progress_id: string): Promise<TrainingProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/training-progress/${progress_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_training_progress(progress_id: string, data: TrainingProgressUpdateRequest): Promise<TrainingProgressResponse> {
  const res = await fetch(`${BASE}/api/v1/training-progress/${progress_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_quality_gates(params: {
  wave_id?: string;
  gate_type?: string;
} = {}): Promise<QualityGateResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/quality-gates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_quality_gate(data: QualityGateCreateRequest): Promise<QualityGateResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-gates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_quality_gate(gate_id: string): Promise<QualityGateResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-gates/${gate_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_quality_gate(gate_id: string, data: QualityGateUpdateRequest): Promise<QualityGateResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-gates/${gate_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_quality_gate(gate_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/quality-gates/${gate_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_quality_checks(params: {
  gate_id?: string;
  component_id?: string;
  passed?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<QualityCheckListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/quality-checks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function run_quality_check(data: QualityCheckRunRequest): Promise<QualityCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_quality_check(check_id: string): Promise<QualityCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-checks/${check_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration_tasks(params: {
  wave_id?: string;
  component_id?: string;
  assignee_id?: string;
  status?: string;
  priority?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<MigrationTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/migration-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_migration_task(data: MigrationTaskCreateRequest): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration_task(task_id: string): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_migration_task(task_id: string, data: MigrationTaskUpdateRequest): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_migration_task(task_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_task_status(task_id: string, data: TaskStatusUpdateRequest): Promise<MigrationTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_decommission_records(params: {
  component_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<DecommissionRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${BASE}/api/v1/decommission-records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_decommission_record(data: DecommissionRecordCreateRequest): Promise<DecommissionRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/decommission-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_decommission_record(record_id: string): Promise<DecommissionRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/decommission-records/${record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_decommission_record(record_id: string, data: DecommissionRecordUpdateRequest): Promise<DecommissionRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/decommission-records/${record_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function execute_decommission(record_id: string): Promise<DecommissionRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/decommission-records/${record_id}/execute`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function rollback_decommission(record_id: string, data: RollbackRequest): Promise<DecommissionRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/decommission-records/${record_id}/rollback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}