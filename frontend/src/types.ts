export const WORKER_TYPE_OPTIONS = ['FTE', 'Contractor', 'Temporary', 'Intern'] as const;
export type WorkerType = typeof WORKER_TYPE_OPTIONS[number];
export const WORKER_STATUS_OPTIONS = ['Not Started', 'In Progress', 'At Risk', 'Blocked', 'Complete'] as const;
export type WorkerStatus = typeof WORKER_STATUS_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['Pending', 'Uploaded', 'Verified', 'Rejected', 'Expired'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const EQUIPMENT_STATUS_OPTIONS = ['Pending', 'Ordered', 'Shipped', 'Delivered', 'Cancelled'] as const;
export type EquipmentStatus = typeof EQUIPMENT_STATUS_OPTIONS[number];
export const ORIENTATION_STATUS_OPTIONS = ['Scheduled', 'Completed', 'Missed', 'Cancelled'] as const;
export type OrientationStatus = typeof ORIENTATION_STATUS_OPTIONS[number];
export const ALERT_TYPE_OPTIONS = ['document_overdue', 'document_expiring', 'equipment_delayed', 'orientation_missed'] as const;
export type AlertType = typeof ALERT_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export interface Worker {
  id: string;
  name: string;
  email: string;
  worker_type: WorkerType;
  start_date: string;
  manager_name: string;
  manager_email: string;
  department?: string;
  status: WorkerStatus;
  progress_percent: number;
  created_at: string;
  updated_at: string;
}
export interface WorkerCreate {
  name: string;
  email: string;
  worker_type: WorkerType;
  start_date: string;
  manager_name: string;
  manager_email: string;
  department?: string;
}
export interface WorkerUpdate {
  name?: string;
  email?: string;
  worker_type?: WorkerType;
  start_date?: string;
  manager_name?: string;
  manager_email?: string;
  department?: string;
  status?: WorkerStatus;
}
export interface WorkerListParams {
  search?: string;
  worker_type?: WorkerType;
  status?: WorkerStatus;
  manager_id?: string;
  sort_by?: 'name' | 'start_date' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WorkerListResponse {
  items: Worker[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WorkerProgress {
  worker_id: string;
  worker_name: string;
  overall_progress_percent: number;
  documents_total: number;
  documents_completed: number;
  equipment_total: number;
  equipment_delivered: number;
  orientation_total: number;
  orientation_completed: number;
  status: WorkerStatus;
}
export interface Document {
  id: string;
  worker_id: string;
  worker_name: string;
  document_name: string;
  description?: string;
  due_date: string;
  expiry_date: string | null;
  status: DocumentStatus;
  file_url: string | null;
  is_overdue: boolean;
  is_expiring_soon: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  worker_id: string;
  document_name: string;
  description?: string;
  due_date: string;
  expiry_date?: string | null;
  notes?: string | null;
}
export interface DocumentUpdate {
  document_name?: string;
  description?: string;
  due_date?: string;
  expiry_date?: string | null;
  status?: DocumentStatus;
  file_url?: string | null;
  notes?: string | null;
}
export interface DocumentListParams {
  worker_id?: string;
  status?: DocumentStatus;
  expiring_within_days?: number;
  overdue?: boolean;
  sort_by?: 'document_name' | 'due_date' | 'expiry_date' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: Document[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EquipmentRequest {
  id: string;
  worker_id: string;
  worker_name: string;
  item_name: string;
  item_description?: string;
  status: EquipmentStatus;
  requested_date: string;
  ordered_date: string | null;
  shipped_date: string | null;
  delivered_date: string | null;
  tracking_number: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface EquipmentRequestCreate {
  worker_id: string;
  item_name: string;
  item_description?: string;
  requested_date: string;
  notes?: string | null;
}
export interface EquipmentRequestUpdate {
  item_name?: string;
  item_description?: string;
  status?: EquipmentStatus;
  ordered_date?: string | null;
  shipped_date?: string | null;
  delivered_date?: string | null;
  tracking_number?: string | null;
  notes?: string | null;
}
export interface EquipmentRequestListParams {
  worker_id?: string;
  status?: EquipmentStatus;
  search?: string;
  sort_by?: 'item_name' | 'status' | 'requested_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EquipmentRequestListResponse {
  items: EquipmentRequest[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface OrientationTask {
  id: string;
  worker_id: string;
  worker_name: string;
  task_name: string;
  description?: string;
  scheduled_date: string;
  scheduled_time: string;
  location: string | null;
  status: OrientationStatus;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface OrientationTaskCreate {
  worker_id: string;
  task_name: string;
  description?: string;
  scheduled_date: string;
  scheduled_time: string;
  location?: string | null;
  notes?: string | null;
}
export interface OrientationTaskUpdate {
  task_name?: string;
  description?: string;
  scheduled_date?: string;
  scheduled_time?: string;
  location?: string | null;
  status?: OrientationStatus;
  notes?: string | null;
}
export interface OrientationTaskListParams {
  worker_id?: string;
  status?: OrientationStatus;
  scheduled_from?: string;
  scheduled_to?: string;
  sort_by?: 'task_name' | 'scheduled_date' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface OrientationTaskListResponse {
  items: OrientationTask[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_workers: number;
  workers_not_started: number;
  workers_in_progress: number;
  workers_at_risk: number;
  workers_blocked: number;
  workers_complete: number;
  documents_pending: number;
  documents_overdue: number;
  documents_expiring_soon: number;
  equipment_pending: number;
  orientation_scheduled: number;
}
export interface Alert {
  id: string;
  alert_type: AlertType;
  severity: Severity;
  worker_id: string;
  worker_name: string;
  message: string;
  related_item_id: string;
  related_item_name: string;
  created_at: string;
}
export interface AlertListParams {
  page?: number;
  page_size?: number;
}
export interface AlertListResponse {
  items: Alert[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}