export const POPULATION_OPTIONS = ['new_hire', 'people_manager', 'finance_accounting', 'it_security', 'sales_customer_facing', 'healthcare_clinical', 'general_employee', 'contractor_vendor'] as const;
export type Population = typeof POPULATION_OPTIONS[number];
export const LEARNER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type LearnerStatus = typeof LEARNER_STATUS_OPTIONS[number];
export const COURSE_CATEGORY_OPTIONS = ['security', 'privacy', 'ethics', 'safety', 'regulatory', 'hr_policy'] as const;
export type CourseCategory = typeof COURSE_CATEGORY_OPTIONS[number];
export const ASSIGNMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'overdue', 'exempted'] as const;
export type AssignmentStatus = typeof ASSIGNMENT_STATUS_OPTIONS[number];
export const TRIGGER_TYPE_OPTIONS = ['manual', 'new_hire', 'role_change', 'annual_recert', 'policy_update', 'manager_promotion'] as const;
export type TriggerType = typeof TRIGGER_TYPE_OPTIONS[number];
export const EXEMPTION_TYPE_OPTIONS = ['medical', 'role_based', 'technical', 'extended_leave'] as const;
export type ExemptionType = typeof EXEMPTION_TYPE_OPTIONS[number];
export const EXEMPTION_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'expired'] as const;
export type ExemptionStatus = typeof EXEMPTION_STATUS_OPTIONS[number];
export const CHANNEL_OPTIONS = ['email', 'sms', 'in_app', 'portal'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];
export const NOTIFICATION_STATUS_OPTIONS = ['pending', 'sent', 'delivered', 'failed', 'suppressed'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];
export const TEMPLATE_TYPE_OPTIONS = ['initial_assignment', 'first_reminder', 'second_reminder', 'manager_notification', 'hr_intervention', 'access_warning', 'completion_confirmation'] as const;
export type TemplateType = typeof TEMPLATE_TYPE_OPTIONS[number];
export interface Learner {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  department: string;
  job_title: string;
  manager_id: string | null;
  population: Population;
  status: LearnerStatus;
  hire_date: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}
export interface LearnerCreate {
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  department: string;
  job_title: string;
  manager_id?: string | null;
  population: Population;
  status?: LearnerStatus;
  hire_date: string;
  timezone?: string;
}
export interface LearnerUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  department?: string;
  job_title?: string;
  manager_id?: string | null;
  population?: Population;
  status?: LearnerStatus;
  timezone?: string;
}
export interface LearnerListResponse {
  items: Learner[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LearnerListParams {
  search?: string;
  population?: Population;
  status?: LearnerStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Course {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: CourseCategory;
  duration_minutes: number;
  recurrence_days: number | null;
  is_mandatory: boolean;
  is_active: boolean;
  target_populations: Population[];
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  code: string;
  name: string;
  description?: string | null;
  category: CourseCategory;
  duration_minutes: number;
  recurrence_days?: number | null;
  is_mandatory: boolean;
  is_active?: boolean;
  target_populations: Population[];
}
export interface CourseUpdate {
  name?: string;
  description?: string | null;
  category?: CourseCategory;
  duration_minutes?: number;
  recurrence_days?: number | null;
  is_mandatory?: boolean;
  is_active?: boolean;
  target_populations?: Population[];
}
export interface CourseListResponse {
  items: Course[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CourseListParams {
  search?: string;
  category?: CourseCategory;
  is_active?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Assignment {
  id: string;
  learner_id: string;
  course_id: string;
  learner_name: string;
  course_name: string;
  status: AssignmentStatus;
  assigned_at: string;
  due_date: string;
  completed_at: string | null;
  score: number | null;
  progress_percent: number;
  trigger_type: TriggerType;
  reminder_stage: number;
  days_overdue: number;
  created_at: string;
  updated_at: string;
}
export interface AssignmentCreate {
  learner_id: string;
  course_id: string;
  due_date: string;
  trigger_type: TriggerType;
}
export interface AssignmentUpdate {
  status?: AssignmentStatus;
  due_date?: string;
  progress_percent?: number;
  reminder_stage?: number;
}
export interface AssignmentComplete {
  score: number;
}
export interface AssignmentListResponse {
  items: Assignment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AssignmentListParams {
  learner_id?: string;
  course_id?: string;
  status?: AssignmentStatus;
  is_overdue?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Exemption {
  id: string;
  learner_id: string;
  course_id: string;
  learner_name: string;
  course_name: string;
  exemption_type: ExemptionType;
  reason: string;
  status: ExemptionStatus;
  requested_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  expiry_date: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExemptionCreate {
  learner_id: string;
  course_id: string;
  exemption_type: ExemptionType;
  reason: string;
  expiry_date?: string | null;
}
export interface ExemptionUpdate {
  status?: ExemptionStatus;
  reviewed_by?: string;
  expiry_date?: string | null;
  review_notes?: string | null;
}
export interface ExemptionListResponse {
  items: Exemption[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ExemptionListParams {
  learner_id?: string;
  course_id?: string;
  exemption_type?: ExemptionType;
  status?: ExemptionStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Notification {
  id: string;
  learner_id: string;
  assignment_id: string | null;
  learner_name: string;
  channel: Channel;
  template_type: TemplateType;
  subject: string;
  content: string;
  status: NotificationStatus;
  sent_at: string | null;
  delivered_at: string | null;
  failure_reason: string | null;
  created_at: string;
}
export interface NotificationCreate {
  learner_id: string;
  assignment_id?: string | null;
  channel: Channel;
  template_type: TemplateType;
  subject: string;
  content: string;
}
export interface NotificationListResponse {
  items: Notification[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface NotificationListParams {
  learner_id?: string;
  assignment_id?: string;
  channel?: Channel;
  status?: NotificationStatus;
  template_type?: TemplateType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_learners: number;
  active_learners: number;
  total_assignments: number;
  pending_assignments: number;
  in_progress_assignments: number;
  completed_assignments: number;
  overdue_assignments: number;
  completion_rate: number;
  on_time_completion_rate: number;
  average_days_to_complete: number;
  pending_exemptions: number;
  notifications_sent_today: number;
}