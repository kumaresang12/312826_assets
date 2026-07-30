import type {
  User,
  UserCreate,
  UserUpdate,
  UserRole,
  UserStatus,
  LoginRequest,
  LoginResponse,
  Category,
  CategoryCreate,
  CategoryUpdate,
  CategoryStatus,
  Subcategory,
  SubcategoryCreate,
  SLAPolicy,
  SLAPolicyCreate,
  SLAPolicyUpdate,
  Request,
  RequestCreate,
  RequestUpdate,
  RequestWithDetails,
  RequestStatus,
  RequestPriority,
  Comment,
  CommentCreate,
  CommentWithUser,
  Feedback,
  FeedbackCreate,
  StatusChangeRequest,
  AssignRequest,
  SystemSettings,
  SystemSettingsUpdate,
  DashboardMetrics,
  AgentDashboardMetrics,
  EmployeeDashboardMetrics,
  VolumeReportItem,
  SLAReportItem,
  AgentPerformanceItem,
  PaginatedResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// ============== Authentication ==============

export async function login(data: LoginRequest): Promise<LoginResponse> {
  return fetchJson<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function logout(token: string): Promise<void> {
  await fetchJson<{ message: string }>(`/api/auth/logout?token=${token}`, {
    method: 'POST',
  });
}

export async function forgotPassword(email: string): Promise<void> {
  await fetchJson<{ message: string }>(`/api/auth/forgot-password?email=${encodeURIComponent(email)}`, {
    method: 'POST',
  });
}

// ============== Users ==============

export async function getUsers(params?: {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
}): Promise<User[]> {
  const searchParams = new URLSearchParams();
  if (params?.role) searchParams.set('role', params.role);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.search) searchParams.set('search', params.search);

  const query = searchParams.toString();
  return fetchJson<User[]>(`/api/users${query ? `?${query}` : ''}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return fetchJson<User>('/api/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getUser(userId: string): Promise<User> {
  return fetchJson<User>(`/api/users/${userId}`);
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  return fetchJson<User>(`/api/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deactivateUser(userId: string): Promise<void> {
  await fetchJson<{ message: string }>(`/api/users/${userId}`, {
    method: 'DELETE',
  });
}

// ============== Categories ==============

export async function getCategories(status?: CategoryStatus): Promise<Category[]> {
  const query = status ? `?status=${status}` : '';
  return fetchJson<Category[]>(`/api/categories${query}`);
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return fetchJson<Category>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getCategory(categoryId: string): Promise<Category> {
  return fetchJson<Category>(`/api/categories/${categoryId}`);
}

export async function updateCategory(categoryId: string, data: CategoryUpdate): Promise<Category> {
  return fetchJson<Category>(`/api/categories/${categoryId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function getCategorySubcategories(
  categoryId: string,
  status?: CategoryStatus
): Promise<Subcategory[]> {
  const query = status ? `?status=${status}` : '';
  return fetchJson<Subcategory[]>(`/api/categories/${categoryId}/subcategories${query}`);
}

// ============== Subcategories ==============

export async function getSubcategories(params?: {
  category_id?: string;
  status?: CategoryStatus;
}): Promise<Subcategory[]> {
  const searchParams = new URLSearchParams();
  if (params?.category_id) searchParams.set('category_id', params.category_id);
  if (params?.status) searchParams.set('status', params.status);

  const query = searchParams.toString();
  return fetchJson<Subcategory[]>(`/api/subcategories${query ? `?${query}` : ''}`);
}

export async function createSubcategory(data: SubcategoryCreate): Promise<Subcategory> {
  return fetchJson<Subcategory>('/api/subcategories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ============== SLA Policies ==============

export async function getSLAPolicies(): Promise<SLAPolicy[]> {
  return fetchJson<SLAPolicy[]>('/api/sla-policies');
}

export async function createSLAPolicy(data: SLAPolicyCreate): Promise<SLAPolicy> {
  return fetchJson<SLAPolicy>('/api/sla-policies', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getSLAPolicy(slaId: string): Promise<SLAPolicy> {
  return fetchJson<SLAPolicy>(`/api/sla-policies/${slaId}`);
}

export async function updateSLAPolicy(slaId: string, data: SLAPolicyUpdate): Promise<SLAPolicy> {
  return fetchJson<SLAPolicy>(`/api/sla-policies/${slaId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// ============== Requests ==============

export async function getRequests(params?: {
  requester_id?: string;
  assigned_to_id?: string;
  category_id?: string;
  status?: RequestStatus;
  priority?: RequestPriority;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<Request>> {
  const searchParams = new URLSearchParams();
  if (params?.requester_id) searchParams.set('requester_id', params.requester_id);
  if (params?.assigned_to_id) searchParams.set('assigned_to_id', params.assigned_to_id);
  if (params?.category_id) searchParams.set('category_id', params.category_id);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.priority) searchParams.set('priority', params.priority);
  if (params?.search) searchParams.set('search', params.search);
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));

  const query = searchParams.toString();
  return fetchJson<PaginatedResponse<Request>>(`/api/requests${query ? `?${query}` : ''}`);
}

export async function createRequest(
  data: RequestCreate,
  requesterId: string
): Promise<Request> {
  return fetchJson<Request>(`/api/requests?requester_id=${requesterId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getRequest(requestId: string): Promise<RequestWithDetails> {
  return fetchJson<RequestWithDetails>(`/api/requests/${requestId}`);
}

export async function updateRequest(requestId: string, data: RequestUpdate): Promise<Request> {
  return fetchJson<Request>(`/api/requests/${requestId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteRequest(requestId: string): Promise<void> {
  await fetchJson<{ message: string }>(`/api/requests/${requestId}`, {
    method: 'DELETE',
  });
}

export async function assignRequest(requestId: string, data: AssignRequest): Promise<Request> {
  return fetchJson<Request>(`/api/requests/${requestId}/assign`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateRequestStatus(
  requestId: string,
  data: StatusChangeRequest
): Promise<Request> {
  return fetchJson<Request>(`/api/requests/${requestId}/status`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ============== Comments ==============

export async function getComments(
  requestId: string,
  includeInternal?: boolean
): Promise<CommentWithUser[]> {
  const query = includeInternal ? '?include_internal=true' : '';
  return fetchJson<CommentWithUser[]>(`/api/requests/${requestId}/comments${query}`);
}

export async function addComment(
  requestId: string,
  userId: string,
  data: CommentCreate
): Promise<Comment> {
  return fetchJson<Comment>(`/api/requests/${requestId}/comments?user_id=${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ============== Feedback ==============

export async function getFeedback(requestId: string): Promise<Feedback | null> {
  return fetchJson<Feedback | null>(`/api/requests/${requestId}/feedback`);
}

export async function addFeedback(
  requestId: string,
  userId: string,
  data: FeedbackCreate
): Promise<Feedback> {
  return fetchJson<Feedback>(`/api/requests/${requestId}/feedback?user_id=${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ============== Settings ==============

export async function getSettings(): Promise<SystemSettings> {
  return fetchJson<SystemSettings>('/api/settings');
}

export async function updateSettings(data: SystemSettingsUpdate): Promise<SystemSettings> {
  return fetchJson<SystemSettings>('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// ============== Reports / Dashboard ==============

export async function getAdminDashboard(): Promise<DashboardMetrics> {
  return fetchJson<DashboardMetrics>('/api/reports/dashboard');
}

export async function getAgentDashboard(agentId: string): Promise<AgentDashboardMetrics> {
  return fetchJson<AgentDashboardMetrics>(`/api/reports/dashboard/agent?agent_id=${agentId}`);
}

export async function getEmployeeDashboard(employeeId: string): Promise<EmployeeDashboardMetrics> {
  return fetchJson<EmployeeDashboardMetrics>(`/api/reports/dashboard/employee?employee_id=${employeeId}`);
}

export async function getVolumeReport(params?: {
  start_date?: string;
  end_date?: string;
}): Promise<VolumeReportItem[]> {
  const searchParams = new URLSearchParams();
  if (params?.start_date) searchParams.set('start_date', params.start_date);
  if (params?.end_date) searchParams.set('end_date', params.end_date);

  const query = searchParams.toString();
  return fetchJson<VolumeReportItem[]>(`/api/reports/volume${query ? `?${query}` : ''}`);
}

export async function getSLAReport(params?: {
  start_date?: string;
  end_date?: string;
}): Promise<SLAReportItem[]> {
  const searchParams = new URLSearchParams();
  if (params?.start_date) searchParams.set('start_date', params.start_date);
  if (params?.end_date) searchParams.set('end_date', params.end_date);

  const query = searchParams.toString();
  return fetchJson<SLAReportItem[]>(`/api/reports/sla${query ? `?${query}` : ''}`);
}

export async function getAgentPerformanceReport(params?: {
  start_date?: string;
  end_date?: string;
}): Promise<AgentPerformanceItem[]> {
  const searchParams = new URLSearchParams();
  if (params?.start_date) searchParams.set('start_date', params.start_date);
  if (params?.end_date) searchParams.set('end_date', params.end_date);

  const query = searchParams.toString();
  return fetchJson<AgentPerformanceItem[]>(`/api/reports/agents${query ? `?${query}` : ''}`);
}
