import type {
  User,
  LoginRequest,
  LoginResponse,
  LeaveType,
  LeaveTypeCreate,
  LeaveTypeUpdate,
  LeaveBalance,
  LeaveRequest,
  LeaveRequestCreate,
  LeaveRequestUpdate,
  LeaveStatus,
  Holiday,
  HolidayCreate,
  HolidayUpdate,
  DashboardStats,
  EmployeeOnLeave,
  Notification,
  HealthResponse,
  UserRole,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return null as T;
  }

  return response.json();
}

// Health check
export async function getHealth(): Promise<HealthResponse> {
  return fetchJson<HealthResponse>(`${BASE}/api/health`);
}

// Authentication
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return fetchJson<LoginResponse>(`${BASE}/api/auth/login`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Users
export async function getUsers(managerId?: string): Promise<User[]> {
  const params = managerId ? `?manager_id=${managerId}` : '';
  return fetchJson<User[]>(`${BASE}/api/users${params}`);
}

export async function getUser(userId: string): Promise<User> {
  return fetchJson<User>(`${BASE}/api/users/${userId}`);
}

// Leave Types
export async function getLeaveTypes(activeOnly = false): Promise<LeaveType[]> {
  const params = activeOnly ? '?active_only=true' : '';
  return fetchJson<LeaveType[]>(`${BASE}/api/leave-types${params}`);
}

export async function getLeaveType(leaveTypeId: string): Promise<LeaveType> {
  return fetchJson<LeaveType>(`${BASE}/api/leave-types/${leaveTypeId}`);
}

export async function createLeaveType(data: LeaveTypeCreate): Promise<LeaveType> {
  return fetchJson<LeaveType>(`${BASE}/api/leave-types`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateLeaveType(leaveTypeId: string, data: LeaveTypeUpdate): Promise<LeaveType> {
  return fetchJson<LeaveType>(`${BASE}/api/leave-types/${leaveTypeId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteLeaveType(leaveTypeId: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/leave-types/${leaveTypeId}`, {
    method: 'DELETE',
  });
}

// Leave Balances
export async function getLeaveBalances(userId: string, year: number): Promise<LeaveBalance[]> {
  return fetchJson<LeaveBalance[]>(`${BASE}/api/users/${userId}/leave-balances?year=${year}`);
}

// Leave Requests
export async function getLeaveRequests(params?: {
  user_id?: string;
  status?: LeaveStatus;
  year?: number;
  leave_type_id?: string;
}): Promise<LeaveRequest[]> {
  const searchParams = new URLSearchParams();
  if (params?.user_id) searchParams.set('user_id', params.user_id);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.year) searchParams.set('year', params.year.toString());
  if (params?.leave_type_id) searchParams.set('leave_type_id', params.leave_type_id);
  
  const queryString = searchParams.toString();
  return fetchJson<LeaveRequest[]>(`${BASE}/api/leave-requests${queryString ? `?${queryString}` : ''}`);
}

export async function getLeaveRequest(requestId: string): Promise<LeaveRequest> {
  return fetchJson<LeaveRequest>(`${BASE}/api/leave-requests/${requestId}`);
}

export async function createLeaveRequest(userId: string, data: LeaveRequestCreate): Promise<LeaveRequest> {
  return fetchJson<LeaveRequest>(`${BASE}/api/users/${userId}/leave-requests`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateLeaveRequest(
  requestId: string,
  data: LeaveRequestUpdate,
  approverId: string
): Promise<LeaveRequest> {
  return fetchJson<LeaveRequest>(
    `${BASE}/api/leave-requests/${requestId}?approver_id=${approverId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    }
  );
}

export async function cancelLeaveRequest(requestId: string, userId: string): Promise<LeaveRequest> {
  return fetchJson<LeaveRequest>(
    `${BASE}/api/leave-requests/${requestId}/cancel?user_id=${userId}`,
    {
      method: 'POST',
    }
  );
}

// Team Leave Requests (for managers)
export async function getTeamRequests(managerId: string, status?: LeaveStatus): Promise<LeaveRequest[]> {
  const params = status ? `?status=${status}` : '';
  return fetchJson<LeaveRequest[]>(`${BASE}/api/managers/${managerId}/team-requests${params}`);
}

// Holidays
export async function getHolidays(year?: number): Promise<Holiday[]> {
  const params = year ? `?year=${year}` : '';
  return fetchJson<Holiday[]>(`${BASE}/api/holidays${params}`);
}

export async function getHoliday(holidayId: string): Promise<Holiday> {
  return fetchJson<Holiday>(`${BASE}/api/holidays/${holidayId}`);
}

export async function createHoliday(data: HolidayCreate): Promise<Holiday> {
  return fetchJson<Holiday>(`${BASE}/api/holidays`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateHoliday(holidayId: string, data: HolidayUpdate): Promise<Holiday> {
  return fetchJson<Holiday>(`${BASE}/api/holidays/${holidayId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteHoliday(holidayId: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/holidays/${holidayId}`, {
    method: 'DELETE',
  });
}

// Dashboard
export async function getDashboardStats(userId: string, role: UserRole): Promise<DashboardStats> {
  return fetchJson<DashboardStats>(`${BASE}/api/dashboard/stats?user_id=${userId}&role=${role}`);
}

export async function getOnLeaveToday(): Promise<EmployeeOnLeave[]> {
  return fetchJson<EmployeeOnLeave[]>(`${BASE}/api/dashboard/on-leave-today`);
}

// Notifications
export async function getNotifications(userId: string, unreadOnly = false): Promise<Notification[]> {
  const params = unreadOnly ? '?unread_only=true' : '';
  return fetchJson<Notification[]>(`${BASE}/api/users/${userId}/notifications${params}`);
}

export async function markNotificationRead(notificationId: string): Promise<Notification> {
  return fetchJson<Notification>(`${BASE}/api/notifications/${notificationId}/read`, {
    method: 'PATCH',
  });
}
