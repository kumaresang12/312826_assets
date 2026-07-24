import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  UserRound,
  UsersRound,
} from "lucide-react";
import {
  academicApi,
  attendanceApi,
  authApi,
  dashboardApi,
  leaveApi,
  notificationsApi,
  parentsApi,
  reportsApi,
  settingsApi,
  studentsApi,
  teachersApi,
} from "./api-client";
import type {
  AnnouncementRead,
  AttendanceRecordInput,
  AttendanceSessionRead,
  ClassRead,
  DashboardRead,
  HolidayRead,
  LeaveRead,
  LoginRequest,
  NotificationRead,
  ParentRead,
  RegisterRequest,
  ReportRead,
  Role,
  SectionRead,
  StudentCreate,
  StudentRead,
  SubjectRead,
  TeacherRead,
  TimetableEntryRead,
  UserRead,
} from "./types";

type Theme = "light" | "dark";

type SortDirection = "asc" | "desc";

interface AuthState {
  user: UserRead | null;
  loading: boolean;
}

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  roles: Role[];
}

const allRoles: Role[] = ["ADMIN", "TEACHER", "STUDENT", "PARENT"];

const navItems: NavItem[] = [
  { to: "/dashboard/admin", label: "Admin dashboard", icon: <LayoutDashboard size={18} />, roles: ["ADMIN"] },
  { to: "/dashboard/teacher", label: "Teacher dashboard", icon: <LayoutDashboard size={18} />, roles: ["TEACHER"] },
  { to: "/dashboard/student", label: "Student dashboard", icon: <LayoutDashboard size={18} />, roles: ["STUDENT"] },
  { to: "/dashboard/parent", label: "Parent dashboard", icon: <LayoutDashboard size={18} />, roles: ["PARENT"] },
  { to: "/students", label: "Students", icon: <GraduationCap size={18} />, roles: ["ADMIN", "TEACHER"] },
  { to: "/teachers", label: "Teachers", icon: <UsersRound size={18} />, roles: ["ADMIN"] },
  { to: "/parents", label: "Parents", icon: <UsersRound size={18} />, roles: ["ADMIN"] },
  { to: "/classes", label: "Classes", icon: <BookOpen size={18} />, roles: allRoles },
  { to: "/subjects", label: "Subjects", icon: <BookOpen size={18} />, roles: ["ADMIN", "TEACHER", "STUDENT"] },
  { to: "/timetables", label: "Timetable", icon: <CalendarDays size={18} />, roles: ["ADMIN", "TEACHER", "STUDENT"] },
  { to: "/calendar", label: "Calendar", icon: <CalendarDays size={18} />, roles: allRoles },
  { to: "/attendance", label: "Attendance", icon: <ClipboardCheck size={18} />, roles: ["ADMIN", "TEACHER"] },
  { to: "/leaves", label: "Leaves", icon: <FileText size={18} />, roles: allRoles },
  { to: "/holidays", label: "Holidays", icon: <CalendarDays size={18} />, roles: allRoles },
  { to: "/reports", label: "Reports", icon: <FileText size={18} />, roles: ["ADMIN", "TEACHER"] },
  { to: "/notifications", label: "Notifications", icon: <Bell size={18} />, roles: allRoles },
  { to: "/announcements", label: "Announcements", icon: <Megaphone size={18} />, roles: allRoles },
  { to: "/settings", label: "Settings", icon: <Settings size={18} />, roles: ["ADMIN"] },
  { to: "/profile", label: "Profile", icon: <UserRound size={18} />, roles: allRoles },
];

