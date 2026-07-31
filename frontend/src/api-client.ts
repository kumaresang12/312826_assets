import type { WorkOrder, WorkOrderCreate, WorkOrderUpdate, WorkOrderListParams, WorkOrderListResponse, StartTestRequest, TestResult, TestResultCreate, TestResultListParams, TestResultListResponse, Inspection, InspectionCreate, InspectionUpdate, CompleteInspectionRequest, InspectionListParams, InspectionListResponse, Defect, DefectCreate, DefectUpdate, DefectDispositionRequest, DefectListParams, DefectListResponse, SerialNumber, QuarantineRequest, ReleaseRequest, SerialNumberListParams, SerialNumberListResponse, PackVerification, PackVerificationCreate, PackVerificationListParams, PackVerificationListResponse, DefectCode, DefectCodeCreate, DefectCodeUpdate, DefectCodeListParams, DefectCodeListResponse, DashboardMetrics, DefectSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function buildParams<T extends object>(params: T): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q.toString();
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_work_orders(params: WorkOrderListParams = {}): Promise<WorkOrderListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/work-orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_work_order(data: WorkOrderCreate): Promise<WorkOrder> {
  const res = await fetch(`${BASE}/api/v1/work-orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_work_order(id: string): Promise<WorkOrder> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_work_order(id: string, data: WorkOrderUpdate): Promise<WorkOrder> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function start_work_order_test(id: string, data: StartTestRequest): Promise<WorkOrder> {
  const res = await fetch(`${BASE}/api/v1/work-orders/${id}/start-test`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_test_results(params: TestResultListParams = {}): Promise<TestResultListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/test-results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_result(data: TestResultCreate): Promise<TestResult> {
  const res = await fetch(`${BASE}/api/v1/test-results`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_result(id: string): Promise<TestResult> {
  const res = await fetch(`${BASE}/api/v1/test-results/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_inspections(params: InspectionListParams = {}): Promise<InspectionListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/inspections?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_inspection(data: InspectionCreate): Promise<Inspection> {
  const res = await fetch(`${BASE}/api/v1/inspections`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_inspection(id: string): Promise<Inspection> {
  const res = await fetch(`${BASE}/api/v1/inspections/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_inspection(id: string, data: InspectionUpdate): Promise<Inspection> {
  const res = await fetch(`${BASE}/api/v1/inspections/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function complete_inspection(id: string, data: CompleteInspectionRequest): Promise<Inspection> {
  const res = await fetch(`${BASE}/api/v1/inspections/${id}/complete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_defects(params: DefectListParams = {}): Promise<DefectListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/defects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_defect(data: DefectCreate): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect(id: string): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_defect(id: string, data: DefectUpdate): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function disposition_defect(id: string, data: DefectDispositionRequest): Promise<Defect> {
  const res = await fetch(`${BASE}/api/v1/defects/${id}/disposition`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_serial_numbers(params: SerialNumberListParams = {}): Promise<SerialNumberListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/serial-numbers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_serial_number(id: string): Promise<SerialNumber> {
  const res = await fetch(`${BASE}/api/v1/serial-numbers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function quarantine_serial_number(id: string, data: QuarantineRequest): Promise<SerialNumber> {
  const res = await fetch(`${BASE}/api/v1/serial-numbers/${id}/quarantine`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function release_serial_number(id: string, data: ReleaseRequest): Promise<SerialNumber> {
  const res = await fetch(`${BASE}/api/v1/serial-numbers/${id}/release`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_pack_verifications(params: PackVerificationListParams = {}): Promise<PackVerificationListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/pack-verifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_pack_verification(data: PackVerificationCreate): Promise<PackVerification> {
  const res = await fetch(`${BASE}/api/v1/pack-verifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_defect_codes(params: DefectCodeListParams = {}): Promise<DefectCodeListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/defect-codes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_defect_code(data: DefectCodeCreate): Promise<DefectCode> {
  const res = await fetch(`${BASE}/api/v1/defect-codes`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect_code(id: string): Promise<DefectCode> {
  const res = await fetch(`${BASE}/api/v1/defect-codes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_defect_code(id: string, data: DefectCodeUpdate): Promise<DefectCode> {
  const res = await fetch(`${BASE}/api/v1/defect-codes/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_defect_code(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/defect-codes/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_metrics(shift?: string): Promise<DashboardMetrics> {
  const q = shift ? `?shift=${shift}` : '';
  const res = await fetch(`${BASE}/api/v1/dashboard/metrics${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_defect_summary(shift?: string): Promise<DefectSummary> {
  const q = shift ? `?shift=${shift}` : '';
  const res = await fetch(`${BASE}/api/v1/dashboard/defect-summary${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}