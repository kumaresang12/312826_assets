import { useState, useEffect, useCallback } from "react";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import "./App.css";
import {
  listTenants,
  getTenantMetrics,
  createTenant,
} from "./api-client";
import type {
  TenantResponse,
  TenantMetricsResponse,
  PaginationMeta,
  TenantStatus,
  TenantCreateRequest,
} from "./types";
import TenantProfileWizard from "./components/TenantProfileWizard";
import TowerRegistry from "./components/TowerRegistry";

// Icons as inline SVGs
const SearchIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9" cy="9" r="7" />
    <path d="M14 14L18 18" strokeLinecap="round" />
  </svg>
);

const BellIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M10 2C7.5 2 5.5 4 5.5 6.5V10L4 12.5V14H16V12.5L14.5 10V6.5C14.5 4 12.5 2 10 2Z" />
    <path d="M8 14V15C8 16.1 8.9 17 10 17C11.1 17 12 16.1 12 15V14" />
  </svg>
);

const MoonIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M17 10C17 14 14 17 10 17C6 17 3 14 3 10C3 6 6 3 10 3C9 5 9 8 11 10C13 12 16 12 17 10Z" />
  </svg>
);

const UsersIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="7" cy="6" r="3" />
    <path d="M2 16V15C2 13 4 11 7 11C10 11 12 13 12 15V16" />
    <path d="M13 5C14.7 5 16 6.3 16 8C16 9.7 14.7 11 13 11" />
    <path d="M14 11C16.5 11 18 12.5 18 15V16" />
  </svg>
);

const SettingsIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M2 4H12M4 7H10M6 10H8" strokeLinecap="round" />
  </svg>
);

const ChevronDownIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M4 6L8 10L12 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ArrowLeftIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M16 10H4M4 10L10 4M4 10L10 16" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M4 10H16M16 10L10 4M16 10L10 16" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const BarChartIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="10" width="4" height="11" rx="1" />
    <rect x="10" y="6" width="4" height="15" rx="1" />
    <rect x="17" y="3" width="4" height="18" rx="1" />
  </svg>
);

const BuildingIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 21H21M5 21V7L13 3V21M13 21H19V11L13 8" />
    <path d="M9 9V9.01M9 13V13.01M9 17V17.01" />
  </svg>
);

const FileShieldIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 2H6C5 2 4 3 4 4V20C4 21 5 22 6 22H18C19 22 20 21 20 20V8L14 2Z" />
    <path d="M12 11V17M12 11C10.5 11 9 12 9 14C9 16 12 17 12 17C12 17 15 16 15 14C15 12 13.5 11 12 11Z" />
  </svg>
);

const UserCheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9" cy="7" r="4" />
    <path d="M3 21V19C3 17 5 15 9 15C13 15 15 17 15 19V21" />
    <path d="M16 11L18 13L22 9" />
  </svg>
);

const SettingsGearIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="3" />
    <path d="M12 1V3M12 21V23M4.22 4.22L5.64 5.64M18.36 18.36L19.78 19.78M1 12H3M21 12H23M4.22 19.78L5.64 18.36M18.36 5.64L19.78 4.22" />
  </svg>
);

const statusLabels: Record<TenantStatus, string> = {
  active: "Active",
  ready_for_activation: "Ready to activation",
  drafting: "Drafting",
  provisioning: "Provisioning",
  suspended: "Suspended",
  provisioning_failed: "Provisioning failed",
};

interface MetricCardProps {
  value: number;
  label: string;
  dotClass?: string;
  isActive?: boolean;
  onClick?: () => void;
}

