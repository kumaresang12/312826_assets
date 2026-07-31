import { useState, useEffect, createContext, useContext } from "react";
import { Routes, Route, Navigate, Link, useLocation, useNavigate } from "react-router-dom";
import {
  Wallet,
  LayoutDashboard,
  Receipt,
  Tag,
  Users,
  LogOut,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Edit2,
  Trash2,
  Copy,
  ArrowRight,
  UserPlus,
} from "lucide-react";
import * as api from "./api-client";
import type {
  User,
  Category,
  Expense,
  Group,
  Balance,
  ExpenseFilters,
  Settlement,
} from "./types";

// ============================================================
// Auth Context
// ============================================================

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, refreshToken: string, user: User) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("access_token")
  );

  useEffect(() => {
    if (token && !user) {
      api.getCurrentUser().then((res) => setUser(res.data)).catch(() => {
        localStorage.removeItem("access_token");
        setToken(null);
      });
    }
  }, [token, user]);

  const login = (newToken: string, refreshToken: string, userData: User) => {
    localStorage.setItem("access_token", newToken);
    localStorage.setItem("refresh_token", refreshToken);
    setToken(newToken);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

// ============================================================
// Auth Pages
// ============================================================

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.login({ email, password });
      login(res.access_token, res.refresh_token, res.user);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <h1><Wallet /> Daily Expense Tracker</h1>
        </div>
        <h2 className="auth-title">Welcome back</h2>
        <p className="auth-subtitle">Sign in to your account to continue</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="auth-footer">
          Don't have an account? <Link to="/register">Sign up</Link>
        </p>
      </div>
    </div>
  );
}

function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.register({ email, password, name });
      login(res.access_token, res.refresh_token, res.user);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <h1><Wallet /> Daily Expense Tracker</h1>
        </div>
        <h2 className="auth-title">Create account</h2>
        <p className="auth-subtitle">Start tracking your expenses today</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}
          <div className="form-group">
            <label className="form-label">Name</label>
            <input
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={8}
              required
            />
            <span className="form-hint" style={{ fontSize: "0.75rem", color: "#6B7280" }}>
              Must be at least 8 characters with 1 uppercase and 1 number
            </span>
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>
        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

// ============================================================
// Layout
// ============================================================

