import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { BarChart3, Bell, ClipboardList, Gauge, LogOut, Plus, Search, Settings, Shield, Ticket, Users } from "lucide-react";
import * as api from "./api-client";
import type {
  AgentPerformanceItem,
  CategoryResponse,
  CommentVisibility,
  DashboardResponse,
  GeneralSettings,
  LoginRequest,
  NotificationPreferences,
  PaginatedRequestsResponse,
  Priority,
  ReportsResponse,
  RequestStatus,
  ServiceRequestCreateRequest,
  ServiceRequestDetailResponse,
  ServiceRequestSummaryResponse,
  SettingsResponse,
  SLARuleResponse,
  UserResponse,
  UserRole,
} from "./types";

interface AuthContextValue { user: UserResponse | null; loading: boolean; login: (payload: LoginRequest) => Promise<void>; logout: () => Promise<void>; }
const AuthContext = createContext<AuthContextValue | null>(null);
const roles: UserRole[] = ["Employee", "Agent", "Admin"];
const statuses: RequestStatus[] = ["Open", "In Progress", "Waiting", "Resolved", "Closed"];
const priorities: Priority[] = ["Low", "Medium", "High", "Critical"];

function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error("Auth missing"); return value; }
function cls(value: string) { return value.replace(/\s+/g, ""); }
function fmt(value: string | null | undefined) { return value ? new Date(value).toLocaleString() : "Not set"; }
function canManage(user: UserResponse | null) { return user?.role === "Agent" || user?.role === "Admin"; }
function canAdmin(user: UserResponse | null) { return user?.role === "Admin"; }

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(() => {
    const raw = localStorage.getItem("serviceDeskUser");
    return raw ? JSON.parse(raw) as UserResponse : null;
  });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("serviceDeskToken");
    if (!token) { setLoading(false); return; }
    api.getMe().then((me) => { setUser(me); localStorage.setItem("serviceDeskUser", JSON.stringify(me)); }).catch(() => { localStorage.clear(); setUser(null); }).finally(() => setLoading(false));
  }, []);
  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    login: async (payload) => { const res = await api.login(payload); localStorage.setItem("serviceDeskToken", res.token); localStorage.setItem("serviceDeskUser", JSON.stringify(res.user)); setUser(res.user); },
    logout: async () => { await api.logout().catch(() => undefined); localStorage.removeItem("serviceDeskToken"); localStorage.removeItem("serviceDeskUser"); setUser(null); },
  }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function ProtectedRoute({ allowedRoles }: { allowedRoles?: UserRole[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="content"><div className="card">Loading session...</div></div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

function AppLayout() {
  const { user, logout } = useAuth();
  const nav = [
    { to: "/dashboard", label: "Dashboard", icon: Gauge, show: true },
    { to: "/my-requests", label: "My Requests", icon: Ticket, show: true },
    { to: "/requests/new", label: "New Request", icon: Plus, show: true },
    { to: "/requests", label: "All Requests", icon: ClipboardList, show: canManage(user) },
    { to: "/reports", label: "Reports", icon: BarChart3, show: canManage(user) },
    { to: "/settings", label: "Settings", icon: Settings, show: true },
  ];
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><Shield size={24}/>Service Desk</div><nav className="nav">{nav.filter(n => n.show).map(n => <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><n.icon size={18}/>{n.label}</NavLink>)}</nav></aside><main className="main"><header className="topbar"><div><strong>{user?.name}</strong><div className="muted">{user?.role}</div></div><button className="btn" onClick={logout}><LogOut size={16}/>Logout</button></header><section className="content"><Outlet /></section></main></div>;
}

function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<LoginRequest>({ email: "employee@example.com", password: "password123", role: "Employee" });
  const [error, setError] = useState("");
  if (user) return <Navigate to="/dashboard" replace />;
  async function submit(event: React.FormEvent) { event.preventDefault(); setError(""); try { await login(form); navigate("/dashboard"); } catch { setError("Login failed. Use a seeded email, password123, and matching role."); } }
  return <div className="login-shell"><form className="login-card form" onSubmit={submit}><div className="brand"><Shield size={26}/>Service Desk</div><p>Sign in as an employee, agent, or administrator to manage internal service requests.</p>{error && <div className="alert">{error}</div>}<label className="field"><span className="label">Email</span><input className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/></label><label className="field"><span className="label">Password</span><input className="input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}/></label><label className="field"><span className="label">Role</span><select className="select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as UserRole })}>{roles.map(role => <option key={role}>{role}</option>)}</select></label><button className="btn primary" type="submit">Sign in</button><p className="muted">Demo: employee@example.com, agent@example.com, admin@example.com / password123</p></form></div>;
}