function MetricCard({ value, label, dotClass, isActive, onClick }: MetricCardProps) {
  return (
    <div
      className={`metric-card ${isActive ? "active" : ""}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick?.()}
    >
      <div className="metric-value">{value}</div>
      <div className="metric-label">
        {dotClass && <span className={`metric-dot ${dotClass}`} />}
        <span className="metric-text">{label}</span>
      </div>
    </div>
  );
}

interface CreateTenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: TenantCreateRequest) => Promise<TenantResponse | null>;
}

function CreateTenantModal({ isOpen, onClose, onSubmit }: CreateTenantModalProps) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<TenantCreateRequest>({
    name: "",
    organisation: "",
  });
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.organisation) {
      setSubmitting(true);
      const newTenant = await onSubmit(formData);
      setSubmitting(false);
      if (newTenant) {
        setFormData({ name: "", organisation: "" });
        onClose();
        navigate(`/tenants/${newTenant.id}`);
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Create New Tenant</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Tenant Name</label>
            <input
              type="text"
              className="form-input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter tenant name"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Organisation Name</label>
            <input
              type="text"
              className="form-input"
              value={formData.organisation}
              onChange={(e) => setFormData({ ...formData, organisation: e.target.value })}
              placeholder="Enter organisation name"
              required
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Creating..." : "Create Tenant"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TenantDashboard() {
  const navigate = useNavigate();
  const [tenants, setTenants] = useState<TenantResponse[]>([]);
  const [metrics, setMetrics] = useState<TenantMetricsResponse | null>(null);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TenantStatus | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchTenants = useCallback(async () => {
    try {
      const response = await listTenants({
        search: search || undefined,
        status: statusFilter || undefined,
        page: currentPage,
        page_size: 8,
      });
      setTenants(response.items);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to fetch tenants:", error);
    }
  }, [search, statusFilter, currentPage]);

  const fetchMetrics = useCallback(async () => {
    try {
      const response = await getTenantMetrics();
      setMetrics(response);
    } catch (error) {
      console.error("Failed to fetch metrics:", error);
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchTenants(), fetchMetrics()]);
      setLoading(false);
    };
    loadData();
  }, [fetchTenants, fetchMetrics]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setCurrentPage(1);
      fetchTenants();
    }, 300);
    return () => clearTimeout(debounceTimer);
  }, [search, fetchTenants]);

  const handleStatusFilter = (status: TenantStatus | null) => {
    setStatusFilter(status === statusFilter ? null : status);
    setCurrentPage(1);
  };

  const handleCreateTenant = async (data: TenantCreateRequest): Promise<TenantResponse | null> => {
    try {
      const newTenant = await createTenant(data);
      fetchTenants();
      fetchMetrics();
      return newTenant;
    } catch (error) {
      console.error("Failed to create tenant:", error);
      return null;
    }
  };

  const handleManageTenant = (tenantId: string) => {
    navigate(`/tenants/${tenantId}`);
  };

  const renderPagination = () => {
    if (!pagination || pagination.total_pages <= 1) return null;

    const pages: (number | string)[] = [];
    const totalPages = pagination.total_pages;
    const current = pagination.page;

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push("...");
      for (let i = Math.max(2, current - 1); i <= Math.min(totalPages - 1, current + 1); i++) {
        pages.push(i);
      }
      if (current < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }

    return (
      <div className="pagination">
        <button
          className="pagination-btn"
          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          disabled={current === 1}
        >
          <ArrowLeftIcon /> Previous
        </button>
        <div className="pagination-numbers">
          {pages.map((page, idx) =>
            typeof page === "number" ? (
              <button
                key={page}
                className={`pagination-number ${page === current ? "active" : ""}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ) : (
              <span key={`ellipsis-${idx}`} className="pagination-number">
                {page}
              </span>
            )
          )}
        </div>
        <button
          className="pagination-btn"
          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          disabled={current === totalPages}
        >
          Next <ArrowRightIcon />
        </button>
      </div>
    );
  };

  return (
    <>
      {/* Page Header with Create Button */}
      <div className="top-bar">
        <div className="top-bar-left">
          <div className="page-header">
            <h1 className="page-title">Tenant Management Dashboard</h1>
            <p className="page-subtitle">
              Manage and provision client environments across all Reinvention towers
            </p>
          </div>
        </div>
        <button className="create-button" onClick={() => setIsModalOpen(true)}>
          <UsersIcon />
          Create New Tenant
        </button>
      </div>

      {/* Metrics Cards */}
      {metrics && (
        <div className="metrics-grid">
          <MetricCard
            value={metrics.total}
            label="R.AI tenants"
            isActive={statusFilter === null}
            onClick={() => handleStatusFilter(null)}
          />
          <MetricCard
            value={metrics.active}
            label="Active"
            dotClass="active"
            isActive={statusFilter === "active"}
            onClick={() => handleStatusFilter("active")}
          />
          <MetricCard
            value={metrics.ready_for_activation}
            label="Ready for activation"
            dotClass="ready"
            isActive={statusFilter === "ready_for_activation"}
            onClick={() => handleStatusFilter("ready_for_activation")}
          />
          <MetricCard
            value={metrics.drafting}
            label="Drafting"
            dotClass="drafting"
            isActive={statusFilter === "drafting"}
            onClick={() => handleStatusFilter("drafting")}
          />
          <MetricCard
            value={metrics.provisioning}
            label="Provisioning"
            dotClass="provisioning"
            isActive={statusFilter === "provisioning"}
            onClick={() => handleStatusFilter("provisioning")}
          />
          <MetricCard
            value={metrics.suspended}
            label="Suspended"
            dotClass="suspended"
            isActive={statusFilter === "suspended"}
            onClick={() => handleStatusFilter("suspended")}
          />
        </div>
      )}

      {/* Search */}
      <div className="search-container">
        <div className="search-input-wrapper">
          <SearchIcon />
          <input
            type="text"
            className="search-input"
            placeholder="Search tenants"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : tenants.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state-title">No tenants found</h3>
            <p className="empty-state-text">
              {search
                ? "Try adjusting your search criteria"
                : "Create your first tenant to get started"}
            </p>
            {!search && (
              <button className="create-button" onClick={() => setIsModalOpen(true)}>
                <UsersIcon />
                Create New Tenant
              </button>
            )}
          </div>
        ) : (
          <>
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th style={{ width: "200px" }}>Tenant Name</th>
                  <th style={{ width: "200px" }}>Organisation Name</th>
                  <th style={{ width: "200px" }}>Owners</th>
                  <th style={{ width: "180px" }} className="sortable">
                    Tenant Status
                    <ChevronDownIcon />
                  </th>
                  <th style={{ width: "120px" }}></th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((tenant) => (
                  <tr key={tenant.id} className="table-row">
                    <td>{tenant.name}</td>
                    <td>{tenant.organisation}</td>
                    <td>
                      {tenant.owners.length > 0
                        ? tenant.owners.map((o) => o.user_name).join(", ")
                        : "—"}
                    </td>
                    <td>
                      <span className="status-tag">
                        <span className={`status-dot ${tenant.status}`} />
                        <span className="status-text">
                          {statusLabels[tenant.status]}
                        </span>
                      </span>
                    </td>
                    <td>
                      <button
                        className="manage-button"
                        onClick={() => handleManageTenant(tenant.id)}
                      >
                        <SettingsIcon />
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {renderPagination()}
          </>
        )}
      </div>

      {/* Create Modal */}
      <CreateTenantModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateTenant}
      />
    </>
  );
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/" || location.pathname.startsWith("/tenants");
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-menu">
          <div
            className={`sidebar-icon ${isActive("/") && !location.pathname.startsWith("/towers") ? "active" : ""}`}
            onClick={() => navigate("/")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && navigate("/")}
          >
            <BarChartIcon />
          </div>
          <div
            className={`sidebar-icon ${isActive("/towers") ? "active" : ""}`}
            onClick={() => navigate("/towers")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && navigate("/towers")}
          >
            <BuildingIcon />
          </div>
          <div className="sidebar-icon">
            <FileShieldIcon />
          </div>
          <div className="sidebar-icon">
            <UserCheckIcon />
          </div>
          <div className="sidebar-icon">
            <SettingsGearIcon />
          </div>
        </div>
        <div className="sidebar-avatar" />
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Header */}
        <header className="header">
          <div className="logo">
            <div className="logo-icon" />
            <span className="logo-text">
              <span>R.</span>
              <span>EINVENTION.AI</span>
            </span>
          </div>
          <div className="header-actions">
            <button className="header-icon-btn">
              <SearchIcon />
            </button>
            <button className="header-icon-btn">
              <MoonIcon />
            </button>
            <button className="header-icon-btn">
              <BellIcon />
              <span className="notification-dot" />
            </button>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}