function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navItems = [
    { path: "/", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/expenses", icon: Receipt, label: "Expenses" },
    { path: "/categories", icon: Tag, label: "Categories" },
    { path: "/groups", icon: Users, label: "Groups" },
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <Wallet />
            <span>ExpenseTracker</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Menu</div>
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${location.pathname === item.path ? "active" : ""}`}
              >
                <item.icon />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </nav>
        <div className="sidebar-footer">
          <div className="user-menu" onClick={logout}>
            <div className="user-avatar">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
            <LogOut size={18} />
          </div>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}

// ============================================================
// Dashboard Page
// ============================================================

function DashboardPage() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [groupCount, setGroupCount] = useState(0);

  useEffect(() => {
    api.getExpenses({ per_page: 5 }).then((res) => {
      setExpenses(res.data);
      const total = res.data.reduce((sum, e) => sum + Number(e.amount), 0);
      setTotalSpent(total);
    });
    api.getGroups().then((res) => setGroupCount(res.data.length));
  }, []);

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Welcome back, {user?.name?.split(" ")[0]}</h1>
        <p className="page-subtitle">Here's an overview of your expenses</p>
      </div>
      <div className="page-content">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon stat-icon-primary">
              <Wallet />
            </div>
            <div className="stat-value">${totalSpent.toFixed(2)}</div>
            <div className="stat-label">Total spent this month</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-icon-secondary">
              <Receipt />
            </div>
            <div className="stat-value">{expenses.length}</div>
            <div className="stat-label">Recent expenses</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-icon-primary">
              <Users />
            </div>
            <div className="stat-value">{groupCount}</div>
            <div className="stat-label">Groups</div>
          </div>
        </div>

        <div className="card mt-6">
          <div className="card-header">
            <h2 className="card-title">Recent Expenses</h2>
            <Link to="/expenses" className="btn btn-secondary btn-sm">
              View all
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {expenses.length === 0 ? (
              <div className="empty-state">
                <Receipt />
                <h3>No expenses yet</h3>
                <p>Start tracking your spending by adding an expense</p>
                <Link to="/expenses" className="btn btn-primary">
                  <Plus size={18} /> Add expense
                </Link>
              </div>
            ) : (
              expenses.map((expense) => (
                <div key={expense.id} className="expense-item">
                  <div
                    className="expense-icon"
                    style={{ backgroundColor: (expense.category?.color || "#95A5A6") + "20", color: expense.category?.color || "#95A5A6" }}
                  >
                    <Tag />
                  </div>
                  <div className="expense-info">
                    <div className="expense-description">
                      {expense.description || expense.category?.name || "Expense"}
                    </div>
                    <div className="expense-meta">
                      <span>{expense.category?.name}</span>
                      <span>•</span>
                      <span>{new Date(expense.expense_date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="expense-amount">${Number(expense.amount).toFixed(2)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

// ============================================================
// Expenses Page
// ============================================================

function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState<ExpenseFilters>({ page: 1, per_page: 20 });
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const loadExpenses = () => {
    api.getExpenses(filters).then((res) => {
      setExpenses(res.data);
      setTotal(res.meta.total);
    });
  };

  useEffect(() => {
    loadExpenses();
    api.getCategories().then((res) => setCategories(res.data));
  }, [filters]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters({ ...filters, search: searchTerm, page: 1 });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this expense?")) {
      await api.deleteExpense(id);
      loadExpenses();
    }
  };

  const totalPages = Math.ceil(total / (filters.per_page || 20));

  return (
    <Layout>
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-subtitle">Track and manage your spending</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditingExpense(null); setShowModal(true); }}>
          <Plus size={18} /> Add expense
        </button>
      </div>
      <div className="page-content">
        <div className="filters">
          <form className="search-input" onSubmit={handleSearch}>
            <Search />
            <input
              type="text"
              placeholder="Search expenses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </form>
          <div className="filter-group">
            <label className="filter-label">Category:</label>
            <select
              className="form-select"
              value={filters.category_id || ""}
              onChange={(e) => setFilters({ ...filters, category_id: e.target.value || undefined, page: 1 })}
              style={{ width: "auto" }}
            >
              <option value="">All</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">From:</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_from || ""}
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })}
              style={{ width: "auto" }}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">To:</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_to || ""}
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })}
              style={{ width: "auto" }}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-body" style={{ padding: 0 }}>
            {expenses.length === 0 ? (
              <div className="empty-state">
                <Receipt />
                <h3>No expenses found</h3>
                <p>Try adjusting your filters or add a new expense</p>
              </div>
            ) : (
              expenses.map((expense) => (
                <div key={expense.id} className="expense-item">
                  <div
                    className="expense-icon"
                    style={{ backgroundColor: (expense.category?.color || "#95A5A6") + "20", color: expense.category?.color || "#95A5A6" }}
                  >
                    <Tag />
                  </div>
                  <div className="expense-info">
                    <div className="expense-description">
                      {expense.description || expense.category?.name || "Expense"}
                    </div>
                    <div className="expense-meta">
                      <span>{expense.category?.name}</span>
                      <span>•</span>
                      <span>{new Date(expense.expense_date).toLocaleDateString()}</span>
                      {expense.group_id && (
                        <>
                          <span>•</span>
                          <span className="badge badge-secondary">Shared</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className={`expense-amount ${expense.group_id ? "expense-split" : ""}`}>
                    ${Number(expense.amount).toFixed(2)}
                  </div>
                  <div className="table-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => { setEditingExpense(expense); setShowModal(true); }}>
                      <Edit2 size={16} />
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(expense.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
          {totalPages > 1 && (
            <div className="card-footer">
              <div className="pagination">
                <button
                  className="pagination-btn"
                  disabled={filters.page === 1}
                  onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
                >
                  <ChevronLeft size={18} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
                  <button
                    key={page}
                    className={`pagination-btn ${filters.page === page ? "active" : ""}`}
                    onClick={() => setFilters({ ...filters, page })}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <ExpenseModal
          expense={editingExpense}
          categories={categories}
          onClose={() => setShowModal(false)}
          onSave={() => { setShowModal(false); loadExpenses(); }}
        />
      )}
    </Layout>
  );
}

interface ExpenseModalProps {
  expense: Expense | null;
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
}

function ExpenseModal({ expense, categories, onClose, onSave }: ExpenseModalProps) {
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [description, setDescription] = useState(expense?.description || "");
  const [date, setDate] = useState(expense?.expense_date || new Date().toISOString().split("T")[0]);
  const [categoryId, setCategoryId] = useState(expense?.category_id || categories[0]?.id || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (expense) {
        await api.updateExpense(expense.id, {
          amount: parseFloat(amount),
          description,
          expense_date: date,
          category_id: categoryId,
        });
      } else {
        await api.createExpense({
          amount: parseFloat(amount),
          description,
          expense_date: date,
          category_id: categoryId,
        });
      }
      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save expense");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{expense ? "Edit Expense" : "Add Expense"}</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="form-error mb-4">{error}</div>}
            <div className="form-group">
              <label className="form-label">Amount</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="form-input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
            <div className="form-group mt-4">
              <label className="form-label">Category</label>
              <select className="form-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group mt-4">
              <label className="form-label">Date</label>
              <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="form-group mt-4">
              <label className="form-label">Description (optional)</label>
              <input
                type="text"
                className="form-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What was this expense for?"
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Saving..." : expense ? "Update" : "Add Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================
// Categories Page
// ============================================================

function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const loadCategories = () => {
    api.getCategories().then((res) => setCategories(res.data));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this category?")) {
      await api.deleteCategory(id);
      loadCategories();
    }
  };

  return (
    <Layout>
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">Organize your expenses by category</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditingCategory(null); setShowModal(true); }}>
          <Plus size={18} /> Add category
        </button>
      </div>
      <div className="page-content">
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Color</th>
                  <th style={{ width: 100 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            backgroundColor: cat.color || "#95A5A6",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#fff",
                          }}
                        >
                          <Tag size={16} />
                        </div>
                        <span style={{ fontWeight: 500 }}>{cat.name}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${cat.is_default ? "badge-secondary" : "badge-primary"}`}>
                        {cat.is_default ? "Default" : "Custom"}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div style={{ width: 20, height: 20, borderRadius: 4, backgroundColor: cat.color || "#95A5A6" }} />
                        <span style={{ fontFamily: "monospace", fontSize: "0.875rem" }}>{cat.color}</span>
                      </div>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => { setEditingCategory(cat); setShowModal(true); }}>
                          <Edit2 size={16} />
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(cat.id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <CategoryModal
          category={editingCategory}
          onClose={() => setShowModal(false)}
          onSave={() => { setShowModal(false); loadCategories(); }}
        />
      )}
    </Layout>
  );
}