function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  useEffect(() => { api.getDashboard().then(setData); }, []);
  if (!data) return <div className="card">Loading dashboard...</div>;
  return <><div className="page-header"><div><h1>Dashboard</h1><p>Operational overview of request volume, SLA health, and recent activity.</p></div><Link className="btn primary" to="/requests/new"><Plus size={16}/>New Request</Link></div><div className="grid grid-4"><Kpi title="Total" value={data.kpis.total}/><Kpi title="Open Work" value={data.kpis.open}/><Kpi title="Resolved" value={data.kpis.resolved}/><Kpi title="Avg Resolution" value={data.kpis.avgResolutionHours ? `${data.kpis.avgResolutionHours}h` : "N/A"}/></div><div className="grid grid-2"><div className="card"><h2>Status Breakdown</h2>{data.statusBreakdown.map(item => <div className="space-between" key={item.status}><span>{item.status}</span><strong>{item.count}</strong></div>)}</div><div className="card"><h2>7 Day Trend</h2><div className="chart">{data.requestTrend.map(item => <div className="bar" key={item.date} title={`${item.date}: ${item.count}`} style={{ height: `${Math.max(10, item.count * 22)}px` }} />)}</div></div></div><RequestsTable rows={data.recentRequests} compact /></>;
}
function Kpi({ title, value }: { title: string; value: string | number }) { return <div className="card"><p>{title}</p><h2>{value}</h2></div>; }

function RequestsTable({ rows, compact, selectable, selected, onSelect }: { rows: ServiceRequestSummaryResponse[]; compact?: boolean; selectable?: boolean; selected?: string[]; onSelect?: (id: string) => void }) {
  return <div className="card table-wrap"><table><thead><tr>{selectable && <th></th>}<th>Ticket</th><th>Title</th><th>Status</th><th>Priority</th><th>SLA</th>{!compact && <th>Updated</th>}</tr></thead><tbody>{rows.map(row => <tr key={row.id}>{selectable && <td><input type="checkbox" checked={selected?.includes(row.id) ?? false} onChange={() => onSelect?.(row.id)}/></td>}<td><Link to={`/requests/${row.id}`}>{row.ticketId}</Link></td><td>{row.title}</td><td><span className={`badge status-${cls(row.status)}`}>{row.status}</span></td><td><span className={`badge priority-${row.priority}`}>{row.priority}</span></td><td>{row.slaStatus}</td>{!compact && <td>{fmt(row.updatedAt)}</td>}</tr>)}</tbody></table></div>;
}

function RequestsPage({ mine }: { mine: boolean }) {
  const [data, setData] = useState<PaginatedRequestsResponse | null>(null);
  const [search, setSearch] = useState(""); const [status, setStatus] = useState<RequestStatus | "">(""); const [priority, setPriority] = useState<Priority | "">(""); const [page, setPage] = useState(1); const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => { api.getRequests({ mine, page, pageSize: 10, search, status: status || undefined, priority: priority || undefined }).then(setData); }, [mine, page, search, status, priority]);
  async function bulkClose() { await api.bulkRequests({ requestIds: selected, action: "ChangeStatus", status: "Resolved" }); setSelected([]); api.getRequests({ mine, page }).then(setData); }
  return <><div className="page-header"><div><h1>{mine ? "My Requests" : "All Requests"}</h1><p>Search, filter, sort, and open service request records.</p></div><Link className="btn primary" to="/requests/new"><Plus size={16}/>Create</Link></div><div className="card filters"><label className="field"><span className="label">Search</span><span className="row"><Search size={16}/><input className="input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}/></span></label><label className="field"><span className="label">Status</span><select className="select" value={status} onChange={e => setStatus(e.target.value as RequestStatus | "")}><option value="">Any</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></label><label className="field"><span className="label">Priority</span><select className="select" value={priority} onChange={e => setPriority(e.target.value as Priority | "")}><option value="">Any</option>{priorities.map(p => <option key={p}>{p}</option>)}</select></label></div>{selected.length > 0 && !mine && <div className="card space-between"><strong>{selected.length} selected</strong><button className="btn" onClick={bulkClose}>Resolve selected</button></div>}{data ? <><RequestsTable rows={data.items} selectable={!mine} selected={selected} onSelect={id => setSelected(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])}/><div className="pagination"><button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {data.page} of {data.totalPages}</span><button className="btn" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button></div></> : <div className="card">Loading requests...</div>}</>;
}

function NewRequestPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null); const [users, setUsers] = useState<UserResponse[]>([]); const [created, setCreated] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceRequestCreateRequest>({ title: "", categoryId: "", subCategoryId: "", priority: "Medium", description: "", dueDate: null, assigneeId: null, attachments: [] });
  useEffect(() => { api.getSettings().then(s => { setSettings(s); const first = s.categories[0]; setForm(f => ({ ...f, categoryId: first?.id ?? "", subCategoryId: first?.subCategories[0]?.id ?? "" })); }); api.getUsers().then(setUsers).catch(() => setUsers([])); }, []);
  const category = settings?.categories.find(c => c.id === form.categoryId);
  async function submit(event: React.FormEvent) { event.preventDefault(); const res = await api.createRequest(form); setCreated(res.ticketId); }
  return <><div className="page-header"><div><h1>New Request</h1><p>Describe the issue, choose a category, and submit for triage.</p></div></div>{created && <div className="card"><h2>Request created</h2><p>Your ticket number is {created}.</p></div>}<form className="card form" onSubmit={submit}><label className="field"><span className="label">Title</span><input className="input" required minLength={3} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}/></label><div className="grid grid-3"><label className="field"><span className="label">Category</span><select className="select" value={form.categoryId} onChange={e => { const cat = settings?.categories.find(c => c.id === e.target.value); setForm({ ...form, categoryId: e.target.value, subCategoryId: cat?.subCategories[0]?.id ?? "" }); }}>{settings?.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="field"><span className="label">Sub-category</span><select className="select" value={form.subCategoryId} onChange={e => setForm({ ...form, subCategoryId: e.target.value })}>{category?.subCategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label className="field"><span className="label">Priority</span><select className="select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>{priorities.map(p => <option key={p}>{p}</option>)}</select></label></div><label className="field"><span className="label">Description</span><textarea className="textarea" required minLength={10} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}/></label><div className="grid grid-2"><label className="field"><span className="label">Due date</span><input className="input" type="date" onChange={e => setForm({ ...form, dueDate: e.target.value || null })}/></label><label className="field"><span className="label">Assignee</span><select className="select" value={form.assigneeId ?? ""} onChange={e => setForm({ ...form, assigneeId: e.target.value || null })}><option value="">Unassigned</option>{users.filter(u => u.role !== "Employee").map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label></div><button className="btn primary" type="submit">Submit request</button></form></>;
}

function RequestDetailPage() {
  const { requestId } = useParams(); const { user } = useAuth(); const [detail, setDetail] = useState<ServiceRequestDetailResponse | null>(null); const [body, setBody] = useState(""); const [visibility, setVisibility] = useState<CommentVisibility>("Public");
  useEffect(() => { if (requestId) api.getRequest(requestId).then(setDetail); }, [requestId]);
  async function patch(patch: Partial<ServiceRequestDetailResponse>) { if (!requestId) return; const res = await api.updateRequest(requestId, patch); setDetail(res.request); }
  async function comment(event: React.FormEvent) { event.preventDefault(); if (!requestId) return; await api.addComment(requestId, { body, visibility }); setBody(""); setDetail(await api.getRequest(requestId)); }
  if (!detail) return <div className="card">Loading request...</div>;
  return <><div className="page-header"><div><h1>{detail.ticketId}</h1><p>{detail.title}</p></div><span className={`badge status-${cls(detail.status)}`}>{detail.status}</span></div><div className="grid grid-3"><Kpi title="Priority" value={detail.priority}/><Kpi title="SLA" value={detail.slaStatus}/><Kpi title="Updated" value={fmt(detail.updatedAt)}/></div><div className="grid grid-2"><div className="card"><h2>Description</h2><p>{detail.description}</p>{canManage(user) && <div className="row"><select className="select" value={detail.status} onChange={e => patch({ status: e.target.value as RequestStatus })}>{statuses.map(s => <option key={s}>{s}</option>)}</select><select className="select" value={detail.priority} onChange={e => patch({ priority: e.target.value as Priority })}>{priorities.map(p => <option key={p}>{p}</option>)}</select></div>}</div><div className="card"><h2>Attachments</h2>{detail.attachments.length ? detail.attachments.map(a => <p key={a.id}>{a.fileName} · {Math.round(a.fileSize / 1024)} KB</p>) : <p>No attachments</p>}</div></div><div className="grid grid-2"><div className="card"><h2>Comments</h2><div className="thread">{detail.comments.map(c => <div className="comment" key={c.id}><strong>{c.visibility}</strong><p>{c.body}</p><span className="muted">{fmt(c.createdAt)}</span></div>)}</div><form className="form" onSubmit={comment}><textarea className="textarea" value={body} onChange={e => setBody(e.target.value)} required />{canManage(user) && <select className="select" value={visibility} onChange={e => setVisibility(e.target.value as CommentVisibility)}><option>Public</option><option>Internal</option></select>}<button className="btn primary">Add comment</button></form></div><div className="card"><h2>Activity</h2>{detail.activityLog.map(a => <p key={a.id}>{a.action} <span className="muted">{fmt(a.createdAt)}</span></p>)}</div></div></>;
}

function ReportsPage() {
  const { user } = useAuth(); const [data, setData] = useState<ReportsResponse | null>(null); useEffect(() => { api.getReports().then(setData); }, []);
  async function download() { const res = await api.exportReports(); const blob = new Blob([res.content], { type: res.contentType }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = res.fileName; a.click(); URL.revokeObjectURL(url); }
  if (!data) return <div className="card">Loading reports...</div>;
  return <><div className="page-header"><div><h1>Reports</h1><p>Track volume, SLA breaches, resolution time, and agent performance.</p></div>{canAdmin(user) && <button className="btn primary" onClick={download}>Export CSV</button>}</div><div className="grid grid-4"><Kpi title="Total" value={data.kpis.total}/><Kpi title="Open" value={data.kpis.open}/><Kpi title="Resolved" value={data.kpis.resolved}/><Kpi title="SLA Breaches" value={data.kpis.slaBreaches}/></div><div className="grid grid-2"><div className="card"><h2>Volume by Week</h2><div className="chart">{data.volumeByWeek.map(item => <div className="bar" key={item.week} title={item.week} style={{ height: `${Math.max(12, item.count * 12)}px` }}/>)}</div></div><div className="card"><h2>Requests by Category</h2>{data.requestsByCategory.map(item => <div className="space-between" key={item.category}><span>{item.category}</span><strong>{item.count}</strong></div>)}</div></div><AgentTable rows={data.agentPerformance}/></>;
}
function AgentTable({ rows }: { rows: AgentPerformanceItem[] }) { return <div className="card table-wrap"><h2>Agent Performance</h2><table><thead><tr><th>Agent</th><th>Assigned</th><th>Resolved</th><th>Avg Hours</th><th>Breaches</th></tr></thead><tbody>{rows.map(row => <tr key={row.agentId}><td>{row.agentName}</td><td>{row.assignedCount}</td><td>{row.resolvedCount}</td><td>{row.avgResolutionHours ?? "N/A"}</td><td>{row.slaBreachCount}</td></tr>)}</tbody></table></div>; }

function SettingsPage() {
  const { user } = useAuth(); const [settings, setSettings] = useState<SettingsResponse | null>(null); const [tab, setTab] = useState("General"); useEffect(() => { api.getSettings().then(setSettings); }, []);
  if (!settings) return <div className="card">Loading settings...</div>;
  const tabs = ["General", "Categories", "SLA", "Users", "Notifications"];
  return <><div className="page-header"><div><h1>Settings</h1><p>Manage service desk configuration and preferences.</p></div></div><div className="card"><div className="tabs">{tabs.map(t => <button className={`tab ${tab === t ? "active" : ""}`} key={t} onClick={() => setTab(t)}>{t}</button>)}</div>{tab === "General" && <GeneralPanel general={settings.general} admin={canAdmin(user)} onSave={g => api.updateGeneralSettings(g).then(() => api.getSettings().then(setSettings))}/>} {tab === "Categories" && <CategoryPanel categories={settings.categories} admin={canAdmin(user)} refresh={() => api.getSettings().then(setSettings)}/>} {tab === "SLA" && <SlaPanel rules={settings.slaRules} admin={canAdmin(user)} refresh={() => api.getSettings().then(setSettings)}/>} {tab === "Users" && <UsersPanel admin={canAdmin(user)}/>} {tab === "Notifications" && <NotificationsPanel prefs={settings.notificationPreferences} refresh={() => api.getSettings().then(setSettings)}/>}</div></>;
}
function GeneralPanel({ general, admin, onSave }: { general: GeneralSettings | null; admin: boolean; onSave: (g: GeneralSettings) => void }) { const [form, setForm] = useState<GeneralSettings>(general ?? { serviceDeskName: "Service Desk", supportEmail: "support@example.com", businessHoursStart: "09:00", businessHoursEnd: "17:00", timezone: "UTC" }); return <div className="form" style={{ marginTop: "var(--space-4)" }}><input className="input" disabled={!admin} value={form.serviceDeskName} onChange={e => setForm({ ...form, serviceDeskName: e.target.value })}/><input className="input" disabled={!admin} value={form.supportEmail} onChange={e => setForm({ ...form, supportEmail: e.target.value })}/>{admin && <button className="btn primary" onClick={() => onSave(form)}>Save general settings</button>}</div>; }
function CategoryPanel({ categories, admin, refresh }: { categories: CategoryResponse[]; admin: boolean; refresh: () => void }) { const [name, setName] = useState(""); async function add() { await api.createCategory({ name, subCategories: [{ name: "General" }] }); setName(""); refresh(); } return <div className="form" style={{ marginTop: "var(--space-4)" }}>{categories.map(c => <div className="space-between" key={c.id}><span>{c.name}</span><span className="muted">{c.subCategories.map(s => s.name).join(", ")}</span></div>)}{admin && <div className="row"><input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="New category"/><button className="btn" onClick={add}>Add</button></div>}</div>; }
function SlaPanel({ rules, admin, refresh }: { rules: SLARuleResponse[]; admin: boolean; refresh: () => void }) { const [local, setLocal] = useState(rules); async function save() { await api.updateSlaRules({ rules: local }); refresh(); } return <div className="form" style={{ marginTop: "var(--space-4)" }}>{local.map((r, i) => <label className="field" key={r.priority}><span className="label">{r.priority}</span><input className="input" disabled={!admin} type="number" value={r.hours} onChange={e => setLocal(local.map((x, ix) => ix === i ? { ...x, hours: Number(e.target.value) } : x))}/></label>)}{admin && <button className="btn primary" onClick={save}>Save SLA rules</button>}</div>; }
function UsersPanel({ admin }: { admin: boolean }) { const [users, setUsers] = useState<UserResponse[]>([]); useEffect(() => { api.getUsers().then(setUsers); }, []); return <div className="table-wrap" style={{ marginTop: "var(--space-4)" }}><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Active</th></tr></thead><tbody>{users.map(u => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{admin ? <button className="btn" onClick={() => api.updateUser(u.id, { active: !u.active }).then(() => api.getUsers().then(setUsers))}>{u.active ? "Active" : "Inactive"}</button> : String(u.active)}</td></tr>)}</tbody></table></div>; }
function NotificationsPanel({ prefs, refresh }: { prefs: NotificationPreferences; refresh: () => void }) { const [local, setLocal] = useState(prefs); async function save() { await api.updateNotifications(local); refresh(); } return <div className="form" style={{ marginTop: "var(--space-4)" }}>{Object.entries(local).map(([key, value]) => <label className="row" key={key}><input type="checkbox" checked={value} onChange={e => setLocal({ ...local, [key]: e.target.checked })}/>{key}</label>)}<button className="btn primary" onClick={save}><Bell size={16}/>Save preferences</button></div>; }

function NotFoundPage() { return <div className="empty card"><h1>Page not found</h1><p>The route you requested does not exist.</p><Link className="btn primary" to="/dashboard">Go to dashboard</Link></div>; }

export default function App() { return <AuthProvider><Routes><Route path="/login" element={<LoginPage />} /><Route element={<ProtectedRoute />}><Route element={<AppLayout />}><Route path="/dashboard" element={<DashboardPage />} /><Route path="/my-requests" element={<RequestsPage mine />} /><Route path="/requests/new" element={<NewRequestPage />} /><Route path="/requests/:requestId" element={<RequestDetailPage />} /><Route path="/settings" element={<SettingsPage />} /></Route></Route><Route element={<ProtectedRoute allowedRoles={["Agent", "Admin"]} />}><Route element={<AppLayout />}><Route path="/requests" element={<RequestsPage mine={false} />} /><Route path="/reports" element={<ReportsPage />} /></Route></Route><Route path="/" element={<Navigate to="/dashboard" replace />} /><Route path="*" element={<NotFoundPage />} /></Routes></AuthProvider>; }