function WizardPage() {
  const navigate = useNavigate();

  return (
    <div className="app wizard-page">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-menu">
          <div
            className="sidebar-icon active"
            onClick={() => navigate("/")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && navigate("/")}
          >
            <BarChartIcon />
          </div>
          <div
            className="sidebar-icon"
            onClick={() => navigate("/towers")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && navigate("/towers")}
          >
            <BuildingIcon />
          </div>
          <div className="sidebar-icon">
            <FileShieldIcon />
          </div>
          <div className="sidebar-icon">
            <UserCheckIcon />
          </div>
          <div className="sidebar-icon">
            <SettingsGearIcon />
          </div>
        </div>
        <div className="sidebar-avatar" />
      </aside>

      {/* Main Content */}
      <main className="main-content wizard-main">
        {/* Header */}
        <header className="header">
          <div className="logo">
            <div className="logo-icon" />
            <span className="logo-text">
              <span>R.</span>
              <span>EINVENTION.AI</span>
            </span>
          </div>
          <div className="header-actions">
            <button className="header-icon-btn">
              <SearchIcon />
            </button>
            <button className="header-icon-btn">
              <MoonIcon />
            </button>
            <button className="header-icon-btn">
              <BellIcon />
              <span className="notification-dot" />
            </button>
          </div>
        </header>

        {/* Wizard Container */}
        <div className="wizard-container-wrapper">
          <TenantProfileWizard />
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <AppLayout>
            <TenantDashboard />
          </AppLayout>
        }
      />
      <Route
        path="/towers"
        element={
          <AppLayout>
            <TowerRegistry />
          </AppLayout>
        }
      />
      <Route path="/tenants/:id" element={<WizardPage />} />
    </Routes>
  );
}

export default App;