interface CategoryModalProps {
  category: Category | null;
  onClose: () => void;
  onSave: () => void;
}

function CategoryModal({ category, onClose, onSave }: CategoryModalProps) {
  const [name, setName] = useState(category?.name || "");
  const [color, setColor] = useState(category?.color || "#10B981");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (category) {
        await api.updateCategory(category.id, { name, color });
      } else {
        await api.createCategory({ name, color });
      }
      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save category");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{category ? "Edit Category" : "Add Category"}</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="form-error mb-4">{error}</div>}
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Category name"
                required
              />
            </div>
            <div className="form-group mt-4">
              <label className="form-label">Color</label>
              <div className="flex items-center gap-4">
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: 50, height: 40, border: "none", cursor: "pointer" }} />
                <input type="text" className="form-input" value={color} onChange={(e) => setColor(e.target.value)} pattern="^#[0-9A-Fa-f]{6}$" style={{ fontFamily: "monospace" }} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Saving..." : category ? "Update" : "Add Category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================
// Groups Page
// ============================================================

function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);

  const loadGroups = () => {
    api.getGroups().then((res) => setGroups(res.data));
  };

  useEffect(() => {
    loadGroups();
  }, []);

  if (selectedGroup) {
    return (
      <GroupDetailPage
        group={selectedGroup}
        onBack={() => { setSelectedGroup(null); loadGroups(); }}
      />
    );
  }

  return (
    <Layout>
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Groups</h1>
          <p className="page-subtitle">Share expenses with friends and family</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={() => setShowJoinModal(true)}>
            Join group
          </button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={18} /> Create group
          </button>
        </div>
      </div>
      <div className="page-content">
        {groups.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <Users />
              <h3>No groups yet</h3>
              <p>Create a group to start sharing expenses with others</p>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                <Plus size={18} /> Create group
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
            {groups.map((group) => (
              <div key={group.id} className="group-card" onClick={() => setSelectedGroup(group)}>
                <div className="group-header">
                  <h3 className="group-name">{group.name}</h3>
                </div>
                {group.description && (
                  <p style={{ fontSize: "0.875rem", color: "#6B7280", marginBottom: "1rem" }}>
                    {group.description}
                  </p>
                )}
                <div className="group-members">
                  <div className="group-members-avatars">
                    {group.members.slice(0, 3).map((member) => (
                      <div key={member.user_id} className="user-avatar">
                        {member.user?.name?.charAt(0).toUpperCase() || "?"}
                      </div>
                    ))}
                  </div>
                  <span className="group-members-count">{group.members.length} members</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <GroupModal
          onClose={() => setShowModal(false)}
          onSave={() => { setShowModal(false); loadGroups(); }}
        />
      )}

      {showJoinModal && (
        <JoinGroupModal
          onClose={() => setShowJoinModal(false)}
          onJoin={() => { setShowJoinModal(false); loadGroups(); }}
        />
      )}
    </Layout>
  );
}

interface GroupModalProps {
  onClose: () => void;
  onSave: () => void;
}

function GroupModal({ onClose, onSave }: GroupModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.createGroup({ name, description: description || undefined });
      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create group");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Create Group</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="form-error mb-4">{error}</div>}
            <div className="form-group">
              <label className="form-label">Group Name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Roommates, Family"
                required
              />
            </div>
            <div className="form-group mt-4">
              <label className="form-label">Description (optional)</label>
              <input
                type="text"
                className="form-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this group for?"
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Creating..." : "Create Group"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface JoinGroupModalProps {
  onClose: () => void;
  onJoin: () => void;
}

function JoinGroupModal({ onClose, onJoin }: JoinGroupModalProps) {
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.joinGroup("_", { invite_code: inviteCode });
      onJoin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid invite code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Join Group</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="form-error mb-4">{error}</div>}
            <div className="form-group">
              <label className="form-label">Invite Code</label>
              <input
                type="text"
                className="form-input"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="Enter 8-character code"
                maxLength={8}
                required
                style={{ fontFamily: "monospace", letterSpacing: "0.1em" }}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Joining..." : "Join Group"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================
// Group Detail Page
// ============================================================

interface GroupDetailPageProps {
  group: Group;
  onBack: () => void;
}

function GroupDetailPage({ group, onBack }: GroupDetailPageProps) {
  const { user } = useAuth();
  const [balances, setBalances] = useState<Balance[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    api.getGroupBalances(group.id).then((res) => setBalances(res.data));
    api.getGroupSettlements(group.id).then((res) => setSettlements(res.data));
  }, [group.id]);

  const copyInviteCode = () => {
    navigator.clipboard.writeText(group.invite_code);
    alert("Invite code copied to clipboard!");
  };

  // isAdmin can be used for admin-only features in the future
  const isAdmin = group.members.find((m) => m.user_id === user?.id)?.role === "admin";
  // Use the variable to avoid lint errors
  console.debug("User is admin:", isAdmin);

  return (
    <Layout>
      <div className="page-header">
        <button className="btn btn-ghost" onClick={onBack} style={{ marginBottom: "0.5rem" }}>
          <ChevronLeft size={18} /> Back to groups
        </button>
        <div className="flex justify-between items-center">
          <div>
            <h1 className="page-title">{group.name}</h1>
            {group.description && <p className="page-subtitle">{group.description}</p>}
          </div>
          <div className="flex gap-2">
            <button className="btn btn-secondary" onClick={() => setShowInviteModal(true)}>
              <UserPlus size={18} /> Invite
            </button>
            {balances.length > 0 && (
              <button className="btn btn-primary" onClick={() => setShowSettleModal(true)}>
                Settle up
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="page-content">
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "1.5rem" }}>
          <div>
            <div className="card mb-6">
              <div className="card-header">
                <h2 className="card-title">Balances</h2>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {balances.length === 0 ? (
                  <div className="empty-state" style={{ padding: "2rem" }}>
                    <h3>All settled up!</h3>
                    <p>No outstanding balances in this group</p>
                  </div>
                ) : (
                  balances.map((balance, idx) => (
                    <div key={idx} className="balance-card">
                      <div className="balance-users">
                        <div className="user-avatar" style={{ width: 36, height: 36 }}>
                          {balance.from_user?.name?.charAt(0) || "?"}
                        </div>
                        <span style={{ fontWeight: 500 }}>{balance.from_user?.name}</span>
                        <ArrowRight className="balance-arrow" size={20} />
                        <div className="user-avatar" style={{ width: 36, height: 36 }}>
                          {balance.to_user?.name?.charAt(0) || "?"}
                        </div>
                        <span style={{ fontWeight: 500 }}>{balance.to_user?.name}</span>
                      </div>
                      <div className="balance-amount">${Number(balance.amount).toFixed(2)}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Settlement History</h2>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {settlements.length === 0 ? (
                  <div className="empty-state" style={{ padding: "2rem" }}>
                    <p>No settlements recorded yet</p>
                  </div>
                ) : (
                  settlements.map((settlement) => (
                    <div key={settlement.id} className="expense-item">
                      <div className="expense-info">
                        <div className="expense-description">
                          {settlement.from_user?.name} paid {settlement.to_user?.name}
                        </div>
                        <div className="expense-meta">
                          <span>{new Date(settlement.created_at).toLocaleDateString()}</span>
                          {settlement.note && (
                            <>
                              <span>•</span>
                              <span>{settlement.note}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="expense-amount">${Number(settlement.amount).toFixed(2)}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Members ({group.members.length})</h2>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {group.members.map((member) => (
                  <div key={member.user_id} className="expense-item">
                    <div className="user-avatar" style={{ width: 36, height: 36 }}>
                      {member.user?.name?.charAt(0) || "?"}
                    </div>
                    <div className="expense-info">
                      <div className="expense-description">{member.user?.name}</div>
                      <div className="expense-meta">{member.user?.email}</div>
                    </div>
                    {member.role === "admin" && <span className="badge badge-primary">Admin</span>}
                  </div>
                ))}
              </div>
              <div className="card-footer">
                <div className="flex items-center justify-between">
                  <span style={{ fontSize: "0.875rem", color: "#6B7280" }}>Invite Code:</span>
                  <div className="invite-code">
                    <span>{group.invite_code}</span>
                    <button className="btn btn-ghost btn-sm" onClick={copyInviteCode}>
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showSettleModal && (
        <SettleModal
          groupId={group.id}
          balances={balances}
          onClose={() => setShowSettleModal(false)}
          onSettle={() => {
            setShowSettleModal(false);
            api.getGroupBalances(group.id).then((res) => setBalances(res.data));
            api.getGroupSettlements(group.id).then((res) => setSettlements(res.data));
          }}
        />
      )}

      {showInviteModal && (
        <InviteModal
          groupId={group.id}
          inviteCode={group.invite_code}
          onClose={() => setShowInviteModal(false)}
        />
      )}
    </Layout>
  );
}

interface SettleModalProps {
  groupId: string;
  balances: Balance[];
  onClose: () => void;
  onSettle: () => void;
}

function SettleModal({ groupId, balances, onClose, onSettle }: SettleModalProps) {
  const { user } = useAuth();
  const [toUserId, setToUserId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const myBalances = balances.filter((b) => b.from_user_id === user?.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.createSettlement(groupId, {
        to_user_id: toUserId,
        amount: parseFloat(amount),
        note: note || undefined,
      });
      onSettle();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record settlement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Settle Up</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="form-error mb-4">{error}</div>}
            {myBalances.length === 0 ? (
              <p style={{ textAlign: "center", color: "#6B7280" }}>You don't owe anyone in this group</p>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">Pay to</label>
                  <select className="form-select" value={toUserId} onChange={(e) => setToUserId(e.target.value)} required>
                    <option value="">Select person</option>
                    {myBalances.map((b) => (
                      <option key={b.to_user_id} value={b.to_user_id}>
                        {b.to_user?.name} (you owe ${Number(b.amount).toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group mt-4">
                  <label className="form-label">Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-input"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    required
                  />
                </div>
                <div className="form-group mt-4">
                  <label className="form-label">Note (optional)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g., Venmo payment"
                  />
                </div>
              </>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            {myBalances.length > 0 && (
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Recording..." : "Record Payment"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

interface InviteModalProps {
  groupId: string;
  inviteCode: string;
  onClose: () => void;
}

function InviteModal({ groupId, inviteCode, onClose }: InviteModalProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.inviteToGroup(groupId, { email });
      setMessage(`Invitation sent to ${email}`);
      setEmail("");
    } catch {
      setMessage("Failed to send invitation");
    } finally {
      setLoading(false);
    }
  };

  const copyInviteCode = () => {
    navigator.clipboard.writeText(inviteCode);
    setMessage("Invite code copied!");
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Invite to Group</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body">
          {message && <div className="badge badge-success mb-4" style={{ display: "block", textAlign: "center", padding: "0.5rem" }}>{message}</div>}
          
          <h3 style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.5rem" }}>Share Invite Code</h3>
          <div className="flex items-center gap-2 mb-6">
            <div className="invite-code" style={{ flex: 1, justifyContent: "center", fontSize: "1.25rem", letterSpacing: "0.1em" }}>
              {inviteCode}
            </div>
            <button className="btn btn-secondary" onClick={copyInviteCode}>
              <Copy size={18} /> Copy
            </button>
          </div>

          <div style={{ borderTop: "1px solid #E5E7EB", paddingTop: "1.5rem" }}>
            <h3 style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.5rem" }}>Invite by Email</h3>
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="friend@example.com"
                required
              />
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Sending..." : "Send"}
              </button>
            </form>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// App Component
// ============================================================

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, token } = useAuth();
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  if (!isAuthenticated) {
    return <div className="auth-page"><div className="auth-card"><p>Loading...</p></div></div>;
  }
  
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
        <Route path="/expenses" element={<PrivateRoute><ExpensesPage /></PrivateRoute>} />
        <Route path="/categories" element={<PrivateRoute><CategoriesPage /></PrivateRoute>} />
        <Route path="/groups" element={<PrivateRoute><GroupsPage /></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