function useAsyncData<T>(loader: () => Promise<T>, deps: React.DependencyList): { data: T | null; loading: boolean; error: string | null; reload: () => void } {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loader()
      .then((value) => {
        if (active) setData(value);
      })
      .catch((reason: { message?: string }) => {
        if (active) setError(reason.message ?? "Unable to load data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [...deps, version]);

  return { data, loading, error, reload };
}

function StatusBadge({ value }: { value: string }) {
  const lowered = value.toLowerCase();
  const tone = lowered.includes("approved") || lowered.includes("present") || lowered.includes("active") ? "success" : lowered.includes("pending") || lowered.includes("draft") ? "warning" : lowered.includes("reject") || lowered.includes("absent") ? "danger" : "";
  return <span className={`badge ${tone}`}>{value}</span>;
}

function Card({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      {(title || action) && (
        <div className="card-header">
          {title ? <h2 className="card-title">{title}</h2> : <span />}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function DataState({ loading, error, children }: { loading: boolean; error: string | null; children: ReactNode }) {
  if (loading) return <Card><p className="muted">Loading current school data...</p></Card>;
  if (error) return <Card><p className="error">{error}</p></Card>;
  return <>{children}</>;
}

function LoginPage({ onLogin }: { onLogin: (response: { token: string; user: UserRead }) => void }) {
  const [form, setForm] = useState<LoginRequest>({ email: "admin@demo.school", password: "Admin123" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await authApi.login(form);
      localStorage.setItem("serviceDeskToken", response.token);
      onLogin(response);
      navigate(`/dashboard/${response.user.role.toLowerCase()}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <Card title="service-desk">
        <div className="auth-card">
          <p className="muted">Role-based attendance, leave, and academic operations for Demo Public School.</p>
          <form className="form" onSubmit={submit}>
            <div className="field">
              <label>Email</label>
              <input className="input" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </div>
            <div className="field">
              <label>Password</label>
              <input className="input" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            </div>
            {error ? <p className="error">{error}</p> : null}
            <button className="btn primary" type="submit" disabled={loading}>{loading ? "Signing in" : "Sign in"}</button>
          </form>
          <p className="muted">Demo accounts: admin@demo.school, teacher@demo.school, student@demo.school, parent@demo.school.</p>
          <div className="tabs">
            <Link className="btn" to="/register">Register</Link>
            <Link className="btn" to="/forgot-password">Forgot password</Link>
          </div>
        </div>
      </Card>
    </main>
  );
}

function RegisterPage() {
  const [form, setForm] = useState<RegisterRequest>({ fullName: "", email: "", phone: "", password: "", role: "STUDENT", subjectIds: [], linkedStudentIds: [] });
  const [message, setMessage] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    await authApi.register(form);
    setMessage("Registration completed. Sign in after admin review in production; demo accounts are active immediately.");
  }
  return (
    <main className="auth-page">
      <Card title="Create service-desk account">
        <form className="form auth-card" onSubmit={submit}>
          <input className="input" placeholder="Full name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
          <input className="input" placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <input className="input" placeholder="Phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          <input className="input" placeholder="Password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          <select className="select" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as Role })}>
            {allRoles.map((role) => <option key={role} value={role}>{role}</option>)}
          </select>
          <button className="btn primary" type="submit">Register</button>
          {message ? <p className="notice">{message}</p> : null}
          <Link className="btn" to="/login">Back to login</Link>
        </form>
      </Card>
    </main>
  );
}

function SimplePublicPage({ title }: { title: string }) {
  return (
    <main className="auth-page">
      <Card title={title}>
        <div className="auth-card form">
          <p className="muted">Use the demo login or request an OTP from the API-backed authentication workflow.</p>
          <input className="input" placeholder="Email address" />
          <button className="btn primary">Continue</button>
          <Link className="btn" to="/login">Back to login</Link>
        </div>
      </Card>
    </main>
  );
}

function Sidebar({ user }: { user: UserRead }) {
  const available = navItems.filter((item) => item.roles.includes(user.role));
  return (
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><Shield size={20} /></span>service-desk</div>
      <nav className="nav-section">
        <div className="nav-label">Workspace</div>
        {available.map((item) => (
          <NavLink key={item.to} className="nav-link" to={item.to}>{item.icon}<span>{item.label}</span></NavLink>
        ))}
      </nav>
    </aside>
  );
}

function MobileNav({ user }: { user: UserRead }) {
  return (
    <nav className="mobile-nav">
      {navItems.filter((item) => item.roles.includes(user.role)).map((item) => (
        <NavLink key={item.to} className="btn" to={item.to}>{item.icon}{item.label}</NavLink>
      ))}
    </nav>
  );
}

function AppLayout({ user, onLogout, theme, setTheme, children }: { user: UserRead; onLogout: () => void; theme: Theme; setTheme: (theme: Theme) => void; children: ReactNode }) {
  return (
    <div className="app-shell">
      <Sidebar user={user} />
      <main className="main">
        <header className="header">
          <div>
            <h1>Demo Public School</h1>
            <span className="muted">Signed in as {user.fullName} · {user.role}</span>
          </div>
          <div className="header-actions">
            <button className="btn" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? <Moon size={16} /> : <Sun size={16} />}Theme</button>
            <button className="btn" onClick={onLogout}><LogOut size={16} />Logout</button>
          </div>
        </header>
        <MobileNav user={user} />
        <div className="content">{children}</div>
      </main>
    </div>
  );
}

function ProtectedRoute({ auth, children }: { auth: AuthState; children: ReactNode }) {
  if (auth.loading) return <main className="auth-page"><Card><p className="muted">Checking session...</p></Card></main>;
  if (!auth.user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleRoute({ user, roles, children }: { user: UserRead; roles: Role[]; children: ReactNode }) {
  if (!roles.includes(user.role)) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

function DashboardPage({ role }: { role: Role }) {
  const loader = useCallback(() => dashboardApi.get(role), [role]);
  const { data, loading, error } = useAsyncData<DashboardRead>(loader, [loader]);
  return (
    <DataState loading={loading} error={error}>
      <div className="grid grid-4">
        {Object.entries(data?.metrics ?? {}).map(([key, value]) => (
          <Card key={key}><div className="metric"><span className="metric-label">{key}</span><span className="metric-value">{value}</span></div></Card>
        ))}
      </div>
      <Card title={`${role} operational alerts`}>
        <div className="grid">{(data?.alerts ?? []).map((alert) => <div className="notice" key={alert}>{alert}</div>)}</div>
      </Card>
    </DataState>
  );
}

function StudentsPage() {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<"name" | "rollNumber">("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [form, setForm] = useState<StudentCreate>({ fullName: "", email: "", phone: "", admissionNumber: "", rollNumber: "", classId: "class_grade8", sectionId: "section_grade8_a", parentIds: [] });
  const loader = useCallback(() => studentsApi.list({ search: query }), [query]);
  const { data, loading, error, reload } = useAsyncData(loader, [loader]);

  const sorted = useMemo(() => {
    const rows = [...(data?.items ?? [])];
    rows.sort((left, right) => {
      const leftValue = sortKey === "name" ? left.user.fullName : left.rollNumber;
      const rightValue = sortKey === "name" ? right.user.fullName : right.rollNumber;
      return sortDirection === "asc" ? leftValue.localeCompare(rightValue) : rightValue.localeCompare(leftValue);
    });
    return rows;
  }, [data, sortDirection, sortKey]);

  function toggleSort(key: "name" | "rollNumber") {
    setSortKey(key);
    setSortDirection((direction) => (sortKey === key && direction === "asc" ? "desc" : "asc"));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    await studentsApi.create(form);
    setForm({ fullName: "", email: "", phone: "", admissionNumber: "", rollNumber: "", classId: "class_grade8", sectionId: "section_grade8_a", parentIds: [] });
    reload();
  }

  return (
    <DataState loading={loading} error={error}>
      <Card title="Student list" action={<div className="header-actions"><Search size={16} /><input className="input" placeholder="Search students" value={query} onChange={(event) => setQuery(event.target.value)} /></div>}>
        <div className="table-wrap"><table><thead><tr><th onClick={() => toggleSort("name")}>Name</th><th onClick={() => toggleSort("rollNumber")}>Roll</th><th>Admission</th><th>Status</th></tr></thead><tbody>{sorted.map((student) => <tr key={student.id}><td><Link to={`/students/${student.id}`}>{student.user.fullName}</Link></td><td>{student.rollNumber}</td><td>{student.admissionNumber}</td><td><StatusBadge value={student.archived ? "ARCHIVED" : "ACTIVE"} /></td></tr>)}</tbody></table></div>
      </Card>
      <Card title="Add student">
        <form className="grid grid-3" onSubmit={submit}>
          <input className="input" placeholder="Full name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} required />
          <input className="input" placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          <input className="input" placeholder="Phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required />
          <input className="input" placeholder="Admission number" value={form.admissionNumber} onChange={(event) => setForm({ ...form, admissionNumber: event.target.value })} required />
          <input className="input" placeholder="Roll number" value={form.rollNumber} onChange={(event) => setForm({ ...form, rollNumber: event.target.value })} required />
          <button className="btn primary" type="submit">Create student</button>
        </form>
      </Card>
    </DataState>
  );
}

function StudentDetailPage() {
  const { studentId } = useParams();
  const loader = useCallback(() => studentsApi.get(studentId ?? ""), [studentId]);
  const { data, loading, error } = useAsyncData<StudentRead>(loader, [loader]);
  return <DataState loading={loading} error={error}><Card title={data?.user.fullName}><div className="grid grid-3"><div><p className="metric-label">Roll number</p><p>{data?.rollNumber}</p></div><div><p className="metric-label">Admission</p><p>{data?.admissionNumber}</p></div><div><p className="metric-label">Threshold</p><p>{data?.attendanceThreshold}%</p></div></div></Card></DataState>;
}

function PeoplePage({ kind }: { kind: "teachers" | "parents" }) {
  const loader = useCallback(() => (kind === "teachers" ? teachersApi.list() : parentsApi.list()), [kind]);
  const { data, loading, error } = useAsyncData<{ items: Array<TeacherRead | ParentRead> }>(loader, [loader]);
  const items = data?.items ?? [];
  return <DataState loading={loading} error={error}><Card title={kind === "teachers" ? "Teacher management" : "Parent management"}><div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Details</th></tr></thead><tbody>{items.map((item: TeacherRead | ParentRead) => <tr key={item.id}><td>{item.user.fullName}</td><td>{item.user.email}</td><td>{item.user.phone}</td><td>{"employeeId" in item ? item.employeeId : `${item.linkedStudentIds.length} linked students`}</td></tr>)}</tbody></table></div></Card></DataState>;
}

function ClassesPage() {
  const classesLoader = useCallback(() => Promise.all([academicApi.classes(), academicApi.sections()]), []);
  const { data, loading, error } = useAsyncData<[ClassRead[], SectionRead[]]>(classesLoader, [classesLoader]);
  return <DataState loading={loading} error={error}><div className="grid grid-2">{(data?.[0] ?? []).map((item) => <Card key={item.id} title={item.name}><p className="muted">Academic year {item.academicYearId}</p><div className="tabs">{(data?.[1] ?? []).filter((section) => section.classId === item.id).map((section) => <span className="badge" key={section.id}>Section {section.name} · {section.studentIds.length}/{section.capacity}</span>)}</div></Card>)}</div></DataState>;
}

function SubjectsPage() {
  const loader = useCallback(() => academicApi.subjects(), []);
  const { data, loading, error } = useAsyncData<SubjectRead[]>(loader, [loader]);
  return <DataState loading={loading} error={error}><Card title="Subjects"><div className="table-wrap"><table><thead><tr><th>Name</th><th>Code</th><th>Teachers</th><th>Status</th></tr></thead><tbody>{(data ?? []).map((subject) => <tr key={subject.id}><td>{subject.name}</td><td>{subject.code}</td><td>{subject.teacherIds.length}</td><td><StatusBadge value={subject.active ? "ACTIVE" : "ARCHIVED"} /></td></tr>)}</tbody></table></div></Card></DataState>;
}

function TimetablePage() {
  const loader = useCallback(() => academicApi.timetables(), []);
  const { data, loading, error } = useAsyncData<TimetableEntryRead[]>(loader, [loader]);
  return <DataState loading={loading} error={error}><Card title="Weekly timetable"><div className="grid grid-3">{(data ?? []).map((entry) => <div className="notice" key={entry.id}><strong>{entry.dayOfWeek}</strong><p>{entry.startTime} - {entry.endTime}</p><p className="muted">Room {entry.room ?? "TBA"}</p></div>)}</div></Card></DataState>;
}

function CalendarPage() {
  return <Card title="Academic calendar"><p className="muted">Calendar events, holidays, and timetable overrides are consolidated here for every role.</p></Card>;
}

function AttendanceSessionsPage() {
  const loader = useCallback(() => attendanceApi.listSessions(), []);
  const { data, loading, error, reload } = useAsyncData(loader, [loader]);
  async function createSession() {
    await attendanceApi.createSession({ date: new Date().toISOString().slice(0, 10), classId: "class_grade8", sectionId: "section_grade8_a", subjectId: "subject_math8", teacherId: "teacher_demo" });
    reload();
  }
  return <DataState loading={loading} error={error}><Card title="Attendance sessions" action={<button className="btn primary" onClick={createSession}>New session</button>}><div className="table-wrap"><table><thead><tr><th>Date</th><th>Class</th><th>Subject</th><th>Status</th><th>Open</th></tr></thead><tbody>{(data?.items ?? []).map((session) => <tr key={session.id}><td>{session.date}</td><td>{session.classId}</td><td>{session.subjectId}</td><td><StatusBadge value={session.status} /></td><td><Link className="btn" to={`/attendance/${session.id}`}>Mark</Link></td></tr>)}</tbody></table></div></Card></DataState>;
}

function AttendanceMarkingPage() {
  const { sessionId } = useParams();
  const loader = useCallback(() => attendanceApi.getSession(sessionId ?? ""), [sessionId]);
  const { data, loading, error, reload } = useAsyncData<AttendanceSessionRead>(loader, [loader]);
  const [records, setRecords] = useState<AttendanceRecordInput[]>([]);

  useEffect(() => {
    if (data) setRecords(data.records.map((record) => ({ studentId: record.studentId, status: record.status, remarks: record.remarks })));
  }, [data]);

  async function submit() {
    if (!sessionId) return;
    await attendanceApi.submit(sessionId, records);
    reload();
  }

  return <DataState loading={loading} error={error}><Card title="Attendance marking" action={<button className="btn primary" onClick={submit}>Submit attendance</button>}><p className="muted">Session {data?.id} is {data?.status}.</p>{records.length === 0 ? <p className="notice">No records yet. Use backend roster import or submit seeded students through the API.</p> : records.map((record) => <div className="notice" key={record.studentId}><strong>{record.studentId}</strong><StatusBadge value={record.status} /></div>)}</Card></DataState>;
}

function LeavesPage() {
  const loader = useCallback(() => leaveApi.list(), []);
  const { data, loading, error } = useAsyncData<LeaveRead[]>(loader, [loader]);
  return <DataState loading={loading} error={error}><Card title="Leave requests"><div className="table-wrap"><table><thead><tr><th>Type</th><th>Dates</th><th>Reason</th><th>Status</th></tr></thead><tbody>{(data ?? []).map((leave) => <tr key={leave.id}><td>{leave.type}</td><td>{leave.startDate} to {leave.endDate}</td><td>{leave.reason}</td><td><StatusBadge value={leave.status} /></td></tr>)}</tbody></table></div></Card></DataState>;
}

function HolidaysPage() {
  const loader = useCallback(() => leaveApi.holidays(), []);
  const { data, loading, error } = useAsyncData<HolidayRead[]>(loader, [loader]);
  return <DataState loading={loading} error={error}><Card title="Holiday calendar"><div className="grid grid-3">{(data ?? []).map((holiday) => <div className="notice" key={holiday.id}><strong>{holiday.title}</strong><p>{holiday.startDate} to {holiday.endDate}</p><p>{holiday.description}</p></div>)}</div></Card></DataState>;
}

function ReportsPage() {
  const [report, setReport] = useState<ReportRead | null>(null);
  async function generate() {
    setReport(await reportsApi.attendance({ reportType: "attendance" }));
  }
  return <Card title="Reports" action={<button className="btn primary" onClick={generate}>Generate attendance report</button>}>{report ? <div className="grid grid-3">{Object.entries(report.summary).map(([key, value]) => <div className="notice" key={key}><strong>{key}</strong><p>{String(value)}</p></div>)}</div> : <p className="muted">Generate attendance, subject attendance, leave summary, consecutive absence, and teacher compliance reports.</p>}</Card>;
}

function NotificationsPage() {
  const loader = useCallback(() => notificationsApi.list(), []);
  const { data, loading, error, reload } = useAsyncData<NotificationRead[]>(loader, [loader]);
  async function readAll() {
    await notificationsApi.readAll();
    reload();
  }
  return <DataState loading={loading} error={error}><Card title="Notifications" action={<button className="btn" onClick={readAll}>Mark all read</button>}><div className="grid">{(data ?? []).map((item) => <div className="notice" key={item.id}><strong>{item.title}</strong><p>{item.message}</p><StatusBadge value={item.status} /></div>)}</div></Card></DataState>;
}

function AnnouncementsPage() {
  const loader = useCallback(() => notificationsApi.announcements(), []);
  const { data, loading, error } = useAsyncData<AnnouncementRead[]>(loader, [loader]);
  return <DataState loading={loading} error={error}><Card title="Announcements"><div className="grid">{(data ?? []).length === 0 ? <p className="muted">No announcements have been published.</p> : (data ?? []).map((item) => <div className="notice" key={item.id}><strong>{item.title}</strong><p>{item.message}</p><span className="badge">{item.audience}</span></div>)}</div></Card></DataState>;
}

function SettingsPage() {
  const loader = useCallback(() => Promise.all([settingsApi.schoolProfile(), settingsApi.attendanceRules()]), []);
  const { data, loading, error } = useAsyncData(loader, [loader]);
  return <DataState loading={loading} error={error}><div className="grid grid-2"><Card title="School profile"><p className="metric-value">{data?.[0].schoolName}</p><p className="muted">{data?.[0].address}</p><p>{data?.[0].timezone}</p></Card><Card title="Attendance rules"><div className="grid"><p>Low attendance threshold: {data?.[1].lowAttendanceThreshold}%</p><p>Lock time: {data?.[1].attendanceLockTime}</p><p>OTP expiry: {data?.[1].otpExpiryMinutes} minutes</p></div></Card></div></DataState>;
}

function ProfilePage({ user }: { user: UserRead }) {
  return <Card title="Profile"><div className="grid grid-3"><div><p className="metric-label">Name</p><p>{user.fullName}</p></div><div><p className="metric-label">Email</p><p>{user.email}</p></div><div><p className="metric-label">Role</p><StatusBadge value={user.role} /></div></div></Card>;
}

function UnauthorizedPage() {
  return <Card title="Unauthorized"><p className="muted">Your role cannot access this page.</p><Link className="btn" to="/profile">Go to profile</Link></Card>;
}

function NotFoundPage() {
  return <Card title="Page not found"><p className="muted">The requested screen is not available.</p><Link className="btn" to="/profile">Go to profile</Link></Card>;
}

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ user: null, loading: true });
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem("serviceDeskTheme") as Theme | null) ?? "light");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("serviceDeskTheme", theme);
  }, [theme]);

  useEffect(() => {
    const token = localStorage.getItem("serviceDeskToken");
    if (!token) {
      setAuth({ user: null, loading: false });
      return;
    }
    let active = true;
    authApi.me()
      .then((user) => {
        if (active) setAuth({ user, loading: false });
      })
      .catch(() => {
        localStorage.removeItem("serviceDeskToken");
        if (active) setAuth({ user: null, loading: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("serviceDeskToken");
    setAuth({ user: null, loading: false });
  }, []);

  const onLogin = useCallback((response: { token: string; user: UserRead }) => {
    setAuth({ user: response.user, loading: false });
  }, []);

  const user = auth.user;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={`/dashboard/${user.role.toLowerCase()}`} replace /> : <LoginPage onLogin={onLogin} />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-otp" element={<SimplePublicPage title="Verify OTP" />} />
      <Route path="/forgot-password" element={<SimplePublicPage title="Forgot password" />} />
      <Route path="/reset-password" element={<SimplePublicPage title="Reset password" />} />
      <Route path="/*" element={<ProtectedRoute auth={auth}>{user ? <AppLayout user={user} onLogout={logout} theme={theme} setTheme={setTheme}><Routes><Route path="/" element={<Navigate to={`/dashboard/${user.role.toLowerCase()}`} replace />} /><Route path="/dashboard/admin" element={<RoleRoute user={user} roles={["ADMIN"]}><DashboardPage role="ADMIN" /></RoleRoute>} /><Route path="/dashboard/teacher" element={<RoleRoute user={user} roles={["TEACHER"]}><DashboardPage role="TEACHER" /></RoleRoute>} /><Route path="/dashboard/student" element={<RoleRoute user={user} roles={["STUDENT"]}><DashboardPage role="STUDENT" /></RoleRoute>} /><Route path="/dashboard/parent" element={<RoleRoute user={user} roles={["PARENT"]}><DashboardPage role="PARENT" /></RoleRoute>} /><Route path="/students" element={<RoleRoute user={user} roles={["ADMIN", "TEACHER"]}><StudentsPage /></RoleRoute>} /><Route path="/students/:studentId" element={<StudentDetailPage />} /><Route path="/teachers" element={<RoleRoute user={user} roles={["ADMIN"]}><PeoplePage kind="teachers" /></RoleRoute>} /><Route path="/parents" element={<RoleRoute user={user} roles={["ADMIN"]}><PeoplePage kind="parents" /></RoleRoute>} /><Route path="/classes" element={<ClassesPage />} /><Route path="/subjects" element={<SubjectsPage />} /><Route path="/timetables" element={<TimetablePage />} /><Route path="/calendar" element={<CalendarPage />} /><Route path="/attendance" element={<RoleRoute user={user} roles={["ADMIN", "TEACHER"]}><AttendanceSessionsPage /></RoleRoute>} /><Route path="/attendance/:sessionId" element={<RoleRoute user={user} roles={["ADMIN", "TEACHER"]}><AttendanceMarkingPage /></RoleRoute>} /><Route path="/leaves" element={<LeavesPage />} /><Route path="/holidays" element={<HolidaysPage />} /><Route path="/reports" element={<RoleRoute user={user} roles={["ADMIN", "TEACHER"]}><ReportsPage /></RoleRoute>} /><Route path="/notifications" element={<NotificationsPage />} /><Route path="/announcements" element={<AnnouncementsPage />} /><Route path="/settings" element={<RoleRoute user={user} roles={["ADMIN"]}><SettingsPage /></RoleRoute>} /><Route path="/profile" element={<ProfilePage user={user} />} /><Route path="/unauthorized" element={<UnauthorizedPage />} /><Route path="*" element={<NotFoundPage />} /></Routes></AppLayout> : null}</ProtectedRoute>} />
    </Routes>
  );
}
