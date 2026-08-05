/**
 * API client for Library Management System
 */

import type {
  User,
  UserCreate,
  UserUpdate,
  UserRoleUpdate,
  Book,
  BookCreate,
  BookUpdate,
  Member,
  MemberCreate,
  MemberUpdate,
  LendingTransaction,
  LendingIssue,
  LendingReturn,
  LendingRenew,
  LoginRequest,
  LoginResponse,
  StaffMetricsSummary,
  LibrarianMetrics,
  ActivityTimeSlot,
  OperationalMetrics,
  ReportConfig,
  ReportResponse,
  AuditLog,
  UserRole,
  UserStatus,
  MemberStatus,
  LendingStatus,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || `HTTP error ${response.status}`);
  }
  return response.json();
}

// === Authentication ===

export async function login(data: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<LoginResponse>(response);
}

export async function logout(): Promise<void> {
  await fetch(`${BASE}/api/auth/logout`, {
    method: 'POST',
    headers: { ...getAuthHeaders() },
  });
}

// === Users ===

export async function getUsers(
  role?: UserRole,
  status?: UserStatus
): Promise<User[]> {
  const params = new URLSearchParams();
  if (role) params.append('role', role);
  if (status) params.append('status', status);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/users${query}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<User[]>(response);
}

export async function getUser(userId: string): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${userId}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<User>(response);
}

export async function createUser(data: UserCreate): Promise<User> {
  const response = await fetch(`${BASE}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<User>(response);
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<User>(response);
}

export async function deleteUser(userId: string): Promise<{ message: string }> {
  const response = await fetch(`${BASE}/api/users/${userId}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<{ message: string }>(response);
}

export async function updateUserRole(userId: string, data: UserRoleUpdate): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${userId}/role`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<User>(response);
}

// === Books ===

export async function getBooks(
  category?: string,
  availableOnly?: boolean
): Promise<Book[]> {
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (availableOnly) params.append('available_only', 'true');
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/books${query}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<Book[]>(response);
}

export async function searchBooks(
  query?: string,
  category?: string,
  availableOnly?: boolean,
  yearFrom?: number,
  yearTo?: number
): Promise<Book[]> {
  const params = new URLSearchParams();
  if (query) params.append('q', query);
  if (category) params.append('category', category);
  if (availableOnly) params.append('available_only', 'true');
  if (yearFrom) params.append('year_from', yearFrom.toString());
  if (yearTo) params.append('year_to', yearTo.toString());
  const queryStr = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/books/search${queryStr}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<Book[]>(response);
}

export async function getBook(bookId: string): Promise<Book> {
  const response = await fetch(`${BASE}/api/books/${bookId}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<Book>(response);
}

export async function getBookByIsbn(isbn: string): Promise<Book> {
  const response = await fetch(`${BASE}/api/books/isbn/${isbn}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<Book>(response);
}

export async function createBook(data: BookCreate): Promise<Book> {
  const response = await fetch(`${BASE}/api/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<Book>(response);
}

export async function updateBook(bookId: string, data: BookUpdate): Promise<Book> {
  const response = await fetch(`${BASE}/api/books/${bookId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<Book>(response);
}

export async function deleteBook(bookId: string): Promise<{ message: string }> {
  const response = await fetch(`${BASE}/api/books/${bookId}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<{ message: string }>(response);
}

export async function getCategories(): Promise<string[]> {
  const response = await fetch(`${BASE}/api/categories`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<string[]>(response);
}

// === Members ===

export async function getMembers(status?: MemberStatus): Promise<Member[]> {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/members${query}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<Member[]>(response);
}

export async function getMember(memberId: string): Promise<Member> {
  const response = await fetch(`${BASE}/api/members/${memberId}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<Member>(response);
}

export async function getMemberByCode(memberCode: string): Promise<Member> {
  const response = await fetch(`${BASE}/api/members/code/${memberCode}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<Member>(response);
}

export async function createMember(data: MemberCreate): Promise<Member> {
  const response = await fetch(`${BASE}/api/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<Member>(response);
}

export async function updateMember(memberId: string, data: MemberUpdate): Promise<Member> {
  const response = await fetch(`${BASE}/api/members/${memberId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<Member>(response);
}

// === Lending Operations ===

export async function getTransactions(
  status?: LendingStatus,
  memberId?: string
): Promise<LendingTransaction[]> {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (memberId) params.append('member_id', memberId);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/lending/transactions${query}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<LendingTransaction[]>(response);
}

export async function getTransaction(transactionId: string): Promise<LendingTransaction> {
  const response = await fetch(`${BASE}/api/lending/transactions/${transactionId}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<LendingTransaction>(response);
}

export async function issueBook(data: LendingIssue): Promise<LendingTransaction> {
  const response = await fetch(`${BASE}/api/lending/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<LendingTransaction>(response);
}

export async function returnBook(data: LendingReturn): Promise<LendingTransaction> {
  const response = await fetch(`${BASE}/api/lending/return`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<LendingTransaction>(response);
}

export async function renewBook(data: LendingRenew): Promise<LendingTransaction> {
  const response = await fetch(`${BASE}/api/lending/renew`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleResponse<LendingTransaction>(response);
}

export async function getMemberTransactions(memberId: string): Promise<LendingTransaction[]> {
  const response = await fetch(`${BASE}/api/lending/member/${memberId}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<LendingTransaction[]>(response);
}

export async function getOverdueTransactions(): Promise<LendingTransaction[]> {
  const response = await fetch(`${BASE}/api/lending/overdue`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<LendingTransaction[]>(response);
}

// === Dashboard ===

export async function getStaffMetrics(): Promise<StaffMetricsSummary> {
  const response = await fetch(`${BASE}/api/dashboard/staff-metrics`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<StaffMetricsSummary>(response);
}

export async function getLibrarianMetrics(
  startDate?: string,
  endDate?: string
): Promise<LibrarianMetrics[]> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/dashboard/librarian-metrics${query}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<LibrarianMetrics[]>(response);
}

export async function getActivityTimeline(activityDate?: string): Promise<ActivityTimeSlot[]> {
  const params = new URLSearchParams();
  if (activityDate) params.append('activity_date', activityDate);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/dashboard/activity-timeline${query}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<ActivityTimeSlot[]>(response);
}

export async function getOperationalMetrics(): Promise<OperationalMetrics> {
  const response = await fetch(`${BASE}/api/dashboard/operational-summary`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<OperationalMetrics>(response);
}

// === Reports ===

export async function generateStaffReport(config: ReportConfig): Promise<ReportResponse> {
  const response = await fetch(`${BASE}/api/reports/staff-activity`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(config),
  });
  return handleResponse<ReportResponse>(response);
}

export function getReportExportUrl(
  startDate: string,
  endDate: string,
  librarianId?: string,
  metricType: string = 'both',
  grouping: string = 'daily'
): string {
  const params = new URLSearchParams();
  params.append('start_date', startDate);
  params.append('end_date', endDate);
  if (librarianId) params.append('librarian_id', librarianId);
  params.append('metric_type', metricType);
  params.append('grouping', grouping);
  return `${BASE}/api/reports/export/csv?${params.toString()}`;
}

// === Audit Logs ===

export async function getAuditLogs(
  userId?: string,
  entityType?: string,
  action?: string,
  limit?: number
): Promise<AuditLog[]> {
  const params = new URLSearchParams();
  if (userId) params.append('user_id', userId);
  if (entityType) params.append('entity_type', entityType);
  if (action) params.append('action', action);
  if (limit) params.append('limit', limit.toString());
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/audit-logs${query}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse<AuditLog[]>(response);
}
