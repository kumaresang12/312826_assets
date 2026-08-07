export const ONBOARDING_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed'] as const;
export type OnboardingStatus = typeof ONBOARDING_STATUS_OPTIONS[number];
export const ROLE_PACKAGE_OPTIONS = ['standard_user', 'developer', 'manager', 'executive', 'contractor'] as const;
export type RolePackage = typeof ROLE_PACKAGE_OPTIONS[number];
export const SYSTEM_TYPE_OPTIONS = ['okta', 'azure_ad', 'microsoft_365', 'salesforce', 'sap_erp', 'vpn', 'badge'] as const;
export type SystemType = typeof SYSTEM_TYPE_OPTIONS[number];
export const PROVISIONING_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed', 'retrying'] as const;
export type ProvisioningStatus = typeof PROVISIONING_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const CHECK_TYPE_OPTIONS = ['background_check', 'i9_verification', 'drug_screen', 'offer_letter', 'budget_approval'] as const;
export type CheckType = typeof CHECK_TYPE_OPTIONS[number];
export const COMPLIANCE_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'expired'] as const;
export type ComplianceStatus = typeof COMPLIANCE_STATUS_OPTIONS[number];
export interface EmployeeResponse {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  job_title: string;
  manager_name: string | null;
  start_date: string;
  work_location: string | null;
  role_package: RolePackage;
  onboarding_status: OnboardingStatus;
  day1_readiness_score: number | null;
  created_at: string;
  updated_at: string;
}
export interface EmployeeCreate {
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  job_title: string;
  manager_name?: string | null;
  start_date: string;
  work_location?: string | null;
  role_package: RolePackage;
}
export interface EmployeeUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  department?: string;
  job_title?: string;
  manager_name?: string | null;
  start_date?: string;
  work_location?: string | null;
  role_package?: RolePackage;
  onboarding_status?: OnboardingStatus;
}
export interface EmployeeListParams {
  search?: string;
  status?: OnboardingStatus;
  department?: string;
  sort_by?: 'first_name' | 'last_name' | 'start_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProvisioningTaskResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  system_type: SystemType;
  status: ProvisioningStatus;
  priority: Priority;
  retry_count: number;
  max_retries: number;
  notes: string | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ProvisioningTaskCreate {
  employee_id: string;
  system_type: SystemType;
  priority?: Priority;
  notes?: string | null;
}
export interface ProvisioningTaskUpdate {
  status?: ProvisioningStatus;
  priority?: Priority;
  notes?: string | null;
  error_message?: string | null;
}
export interface ProvisioningTaskListParams {
  employee_id?: string;
  system_type?: SystemType;
  status?: ProvisioningStatus;
  sort_by?: 'system_type' | 'status' | 'created_at' | 'completed_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProvisioningTaskListResponse {
  items: ProvisioningTaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComplianceCheckResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  check_type: CheckType;
  status: ComplianceStatus;
  due_date: string;
  completed_date: string | null;
  vendor_name: string | null;
  notes: string | null;
  verification_result: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface ComplianceCheckCreate {
  employee_id: string;
  check_type: CheckType;
  due_date: string;
  vendor_name?: string | null;
  notes?: string | null;
}
export interface ComplianceCheckUpdate {
  status?: ComplianceStatus;
  due_date?: string;
  completed_date?: string | null;
  vendor_name?: string | null;
  notes?: string | null;
  verification_result?: string | null;
}
export interface ComplianceCheckListParams {
  employee_id?: string;
  check_type?: CheckType;
  status?: ComplianceStatus;
  sort_by?: 'check_type' | 'status' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ComplianceCheckListResponse {
  items: ComplianceCheckResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_employees_onboarding: number;
  pending_employees: number;
  in_progress_employees: number;
  completed_employees: number;
  failed_employees: number;
  day1_readiness_rate: number;
  pending_provisioning_tasks: number;
  failed_provisioning_tasks: number;
  overdue_compliance_checks: number;
  avg_provisioning_time_hours: number;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}