export const WORK_ORDER_STATUS_OPTIONS = ['Queued', 'Active', 'On Hold', 'Complete', 'Cancelled'] as const;
export type WorkOrderStatus = typeof WORK_ORDER_STATUS_OPTIONS[number];
export const HOLD_REASON_OPTIONS = ['Material Shortage', 'Quality Issue', 'Equipment Down', 'Scheduling Conflict', 'Other'] as const;
export type HoldReason = typeof HOLD_REASON_OPTIONS[number];
export const SIGNOFF_STATUS_OPTIONS = ['Pending', 'Complete', 'Skipped'] as const;
export type SignoffStatus = typeof SIGNOFF_STATUS_OPTIONS[number];
export const QUALITY_RESULT_OPTIONS = ['Pass', 'Fail', 'Conditional'] as const;
export type QualityResult = typeof QUALITY_RESULT_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['Minor', 'Major', 'Critical'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DISPOSITION_OPTIONS = ['Rework', 'Scrap', 'Use As Is'] as const;
export type Disposition = typeof DISPOSITION_OPTIONS[number];
export const MATERIAL_ISSUE_STATUS_OPTIONS = ['Open', 'Assigned', 'Resolved', 'Cancelled'] as const;
export type MaterialIssueStatus = typeof MATERIAL_ISSUE_STATUS_OPTIONS[number];
export const ISSUE_TYPE_OPTIONS = ['Shortage', 'Defect', 'Wrong Part'] as const;
export type IssueType = typeof ISSUE_TYPE_OPTIONS[number];
export const DEFECT_CATEGORY_OPTIONS = ['Assembly', 'Material', 'Cosmetic'] as const;
export type DefectCategory = typeof DEFECT_CATEGORY_OPTIONS[number];

export interface WorkOrderResponse {
  id: string;
  wo_number: string;
  part_number: string;
  part_description: string;
  quantity_ordered: number;
  quantity_produced: number;
  quantity_scrapped: number;
  status: WorkOrderStatus;
  priority: number;
  scheduled_start: string;
  scheduled_end: string;
  actual_start: string | null;
  actual_end: string | null;
  line_id: string;
  supervisor_id: string | null;
  hold_reason: string | null;
  bom_revision: string;
  routing: string;
  progress_percent: number;
  created_at: string;
  updated_at: string;
}

export interface WorkOrderCreate {
  wo_number: string;
  part_number: string;
  part_description?: string;
  quantity_ordered: number;
  priority: number;
  scheduled_start: string;
  scheduled_end?: string;
  line_id: string;
  bom_revision?: string;
  routing?: string;
}

export interface WorkOrderUpdate {
  part_description?: string;
  quantity_ordered?: number;
  priority?: number;
  scheduled_start?: string;
  scheduled_end?: string;
  supervisor_id?: string;
  hold_reason?: string;
}

export interface WorkOrderListParams {
  status?: string;
  priority?: number;
  line_id?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface WorkOrderListResponse {
  items: WorkOrderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface StationSignoffResponse {
  id: string;
  work_order_id: string;
  wo_number: string;
  station_id: string;
  sequence_number: number;
  operator_id: string;
  timestamp: string;
  status: SignoffStatus;
  duration_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface StationSignoffCreate {
  work_order_id: string;
  station_id: string;
  sequence_number: number;
  operator_id: string;
  duration_minutes?: number;
}

export interface StationSignoffUpdate {
  status?: SignoffStatus;
  duration_minutes?: number;
}

export interface StationSignoffListParams {
  work_order_id?: string;
  station_id?: string;
  operator_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface StationSignoffListResponse {
  items: StationSignoffResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface QualityCheckResponse {
  id: string;
  work_order_id: string;
  wo_number: string;
  inspector_id: string;
  timestamp: string;
  checkpoint_id: string;
  result: QualityResult;
  defect_code_id: string | null;
  defect_code: string | null;
  defect_description: string | null;
  defect_severity: DefectSeverity | null;
  disposition: Disposition | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface QualityCheckCreate {
  work_order_id: string;
  inspector_id: string;
  checkpoint_id: string;
  result: QualityResult;
  defect_code_id?: string | null;
  defect_severity?: DefectSeverity | null;
  disposition?: Disposition | null;
  notes?: string;
}

export interface QualityCheckUpdate {
  result?: QualityResult;
  defect_code_id?: string | null;
  defect_severity?: DefectSeverity | null;
  disposition?: Disposition | null;
  notes?: string;
}

export interface QualityCheckListParams {
  work_order_id?: string;
  result?: string;
  defect_severity?: string;
  disposition?: string;
  inspector_id?: string;
  page?: number;
  page_size?: number;
}

export interface QualityCheckListResponse {
  items: QualityCheckResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MaterialIssueResponse {
  id: string;
  work_order_id: string;
  wo_number: string;
  part_number: string;
  station_id: string;
  reported_by: string;
  reported_time: string;
  issue_type: IssueType;
  status: MaterialIssueStatus;
  assigned_to: string | null;
  resolved_time: string | null;
  resolution_notes: string | null;
  notes: string;
  age_hours: number;
  created_at: string;
  updated_at: string;
}

export interface MaterialIssueCreate {
  work_order_id: string;
  part_number: string;
  station_id: string;
  reported_by: string;
  issue_type: IssueType;
  notes?: string;
}

export interface MaterialIssueUpdate {
  status?: MaterialIssueStatus;
  assigned_to?: string;
  notes?: string;
}

export interface MaterialIssueListParams {
  work_order_id?: string;
  status?: string;
  issue_type?: string;
  station_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface MaterialIssueListResponse {
  items: MaterialIssueResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DefectCodeResponse {
  id: string;
  code: string;
  description: string;
  category: DefectCategory;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DefectCodeCreate {
  code: string;
  description: string;
  category: DefectCategory;
  is_active?: boolean;
}

export interface DefectCodeUpdate {
  description?: string;
  category?: DefectCategory;
  is_active?: boolean;
}

export interface DefectCodeListParams {
  category?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}

export interface DefectCodeListResponse {
  items: DefectCodeResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardSummary {
  active_work_orders: number;
  queued_work_orders: number;
  on_hold_work_orders: number;
  completed_today: number;
  units_produced_today: number;
  units_scrapped_today: number;
  open_material_issues: number;
  open_quality_holds: number;
  first_pass_yield_percent: number;
}