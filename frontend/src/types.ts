export const WORK_ORDER_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'on_hold'] as const;
export type WorkOrderStatus = typeof WORK_ORDER_STATUS_OPTIONS[number];
export const STATION_OPTIONS = ['final_test', 'pack'] as const;
export type Station = typeof STATION_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'normal', 'high', 'urgent'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['pass', 'fail', 'pending'] as const;
export type TestResultStatus = typeof TEST_RESULT_OPTIONS[number];
export const INSPECTION_STATUS_OPTIONS = ['pending', 'in_progress', 'completed'] as const;
export type InspectionStatus = typeof INSPECTION_STATUS_OPTIONS[number];
export const CHECKLIST_RESULT_OPTIONS = ['pass', 'fail', 'na', 'pending'] as const;
export type ChecklistResult = typeof CHECKLIST_RESULT_OPTIONS[number];
export const SEVERITY_OPTIONS = ['critical', 'major', 'minor'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'contained', 'resolved'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const DISPOSITION_OPTIONS = ['pending', 'rework', 'scrap', 'use_as_is'] as const;
export type Disposition = typeof DISPOSITION_OPTIONS[number];
export const SERIAL_STATUS_OPTIONS = ['pending', 'testing', 'passed', 'failed', 'on_hold', 'packed', 'shipped'] as const;
export type SerialStatus = typeof SERIAL_STATUS_OPTIONS[number];
export const PACK_STATUS_OPTIONS = ['verified', 'rejected'] as const;
export type PackStatus = typeof PACK_STATUS_OPTIONS[number];
export const SHIFT_OPTIONS = ['current', 'day', 'night'] as const;
export type Shift = typeof SHIFT_OPTIONS[number];
export interface WorkOrder {
  id: string;
  wo_number: string;
  product_code: string;
  product_name: string;
  quantity: number;
  completed_quantity: number;
  status: WorkOrderStatus;
  current_station: Station;
  priority: Priority;
  scheduled_date: string;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorkOrderCreate {
  wo_number: string;
  product_code: string;
  product_name: string;
  quantity: number;
  priority?: Priority;
  scheduled_date: string;
}
export interface WorkOrderUpdate {
  status?: WorkOrderStatus;
  current_station?: Station;
  priority?: Priority;
  scheduled_date?: string;
}
export interface WorkOrderListParams {
  status?: string;
  station?: string;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface WorkOrderListResponse {
  items: WorkOrder[];
  total: number;
  page: number;
  page_size: number;
}
export interface StartTestRequest {
  operator_id: string;
  serial_number: string;
}
export interface TestResult {
  id: string;
  work_order_id: string;
  serial_number: string;
  voltage: number;
  voltage_min: number;
  voltage_max: number;
  current: number;
  current_min: number;
  current_max: number;
  resistance: number;
  resistance_min: number;
  resistance_max: number;
  result: TestResultStatus;
  test_equipment_id: string;
  operator_id: string;
  tested_at: string;
  created_at: string;
  updated_at: string;
}
export interface TestResultCreate {
  work_order_id: string;
  serial_number: string;
  voltage: number;
  voltage_min?: number;
  voltage_max?: number;
  current: number;
  current_min?: number;
  current_max?: number;
  resistance: number;
  resistance_min?: number;
  resistance_max?: number;
  test_equipment_id?: string;
  operator_id: string;
}
export interface TestResultListParams {
  work_order_id?: string;
  serial_number?: string;
  result?: string;
  page?: number;
  page_size?: number;
}
export interface TestResultListResponse {
  items: TestResult[];
  total: number;
  page: number;
  page_size: number;
}
export interface ChecklistItem {
  item_number: number;
  description: string;
  result: ChecklistResult;
  photo_url: string | null;
  notes: string | null;
}
export interface Inspection {
  id: string;
  work_order_id: string;
  serial_number: string;
  status: InspectionStatus;
  checklist_items: ChecklistItem[];
  overall_result: TestResultStatus | null;
  operator_id: string;
  signature_timestamp: string | null;
  signature_meaning: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface InspectionCreate {
  work_order_id: string;
  serial_number: string;
  operator_id: string;
}
export interface InspectionUpdate {
  checklist_items?: ChecklistItem[];
  notes?: string | null;
}
export interface CompleteInspectionRequest {
  operator_id: string;
  password: string;
  signature_meaning: string;
}
export interface InspectionListParams {
  work_order_id?: string;
  serial_number?: string;
  status?: string;
  page?: number;
  page_size?: number;
}
export interface InspectionListResponse {
  items: Inspection[];
  total: number;
  page: number;
  page_size: number;
}
export interface Defect {
  id: string;
  defect_number: string;
  work_order_id: string;
  serial_number: string;
  defect_code: string;
  defect_description: string;
  severity: Severity;
  status: DefectStatus;
  disposition: Disposition | null;
  containment_action: string | null;
  photo_url: string | null;
  reported_by: string;
  approved_by: string | null;
  approval_timestamp: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  work_order_id: string;
  serial_number: string;
  defect_code: string;
  defect_description?: string;
  severity: Severity;
  photo_url?: string | null;
  reported_by: string;
}
export interface DefectUpdate {
  defect_description?: string;
  containment_action?: string | null;
  photo_url?: string | null;
}
export interface DefectDispositionRequest {
  disposition: 'rework' | 'scrap' | 'use_as_is';
  approved_by: string;
  password: string;
  notes?: string | null;
}
export interface DefectListParams {
  work_order_id?: string;
  serial_number?: string;
  severity?: string;
  status?: string;
  defect_code?: string;
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: Defect[];
  total: number;
  page: number;
  page_size: number;
}
export interface SerialNumber {
  id: string;
  serial_number: string;
  work_order_id: string;
  product_code: string;
  status: SerialStatus;
  is_quarantined: boolean;
  quarantine_reason: string | null;
  quarantined_at: string | null;
  quarantined_by: string | null;
  released_at: string | null;
  released_by: string | null;
  container_barcode: string | null;
  created_at: string;
  updated_at: string;
}
export interface QuarantineRequest {
  reason: string;
  quarantined_by: string;
}
export interface ReleaseRequest {
  released_by: string;
  password: string;
  notes?: string | null;
}
export interface SerialNumberListParams {
  work_order_id?: string;
  search?: string;
  status?: string;
  is_quarantined?: boolean;
  page?: number;
  page_size?: number;
}
export interface SerialNumberListResponse {
  items: SerialNumber[];
  total: number;
  page: number;
  page_size: number;
}
export interface PackVerification {
  id: string;
  serial_number_id: string;
  serial_number: string;
  work_order_id: string;
  container_barcode: string;
  status: PackStatus;
  rejection_reason: string | null;
  operator_id: string;
  verified_at: string;
  created_at: string;
}
export interface PackVerificationCreate {
  serial_number: string;
  container_barcode: string;
  operator_id: string;
}
export interface PackVerificationListParams {
  work_order_id?: string;
  container_barcode?: string;
  status?: string;
  page?: number;
  page_size?: number;
}
export interface PackVerificationListResponse {
  items: PackVerification[];
  total: number;
  page: number;
  page_size: number;
}
export interface DefectCode {
  id: string;
  code: string;
  description: string;
  severity: Severity;
  category: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface DefectCodeCreate {
  code: string;
  description: string;
  severity: Severity;
  category: string;
  is_active?: boolean;
}
export interface DefectCodeUpdate {
  description?: string;
  severity?: Severity;
  category?: string;
  is_active?: boolean;
}
export interface DefectCodeListParams {
  severity?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface DefectCodeListResponse {
  items: DefectCode[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardMetrics {
  shift: string;
  units_tested: number;
  units_passed: number;
  units_failed: number;
  first_pass_yield: number;
  defect_count: number;
  units_packed: number;
  units_on_hold: number;
  last_updated: string;
}
export interface TopDefect {
  defect_code: string;
  description: string;
  count: number;
  severity: string;
}
export interface DefectsBySeverity {
  critical: number;
  major: number;
  minor: number;
}
export interface DefectSummary {
  shift: string;
  total_defects: number;
  top_defects: TopDefect[];
  defects_by_severity: DefectsBySeverity;
  last_updated: string;
}