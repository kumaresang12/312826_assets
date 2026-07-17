import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, useNavigate, useParams, useLocation } from 'react-router-dom';
import type {
  TenantListItem,
  TenantStatisticsResponse,
  TenantStatus,
  PaginationMeta,
  TenantProfileUpdateRequest,
  IndustryItem,
  HeadcountRangeItem,
  HeadcountRange,
  TenantTowerConfig,
  AvailableTowerItem,
  TowerType,
  ClassificationContext,
  TowerConfigurationItem,
  TowerEntitlementItem,
  TenantOwnerResponse,
  IdentityProviderItem,
  UserSearchItem,
  OwnerStatus,
  TenantSummaryResponse,
  ConfigurationStepStatusEnum,
  ProvisioningStatusResponse,
  ProvisioningStatus,
} from './types';
import {
  list_tenants,
  get_tenant_statistics,
  create_tenant,
  get_tenant,
  update_tenant_profile,
  list_industries,
  list_headcount_ranges,
  get_tenant_towers,
  list_available_towers,
  update_tenant_configuration,
  update_tenant_entitlements,
  get_tenant_authorisations,
  update_tenant_authorisations,
  list_identity_providers,
  add_tenant_owner,
  remove_tenant_owner,
  search_users,
  get_tenant_summary,
  provision_tenant,
  get_tenant_provisioning_status,
  activate_tenant,
} from './api-client';

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-nav-item active">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
        </div>
        <div className="sidebar-nav-item">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 21h18M9 8h1M9 12h1M9 16h1M14 8h1M14 12h1M14 16h1M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16" />
          </svg>
        </div>
        <div className="sidebar-nav-item">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <path d="M14 2v6h6M12 18v-6M9 15h6" />
          </svg>
        </div>
        <div className="sidebar-nav-item">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="8" r="5" />
            <path d="M20 21a8 8 0 00-16 0" />
            <path d="M16 11l2 2 4-4" />
          </svg>
        </div>
        <div className="sidebar-nav-item">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </div>
      </nav>
      <div className="sidebar-avatar">
        <div className="sidebar-avatar-badge" />
      </div>
    </aside>
  );
}

function Header() {
  return (
    <header className="header">
      <div className="header-left">
        <div className="header-logo">
          <div className="header-logo-icon" />
          <span className="header-logo-text">
            <span>R.</span><span>AI</span>
          </span>
        </div>
      </div>
      <div className="header-actions">
        <button className="header-action-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
        </button>
        <button className="header-action-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
          </svg>
        </button>
        <button className="header-action-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" />
          </svg>
          <span className="header-action-badge" />
        </button>
      </div>
    </header>
  );
}

function getStatusDotClass(status: TenantStatus): string {
  switch (status) {
    case 'Active': return 'active';
    case 'Ready': return 'ready';
    case 'Draft': return 'draft';
    case 'Provisioning': return 'provisioning';
    case 'Suspended': return 'suspended';
    case 'ProvisioningFailed': return 'failed';
    default: return 'draft';
  }
}

function getStatusLabel(status: TenantStatus): string {
  switch (status) {
    case 'Active': return 'Active';
    case 'Ready': return 'Ready to activation';
    case 'Draft': return 'Drafting';
    case 'Provisioning': return 'Provisioning';
    case 'Suspended': return 'Suspended';
    case 'ProvisioningFailed': return 'Provisioning failed';
    default: return status;
  }
}

interface StatCardProps {
  value: number;
  label: string;
  dotClass?: string;
  isActive?: boolean;
  onClick?: () => void;
}

function StatCard({ value, label, dotClass, isActive, onClick }: StatCardProps) {
  return (
    <div className={`stat-card ${isActive ? 'active' : ''}`} onClick={onClick}>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-label">
        {dotClass && <span className={`stat-card-dot ${dotClass}`} />}
        {label}
      </div>
    </div>
  );
}

function TenantDashboard() {
  const navigate = useNavigate();
  const [tenants, setTenants] = useState<TenantListItem[]>([]);
  const [statistics, setStatistics] = useState<TenantStatisticsResponse | null>(null);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TenantStatus | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tenantsRes, statsRes] = await Promise.all([
        list_tenants({
          search: search || undefined,
          status: statusFilter || undefined,
          page,
          page_size: 8,
        }),
        get_tenant_statistics(),
      ]);
      setTenants(tenantsRes.items);
      setPagination(tenantsRes.pagination);
      setStatistics(statsRes);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleCreateTenant = async () => {
    try {
      const newTenant = await create_tenant({ tenant_name: 'New Tenant' });
      navigate(`/tenants/${newTenant.id}`);
    } catch (error) {
      console.error('Failed to create tenant:', error);
    }
  };

  const handleStatusFilter = (status: TenantStatus | null) => {
    setStatusFilter(status === statusFilter ? null : status);
    setPage(1);
  };

  const handleManage = (tenantId: string) => {
    navigate(`/tenants/${tenantId}`);
  };

  const renderPagination = () => {
    if (!pagination || pagination.total_pages <= 1) return null;

    const pages: (number | string)[] = [];
    const { total_pages } = pagination;

    if (total_pages <= 7) {
      for (let i = 1; i <= total_pages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('...');
      for (let i = Math.max(2, page - 1); i <= Math.min(total_pages - 1, page + 1); i++) {
        pages.push(i);
      }
      if (page < total_pages - 2) pages.push('...');
      pages.push(total_pages);
    }

    return (
      <div className="pagination">
        <button
          className="pagination-btn"
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page === 1}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Previous
        </button>
        <div className="pagination-numbers">
          {pages.map((p, i) => (
            <button
              key={i}
              className={`pagination-number ${p === page ? 'active' : ''}`}
              onClick={() => typeof p === 'number' && setPage(p)}
              disabled={typeof p !== 'number'}
            >
              {p}
            </button>
          ))}
        </div>
        <button
          className="pagination-btn"
          onClick={() => setPage(p => Math.min(pagination.total_pages, p + 1))}
          disabled={page === pagination.total_pages}
        >
          Next
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>
    );
  };

  return (
    <>
      <div className="page-title-section">
        <h1 className="page-title">Tenant Management Dashboard</h1>
        <p className="page-subtitle">Manage and provision client environments across all Reinvention towers</p>
      </div>

      <div className="top-bar">
        <div className="stats-row">
          <StatCard
            value={statistics?.total || 0}
            label="R.AI tenants"
            isActive={statusFilter === null}
            onClick={() => handleStatusFilter(null)}
          />
          <StatCard
            value={statistics?.active || 0}
            label="Active"
            dotClass="active"
            isActive={statusFilter === 'Active'}
            onClick={() => handleStatusFilter('Active')}
          />
          <StatCard
            value={statistics?.ready || 0}
            label="Ready for activation"
            dotClass="ready"
            isActive={statusFilter === 'Ready'}
            onClick={() => handleStatusFilter('Ready')}
          />
          <StatCard
            value={statistics?.drafting || 0}
            label="Drafting"
            dotClass="draft"
            isActive={statusFilter === 'Draft'}
            onClick={() => handleStatusFilter('Draft')}
          />
          <StatCard
            value={statistics?.provisioning || 0}
            label="Provisioning"
            dotClass="provisioning"
            isActive={statusFilter === 'Provisioning'}
            onClick={() => handleStatusFilter('Provisioning')}
          />
          <StatCard
            value={statistics?.suspended || 0}
            label="Suspended"
            dotClass="suspended"
            isActive={statusFilter === 'Suspended'}
            onClick={() => handleStatusFilter('Suspended')}
          />
        </div>
        <button className="btn-create" onClick={handleCreateTenant}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="8.5" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" />
            <line x1="23" y1="11" x2="17" y2="11" />
          </svg>
          Create New Tenant
        </button>
      </div>

      <div className="search-container">
        <div className="search-input-wrapper">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search tenants"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : tenants.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tenants found</div>
            <div className="empty-state-text">
              {search ? 'Try adjusting your search criteria' : 'Create your first tenant to get started'}
            </div>
          </div>
        ) : (
          <>
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th>Tenant Name</th>
                  <th>Organisation Name</th>
                  <th>Owners</th>
                  <th>Tenant Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((tenant) => (
                  <tr key={tenant.id} className="table-row">
                    <td>{tenant.tenant_name}</td>
                    <td>{tenant.organisation_name || '-'}</td>
                    <td>{tenant.owners.map(o => o.user_name).join(', ') || '-'}</td>
                    <td>
                      <span className="status-tag">
                        <span className={`status-tag-dot ${getStatusDotClass(tenant.status)}`} />
                        <span className="status-tag-text">{getStatusLabel(tenant.status)}</span>
                      </span>
                    </td>
                    <td>
                      <button className="btn-manage" onClick={() => handleManage(tenant.id)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <circle cx="12" cy="12" r="3" />
                          <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
                        </svg>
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
    </>
  );
}

interface WizardStep {
  id: string;
  label: string;
  path: string;
  disabled?: boolean;
}

const WIZARD_STEPS: WizardStep[] = [
  { id: 'profile', label: 'Profile', path: 'profile' },
  { id: 'towers', label: 'Towers', path: 'towers' },
  { id: 'configuration', label: 'Configuration', path: 'configuration' },
  { id: 'entitlements', label: 'Entitlements', path: 'entitlements' },
  { id: 'authorisations', label: 'Authorisations', path: 'authorisations' },
  { id: 'global-policy', label: 'Global Policy', path: '', disabled: true },
  { id: 'branding', label: 'Branding', path: '', disabled: true },
  { id: 'billing', label: 'Billing', path: '', disabled: true },
  { id: 'finalise', label: 'Finalise', path: 'finalise' },
  { id: 'activation', label: 'Activation', path: 'activation' },
];

function WizardSidebar({ currentStep, tenantId }: { currentStep: string; tenantId: string }) {
  const navigate = useNavigate();

  // Determine completed steps (all steps before current step)
  const currentStepIndex = WIZARD_STEPS.findIndex((s) => s.id === currentStep);

  return (
    <div className="wizard-sidebar">
      <div className="wizard-sidebar-header">
        <span className="wizard-sidebar-title">Tenant Settings</span>
      </div>
      <div className="wizard-sidebar-divider" />
      <nav className="wizard-steps">
        {WIZARD_STEPS.map((step, index) => {
          const isActive = step.id === currentStep;
          const isDisabled = step.disabled;
          const isCompleted = !isDisabled && index < currentStepIndex;

          return (
            <div
              key={step.id}
              className={`wizard-step ${isActive ? 'active' : ''} ${isDisabled ? 'disabled' : ''} ${isCompleted ? 'completed' : ''}`}
              onClick={() => !isDisabled && step.path && navigate(`/tenants/${tenantId}/${step.path}`)}
            >
              <div className={`wizard-step-indicator ${isActive ? 'active' : ''} ${isDisabled ? 'disabled' : ''} ${isCompleted ? 'completed' : ''}`}>
                {isCompleted && (
                  <svg width="7" height="5" viewBox="0 0 7 5" fill="none">
                    <path d="M1 2.5L2.5 4L6 1" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <span className="wizard-step-label">{step.label}</span>
            </div>
          );
        })}
      </nav>
    </div>
  );
}

function TenantProfileStep() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [industries, setIndustries] = useState<IndustryItem[]>([]);
  const [headcountRanges, setHeadcountRanges] = useState<HeadcountRangeItem[]>([]);
  const [formData, setFormData] = useState<TenantProfileUpdateRequest>({
    tenant_display_id: '',
    tenant_name: '',
    region: '',
    industry: '',
    headcount_range: undefined,
    mission: '',
  });
  const [industryDropdownOpen, setIndustryDropdownOpen] = useState(false);
  const [headcountDropdownOpen, setHeadcountDropdownOpen] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      setLoading(true);
      try {
        const [tenantData, industriesData, headcountData] = await Promise.all([
          get_tenant(id),
          list_industries(),
          list_headcount_ranges(),
        ]);
        setIndustries(industriesData.industries);
        setHeadcountRanges(headcountData.ranges);
        setFormData({
          tenant_display_id: tenantData.tenant_display_id || '',
          tenant_name: tenantData.tenant_name || '',
          region: tenantData.region || '',
          industry: tenantData.industry || '',
          headcount_range: tenantData.headcount_range || undefined,
          mission: tenantData.mission || '',
        });
      } catch (error) {
        console.error('Failed to load tenant data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleInputChange = (field: keyof TenantProfileUpdateRequest, value: string | HeadcountRange | undefined) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_tenant_profile(id, formData);
      navigate(`/tenants/${id}/towers`);
    } catch (error) {
      console.error('Failed to save profile:', error);
    } finally {
      setSaving(false);
    }
  };

  const getIndustryLabel = (value: string) => {
    const industry = industries.find((i) => i.value === value);
    return industry?.label || value || 'Select industry';
  };

  const getHeadcountLabel = (value: HeadcountRange | undefined) => {
    if (!value) return 'Select headcount range';
    const range = headcountRanges.find((r) => r.value === value);
    return range?.label || value;
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="wizard-content">
      <div className="wizard-content-header">
        <div className="wizard-content-title-row">
          <h1 className="wizard-content-title">Tenant Profile</h1>
          <div className="wizard-status-tag">
            <span className="wizard-status-dot draft" />
            <span className="wizard-status-text">Drafting</span>
          </div>
        </div>
        <p className="wizard-content-subtitle">Update your tenant profile details here.</p>
        <button className="btn-next" onClick={handleNext} disabled={saving}>
          {saving ? 'Saving...' : 'Next'}
        </button>
      </div>

      <div className="profile-form">
        <div className="form-row">
          <div className="form-field-info">
            <label className="form-label">Tenant id</label>
            <span className="form-hint">Unique identifier for the tenant</span>
          </div>
          <div className="form-field-input">
            <input
              type="text"
              className="form-input"
              placeholder="Tenant id"
              value={formData.tenant_display_id || ''}
              onChange={(e) => handleInputChange('tenant_display_id', e.target.value)}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-field-info">
            <label className="form-label">Tenant name</label>
            <span className="form-hint">Name of the tenant</span>
          </div>
          <div className="form-field-input">
            <input
              type="text"
              className="form-input"
              placeholder="Tenant name"
              value={formData.tenant_name || ''}
              onChange={(e) => handleInputChange('tenant_name', e.target.value)}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-field-info">
            <label className="form-label">Region</label>
            <span className="form-hint">Deployment or operational region</span>
          </div>
          <div className="form-field-input">
            <input
              type="text"
              className="form-input"
              placeholder="us-east-1"
              value={formData.region || ''}
              onChange={(e) => handleInputChange('region', e.target.value)}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-field-info">
            <label className="form-label">Industry</label>
            <span className="form-hint">Helps R.AI agents contextualise domain-specific workflows and terminology.</span>
          </div>
          <div className="form-field-input">
            <div className="dropdown-container">
              <button
                type="button"
                className="dropdown-trigger"
                onClick={() => setIndustryDropdownOpen(!industryDropdownOpen)}
              >
                <span className={formData.industry ? 'dropdown-value' : 'dropdown-placeholder'}>
                  {getIndustryLabel(formData.industry || '')}
                </span>
                <svg className="dropdown-chevron" width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M5 7.5L10 12.5L15 7.5" stroke="#667085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {industryDropdownOpen && (
                <div className="dropdown-menu">
                  {industries.map((industry) => (
                    <div
                      key={industry.value}
                      className={`dropdown-item ${formData.industry === industry.value ? 'selected' : ''}`}
                      onClick={() => {
                        handleInputChange('industry', industry.value);
                        setIndustryDropdownOpen(false);
                      }}
                    >
                      <span>{industry.label}</span>
                      {formData.industry === industry.value && (
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                          <path d="M16.6668 5L7.50016 14.1667L3.3335 10" stroke="#7F56D9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="form-row">
          <div className="form-field-info">
            <label className="form-label">Headcount range</label>
            <span className="form-hint">Used to calibrate capacity defaults and entitlement recommendations.</span>
          </div>
          <div className="form-field-input">
            <div className="dropdown-container">
              <button
                type="button"
                className="dropdown-trigger"
                onClick={() => setHeadcountDropdownOpen(!headcountDropdownOpen)}
              >
                <span className={formData.headcount_range ? 'dropdown-value' : 'dropdown-placeholder'}>
                  {getHeadcountLabel(formData.headcount_range)}
                </span>
                <svg className="dropdown-chevron" width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M5 7.5L10 12.5L15 7.5" stroke="#667085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {headcountDropdownOpen && (
                <div className="dropdown-menu">
                  {headcountRanges.map((range) => (
                    <div
                      key={range.value}
                      className={`dropdown-item ${formData.headcount_range === range.value ? 'selected' : ''}`}
                      onClick={() => {
                        handleInputChange('headcount_range', range.value);
                        setHeadcountDropdownOpen(false);
                      }}
                    >
                      <span>{range.label}</span>
                      {formData.headcount_range === range.value && (
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                          <path d="M16.6668 5L7.50016 14.1667L3.3335 10" stroke="#7F56D9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="form-row form-row-textarea">
          <div className="form-field-info">
            <label className="form-label">Mission</label>
            <span className="form-hint">Describe what this organisation exists to do. Sent as background context to all AI interactions on this tenant.</span>
          </div>
          <div className="form-field-input">
            <textarea
              className="form-textarea"
              placeholder="Enter a description..."
              value={formData.mission || ''}
              onChange={(e) => handleInputChange('mission', e.target.value)}
              maxLength={2000}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function TenantWizardLayout() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // Determine current step from path
  const pathParts = location.pathname.split('/');
  const currentStepPath = pathParts[pathParts.length - 1];
  const currentStep = WIZARD_STEPS.find((s) => s.path === currentStepPath)?.id || 'profile';

  // Redirect to profile step if at base tenant URL
  useEffect(() => {
    if (id && !WIZARD_STEPS.some((s) => s.path === currentStepPath && s.path !== '')) {
      navigate(`/tenants/${id}/profile`, { replace: true });
    }
  }, [id, currentStepPath, navigate]);

  if (!id) return null;

  return (
    <div className="wizard-layout">
      <WizardSidebar currentStep={currentStep} tenantId={id} />
      <div className="wizard-main">
        <Routes>
          <Route path="profile" element={<TenantProfileStep />} />
          <Route path="towers" element={<PlaceholderStep title="Towers" />} />
          <Route path="configuration" element={<TenantConfigurationStep />} />
          <Route path="entitlements" element={<TenantEntitlementsStep />} />
          <Route path="authorisations" element={<TenantAuthorisationsStep />} />
          <Route path="finalise" element={<TenantFinaliseStep />} />
          <Route path="activation" element={<TenantActivationStep />} />
          <Route path="*" element={<TenantProfileStep />} />
        </Routes>
      </div>
    </div>
  );
}

function PlaceholderStep({ title }: { title: string }) {
  return (
    <div className="wizard-content">
      <div className="wizard-content-header">
        <h1 className="wizard-content-title">{title}</h1>
        <p className="wizard-content-subtitle">This step will be built in a future update.</p>
      </div>
    </div>
  );
}

function TenantFinaliseStep() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [provisioning, setProvisioning] = useState(false);
  const [provisionSent, setProvisionSent] = useState(false);
  const [summary, setSummary] = useState<TenantSummaryResponse | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      setLoading(true);
      try {
        const summaryData = await get_tenant_summary(id);
        setSummary(summaryData);
      } catch (error) {
        console.error('Failed to load summary:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleProvision = async () => {
    if (!id || !summary?.can_provision) return;
    setProvisioning(true);
    try {
      await provision_tenant(id);
      setProvisionSent(true);
    } catch (error) {
      console.error('Failed to provision tenant:', error);
    } finally {
      setProvisioning(false);
    }
  };

  const handleGoToStep = (stepId: string) => {
    if (!id) return;
    navigate(`/tenants/${id}/${stepId}`);
  };

  const getStepStatusIcon = (status: ConfigurationStepStatusEnum) => {
    if (status === 'Completed') {
      return (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M2 6L4.5 8.5L10 3" stroke="#27D590" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    if (status === 'Error') {
      return (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M6 4V6.5M6 8H6.005" stroke="#FF7373" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    return null;
  };

  const getStatusTagClass = (status: ConfigurationStepStatusEnum): string => {
    if (status === 'Error') return 'error';
    return '';
  };

  // Filter out Global Policy, Branding, Billing from display
  const filteredSteps = summary?.steps.filter(
    (step) => !['global-policy', 'branding', 'billing'].includes(step.step)
  ) || [];

  const hasErrors = summary?.validation_errors && summary.validation_errors.length > 0;

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="wizard-content">
      <div className="wizard-content-header">
        <div className="wizard-content-title-row">
          <h1 className="wizard-content-title">Review & finalise</h1>
          <div className="wizard-status-tag">
            <span className={`wizard-status-dot ${summary?.status === 'Draft' ? 'draft' : summary?.status === 'Provisioning' ? 'provisioning' : 'draft'}`} />
            <span className="wizard-status-text">
              {summary?.status === 'Draft' ? 'Drafting' : summary?.status === 'Provisioning' ? 'Provisioning' : summary?.status}
            </span>
          </div>
        </div>
        <p className="wizard-content-subtitle">Check all settings before provisioning this tenant environment.</p>
        {!provisionSent ? (
          <button
            className={`btn-provision ${!summary?.can_provision ? 'disabled' : ''}`}
            onClick={handleProvision}
            disabled={!summary?.can_provision || provisioning}
          >
            {provisioning ? 'Provisioning...' : 'Provision tenant'}
          </button>
        ) : (
          <button className="btn-provision-sent" disabled>
            Provision tenant request sent
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6L4.5 8.5L10 3" stroke="#74777A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>

      {/* Alert Banner */}
      {hasErrors ? (
        <div className="finalise-alert finalise-alert-error">
          <div className="finalise-alert-icon error">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 6.66667V10M10 13.3333H10.0083" stroke="#D92D20" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="10" cy="10" r="7.5" stroke="#D92D20" strokeWidth="1.5" />
            </svg>
          </div>
          <div className="finalise-alert-content">
            <div className="finalise-alert-title">1 required step needs attention before provisioning</div>
            <div className="finalise-alert-text">Complete the step highlighted below.</div>
          </div>
        </div>
      ) : (
        <div className="finalise-alert finalise-alert-success">
          <div className="finalise-alert-icon success">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M6.66667 10L8.88889 12.2222L13.3333 7.77778" stroke="#079455" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="10" cy="10" r="7.5" stroke="#079455" strokeWidth="1.5" />
            </svg>
          </div>
          <div className="finalise-alert-content">
            <div className="finalise-alert-title">All required steps complete</div>
            <div className="finalise-alert-text">This tenant is ready to provision. Review the summary below before continuing.</div>
          </div>
        </div>
      )}

      {/* Configuration Summary */}
      <div className="finalise-summary">
        <div className="finalise-summary-header">
          <h2 className="finalise-summary-title">Configuration summary</h2>
          <p className="finalise-summary-subtitle">A summary of all configuration steps for this tenant.</p>
        </div>

        <div className="finalise-steps">
          {filteredSteps.map((step) => (
            <div
              key={step.step}
              className={`finalise-step ${step.status === 'Error' ? 'error' : ''}`}
            >
              <div className="finalise-step-info">
                <div className="finalise-step-label">{step.label}</div>
                <div className="finalise-step-description">{step.description}</div>
              </div>
              <div className="finalise-step-status">
                {step.action_required && step.action_link ? (
                  <button
                    className="finalise-step-action"
                    onClick={() => handleGoToStep(step.action_link!)}
                  >
                    <span>{step.label === 'Authorisations' ? 'Go to authorisations' : `Go to ${step.label.toLowerCase()}`}</span>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2.5 6H9.5M9.5 6L6.5 3M9.5 6L6.5 9" stroke="#FF7373" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ) : (
                  <div className={`finalise-step-tag ${getStatusTagClass(step.status)}`}>
                    <span>{step.status === 'Completed' ? 'Completed' : step.status}</span>
                    {getStepStatusIcon(step.status)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TenantActivationStep() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);
  const [activated, setActivated] = useState(false);
  const [provisioningStatus, setProvisioningStatus] = useState<ProvisioningStatusResponse | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      setLoading(true);
      try {
        const status = await get_tenant_provisioning_status(id);
        setProvisioningStatus(status);
      } catch (error) {
        console.error('Failed to load provisioning status:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleActivate = async () => {
    if (!id) return;
    setActivating(true);
    try {
      await activate_tenant(id);
      setActivated(true);
      // Optionally navigate to dashboard after activation
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (error) {
      console.error('Failed to activate tenant:', error);
    } finally {
      setActivating(false);
    }
  };

  const getTowerDisplayName = (towerType: TowerType): string => {
    const names: Record<TowerType, string> = {
      Construct: 'Construct',
      IntegrationHub: 'Integration Hub',
      EnterpriseMemory: 'Enterprise Memory',
      Marketplace: 'Marketplace',
      Tools: 'Tools',
      ControlTower: 'Control Tower',
    };
    return names[towerType] || towerType;
  };

  const getStatusColor = (status: ProvisioningStatus): string => {
    switch (status) {
      case 'Success':
        return '#27D590';
      case 'InProgress':
        return '#D9A439';
      case 'Failed':
        return '#FF7373';
      case 'Pending':
      default:
        return '#ABB2B3';
    }
  };

  const getStatusLabelText = (status: ProvisioningStatus): string => {
    switch (status) {
      case 'Success':
        return 'Ready';
      case 'InProgress':
        return 'In Progress';
      case 'Failed':
        return 'Failed';
      case 'Pending':
      default:
        return 'Pending';
    }
  };

  const allTowersReady = provisioningStatus?.towers.every(
    (tower) => tower.status === 'Success'
  ) ?? false;

  const canActivate = provisioningStatus?.overall_status === 'Success' && allTowersReady;

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="wizard-content">
      <div className="wizard-content-header">
        <div className="wizard-content-title-row">
          <h1 className="wizard-content-title">Activation</h1>
          <div className="wizard-status-tag">
            <span className="wizard-status-dot ready" />
            <span className="wizard-status-text">Ready to activation</span>
          </div>
        </div>
        <p className="wizard-content-subtitle">Provisioning complete. Review tower status and activate when ready.</p>
        {!activated ? (
          <button
            className={`btn-activate ${!canActivate ? 'disabled' : ''}`}
            onClick={handleActivate}
            disabled={!canActivate || activating}
          >
            {activating ? 'Activating...' : 'Activate tenant'}
          </button>
        ) : (
          <button className="btn-activate-success" disabled>
            Tenant activated
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6L4.5 8.5L10 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>

      {/* Success Alert */}
      <div className="activation-alert activation-alert-success">
        <div className="activation-alert-icon">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M6.66667 10L8.88889 12.2222L13.3333 7.77778" stroke="#079455" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="10" cy="10" r="7.5" stroke="#079455" strokeWidth="1.5" />
          </svg>
        </div>
        <div className="activation-alert-content">
          <div className="activation-alert-title">All towers provisioned successfully</div>
          <div className="activation-alert-text">This tenant is ready to activate. Activation will make the environment live for users.</div>
        </div>
      </div>

      {/* Tower Status Section */}
      <div className="activation-tower-status">
        <div className="activation-tower-status-header">
          <h2 className="activation-tower-status-title">Tower status</h2>
          <p className="activation-tower-status-subtitle">Provisioning results for each enabled tower.</p>
        </div>
        <div className="activation-tower-status-divider" />

        <div className="activation-tower-list">
          {provisioningStatus?.towers.map((tower) => (
            <div key={tower.tower_type} className="activation-tower-row">
              <div className="activation-tower-name">
                {getTowerDisplayName(tower.tower_type)}
              </div>
              <div className="activation-tower-status-tag">
                <span
                  className="activation-tower-status-dot"
                  style={{ background: getStatusColor(tower.status) }}
                />
                <span className="activation-tower-status-text">
                  {getStatusLabelText(tower.status)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const TOWER_DISPLAY_NAMES: Record<TowerType, string> = {
  Construct: 'Construct',
  IntegrationHub: 'Integration Hub',
  EnterpriseMemory: 'Enterprise Memory',
  Marketplace: 'Marketplace',
  Tools: 'Tools',
  ControlTower: 'Control Tower',
};

const TOWER_DESCRIPTIONS: Record<TowerType, string> = {
  Construct: 'Agent builder and orchestration engine. Designs, deploys, and runs AI workflows across the platform.',
  IntegrationHub: 'Connects R.AI to enterprise systems such as ServiceNow, SAP, Jira, and Salesforce.',
  EnterpriseMemory: 'Persistent knowledge store that retains context, files, and outputs across agent sessions.',
  Marketplace: 'Marketplace for AI agents and workflows.',
  Tools: 'Tool library for AI agents.',
  ControlTower: 'Central control and monitoring for all AI operations.',
};

interface TowerConfigState {
  classification_context: ClassificationContext[];
  litellm_team_id: string;
  litellm_team_key: string;
}

function TenantConfigurationStep() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [towers, setTowers] = useState<TenantTowerConfig[]>([]);
  const [availableTowers, setAvailableTowers] = useState<AvailableTowerItem[]>([]);
  const [activeTowerIndex, setActiveTowerIndex] = useState(0);
  const [configState, setConfigState] = useState<Record<TowerType, TowerConfigState>>({} as Record<TowerType, TowerConfigState>);

  const enabledTowers = towers.filter((t) => t.enabled);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      setLoading(true);
      try {
        const [towersRes, availableRes] = await Promise.all([
          get_tenant_towers(id),
          list_available_towers(),
        ]);
        setTowers(towersRes.towers);
        setAvailableTowers(availableRes.towers);

        // Initialize config state from existing tower configurations
        const initialConfig: Record<TowerType, TowerConfigState> = {} as Record<TowerType, TowerConfigState>;
        towersRes.towers.forEach((tower) => {
          initialConfig[tower.tower_type] = {
            classification_context: tower.configuration?.classification_context || [],
            litellm_team_id: tower.configuration?.litellm_team_id || '',
            litellm_team_key: tower.configuration?.litellm_team_key || '',
          };
        });
        setConfigState(initialConfig);
      } catch (error) {
        console.error('Failed to load tower data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleClassificationChange = (towerType: TowerType, context: ClassificationContext, checked: boolean) => {
    setConfigState((prev) => {
      const current = prev[towerType]?.classification_context || [];
      const updated = checked
        ? [...current, context]
        : current.filter((c) => c !== context);
      return {
        ...prev,
        [towerType]: {
          ...prev[towerType],
          classification_context: updated,
        },
      };
    });
  };

  const handleInputChange = (towerType: TowerType, field: 'litellm_team_id' | 'litellm_team_key', value: string) => {
    setConfigState((prev) => ({
      ...prev,
      [towerType]: {
        ...prev[towerType],
        [field]: value,
      },
    }));
  };

  const handleNext = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const configurations: TowerConfigurationItem[] = enabledTowers.map((tower) => {
        const config = configState[tower.tower_type];
        return {
          tower_type: tower.tower_type,
          classification_context: config?.classification_context || [],
          litellm_team_id: config?.litellm_team_id || undefined,
          litellm_team_key: config?.litellm_team_key || undefined,
        };
      });
      await update_tenant_configuration(id, { configurations });
      navigate(`/tenants/${id}/entitlements`);
    } catch (error) {
      console.error('Failed to save configuration:', error);
    } finally {
      setSaving(false);
    }
  };

  const getTowerStatus = (index: number): 'completed' | 'current' | 'incompleted' => {
    if (index < activeTowerIndex) return 'completed';
    if (index === activeTowerIndex) return 'current';
    return 'incompleted';
  };

  const getAvailableTower = (towerType: TowerType) => {
    return availableTowers.find((t) => t.tower_type === towerType);
  };

  const hasClassificationField = (towerType: TowerType) => {
    const available = getAvailableTower(towerType);
    return available?.configuration_fields?.some((f) => f.field_name === 'classification_context');
  };

  const hasLiteLLMFields = (towerType: TowerType) => {
    const available = getAvailableTower(towerType);
    return available?.configuration_fields?.some((f) => f.field_name === 'litellm_team_id' || f.field_name === 'litellm_team_key');
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (enabledTowers.length === 0) {
    return (
      <div className="wizard-content">
        <div className="wizard-content-header">
          <div className="wizard-content-title-row">
            <h1 className="wizard-content-title">Tenant tower configuration</h1>
            <div className="wizard-status-tag">
              <span className="wizard-status-dot draft" />
              <span className="wizard-status-text">Drafting</span>
            </div>
          </div>
          <p className="wizard-content-subtitle">No towers are enabled. Please enable at least one tower in the Towers step.</p>
          <button className="btn-next" onClick={() => navigate(`/tenants/${id}/towers`)}>
            Go to Towers
          </button>
        </div>
      </div>
    );
  }

  const activeTower = enabledTowers[activeTowerIndex];
  const activeConfig = configState[activeTower?.tower_type] || {
    classification_context: [],
    litellm_team_id: '',
    litellm_team_key: '',
  };

  return (
    <div className="wizard-content">
      <div className="wizard-content-header">
        <div className="wizard-content-title-row">
          <h1 className="wizard-content-title">Tenant tower configuration</h1>
          <div className="wizard-status-tag">
            <span className="wizard-status-dot draft" />
            <span className="wizard-status-text">Drafting</span>
          </div>
        </div>
        <p className="wizard-content-subtitle">Each enabled tower declares its own required settings. Complete all mandatory fields.</p>
        <button className="btn-next" onClick={handleNext} disabled={saving}>
          {saving ? 'Saving...' : 'Next'}
        </button>
      </div>

      <div className="tower-tabs">
        {enabledTowers.map((tower, index) => {
          const status = getTowerStatus(index);
          return (
            <div
              key={tower.tower_type}
              className={`tower-tab ${status}`}
              onClick={() => setActiveTowerIndex(index)}
            >
              <div className="tower-tab-content">
                <div className={`tower-tab-indicator ${status}`}>
                  {status === 'completed' && (
                    <svg width="7" height="5" viewBox="0 0 7 5" fill="none">
                      <path d="M1 2.5L2.5 4L6 1" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span className="tower-tab-label">{TOWER_DISPLAY_NAMES[tower.tower_type]}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="tower-config-sections">
        {/* Tower Header */}
        <div className="tower-section tower-header-section">
          <div className="tower-section-content">
            <h2 className="tower-section-title">{TOWER_DISPLAY_NAMES[activeTower.tower_type]}</h2>
            <p className="tower-section-description">{TOWER_DESCRIPTIONS[activeTower.tower_type]}</p>
          </div>
        </div>

        {/* Classification Context - for towers that have it */}
        {hasClassificationField(activeTower.tower_type) && (
          <div className="tower-section">
            <div className="tower-section-row">
              <div className="tower-field-info">
                <label className="tower-field-label">Classification context</label>
                <span className="tower-field-hint">Context/category used for classification.</span>
              </div>
              <div className="tower-field-input">
                <div className="checkbox-group">
                  {(['Internal', 'Confidential', 'Restricted'] as ClassificationContext[]).map((context) => (
                    <label key={context} className="checkbox-item">
                      <div className="checkbox-input-wrapper">
                        <input
                          type="checkbox"
                          className="checkbox-input"
                          checked={activeConfig.classification_context.includes(context)}
                          onChange={(e) => handleClassificationChange(activeTower.tower_type, context, e.target.checked)}
                        />
                        <div className={`checkbox-custom ${activeConfig.classification_context.includes(context) ? 'checked' : ''}`}>
                          {activeConfig.classification_context.includes(context) && (
                            <svg width="9" height="6" viewBox="0 0 9 6" fill="none">
                              <path d="M1 3L3.5 5.5L8 1" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </div>
                      </div>
                      <span className="checkbox-label">{context}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LiteLLM Fields - for towers that have them */}
        {hasLiteLLMFields(activeTower.tower_type) && (
          <>
            <div className="tower-section">
              <div className="tower-section-row">
                <div className="tower-field-info">
                  <label className="tower-field-label">LiteLLM team id</label>
                  <span className="tower-field-hint">LiteLLM team identifier for this tenant</span>
                </div>
                <div className="tower-field-input">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="LiteLLM team id"
                    value={activeConfig.litellm_team_id}
                    onChange={(e) => handleInputChange(activeTower.tower_type, 'litellm_team_id', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="tower-section">
              <div className="tower-section-row">
                <div className="tower-field-info">
                  <label className="tower-field-label">LiteLLM team key</label>
                  <span className="tower-field-hint">LiteLLM team authentication key for this tenant</span>
                </div>
                <div className="tower-field-input">
                  <input
                    type="password"
                    className="form-input"
                    placeholder="LiteLLM team key"
                    value={activeConfig.litellm_team_key}
                    onChange={(e) => handleInputChange(activeTower.tower_type, 'litellm_team_key', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const DEFAULT_ENTITLEMENT_FIELDS: Record<TowerType, { key: string; label: string; hint: string }[]> = {
  Construct: [
    { key: 'max_agents', label: 'Max agents', hint: 'Maximum number of agents allowed for this tenant' },
    { key: 'max_workflows', label: 'Max workflows', hint: 'Maximum number of workflows allowed' },
  ],
  IntegrationHub: [
    { key: 'max_integrations', label: 'Max integrations', hint: 'Maximum number of integrations allowed' },
    { key: 'max_api_calls', label: 'Max API calls/month', hint: 'Monthly API call limit' },
  ],
  EnterpriseMemory: [
    { key: 'max_memory_gb', label: 'Max storage (GB)', hint: 'Maximum storage allocation in gigabytes' },
  ],
  Marketplace: [
    { key: 'max_agents', label: 'Max marketplace agents', hint: 'Maximum marketplace agents allowed' },
  ],
  Tools: [
    { key: 'max_tools', label: 'Max tools', hint: 'Maximum number of tools allowed' },
  ],
  ControlTower: [
    { key: 'max_users', label: 'Max users', hint: 'Maximum number of users allowed' },
  ],
};

function TenantEntitlementsStep() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [towers, setTowers] = useState<TenantTowerConfig[]>([]);
  const [activeTowerIndex, setActiveTowerIndex] = useState(0);
  const [entitlementState, setEntitlementState] = useState<Record<TowerType, Record<string, string>>>({} as Record<TowerType, Record<string, string>>);

  const enabledTowers = towers.filter((t) => t.enabled);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      setLoading(true);
      try {
        const towersRes = await get_tenant_towers(id);
        setTowers(towersRes.towers);

        // Initialize entitlement state from existing tower entitlements
        const initialEntitlements: Record<TowerType, Record<string, string>> = {} as Record<TowerType, Record<string, string>>;
        towersRes.towers.forEach((tower) => {
          const existing = tower.entitlements || {};
          const fields = DEFAULT_ENTITLEMENT_FIELDS[tower.tower_type] || [];
          const towerEntitlements: Record<string, string> = {};
          fields.forEach((field) => {
            towerEntitlements[field.key] = existing[field.key]?.toString() || '';
          });
          initialEntitlements[tower.tower_type] = towerEntitlements;
        });
        setEntitlementState(initialEntitlements);
      } catch (error) {
        console.error('Failed to load tower data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleInputChange = (towerType: TowerType, field: string, value: string) => {
    setEntitlementState((prev) => ({
      ...prev,
      [towerType]: {
        ...prev[towerType],
        [field]: value,
      },
    }));
  };

  const handleNext = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const entitlements: TowerEntitlementItem[] = enabledTowers.map((tower) => {
        const towerEntitlements = entitlementState[tower.tower_type] || {};
        // Convert string values to numbers where applicable
        const processedEntitlements: Record<string, unknown> = {};
        Object.entries(towerEntitlements).forEach(([key, value]) => {
          if (value && !isNaN(Number(value))) {
            processedEntitlements[key] = Number(value);
          } else if (value) {
            processedEntitlements[key] = value;
          }
        });
        return {
          tower_type: tower.tower_type,
          entitlements: processedEntitlements,
        };
      });
      await update_tenant_entitlements(id, { entitlements });
      navigate(`/tenants/${id}/authorisations`);
    } catch (error) {
      console.error('Failed to save entitlements:', error);
    } finally {
      setSaving(false);
    }
  };

  const getTowerStatus = (index: number): 'completed' | 'current' | 'incompleted' => {
    if (index < activeTowerIndex) return 'completed';
    if (index === activeTowerIndex) return 'current';
    return 'incompleted';
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (enabledTowers.length === 0) {
    return (
      <div className="wizard-content">
        <div className="wizard-content-header">
          <div className="wizard-content-title-row">
            <h1 className="wizard-content-title">Entitlements</h1>
            <div className="wizard-status-tag">
              <span className="wizard-status-dot draft" />
              <span className="wizard-status-text">Drafting</span>
            </div>
          </div>
          <p className="wizard-content-subtitle">No towers are enabled. Please enable at least one tower in the Towers step.</p>
          <button className="btn-next" onClick={() => navigate(`/tenants/${id}/towers`)}>
            Go to Towers
          </button>
        </div>
      </div>
    );
  }

  const activeTower = enabledTowers[activeTowerIndex];
  const activeEntitlements = entitlementState[activeTower?.tower_type] || {};
  const entitlementFields = DEFAULT_ENTITLEMENT_FIELDS[activeTower?.tower_type] || [];

  return (
    <div className="wizard-content">
      <div className="wizard-content-header">
        <div className="wizard-content-title-row">
          <h1 className="wizard-content-title">Entitlements</h1>
          <div className="wizard-status-tag">
            <span className="wizard-status-dot draft" />
            <span className="wizard-status-text">Drafting</span>
          </div>
        </div>
        <p className="wizard-content-subtitle">Resource limits defined by the client contract.</p>
        <button className="btn-next" onClick={handleNext} disabled={saving}>
          {saving ? 'Saving...' : 'Next'}
        </button>
      </div>

      <div className="tower-tabs">
        {enabledTowers.map((tower, index) => {
          const status = getTowerStatus(index);
          return (
            <div
              key={tower.tower_type}
              className={`tower-tab ${status}`}
              onClick={() => setActiveTowerIndex(index)}
            >
              <div className="tower-tab-content">
                <div className={`tower-tab-indicator ${status}`}>
                  {status === 'completed' && (
                    <svg width="7" height="5" viewBox="0 0 7 5" fill="none">
                      <path d="M1 2.5L2.5 4L6 1" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span className="tower-tab-label">{TOWER_DISPLAY_NAMES[tower.tower_type]}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="tower-config-sections">
        {/* Tower Header */}
        <div className="tower-section tower-header-section">
          <div className="tower-section-content">
            <h2 className="tower-section-title">{TOWER_DISPLAY_NAMES[activeTower.tower_type]}</h2>
            <p className="tower-section-description">{TOWER_DESCRIPTIONS[activeTower.tower_type]}</p>
          </div>
        </div>

        {/* Entitlement Fields */}
        {entitlementFields.map((field) => (
          <div key={field.key} className="tower-section">
            <div className="tower-section-row">
              <div className="tower-field-info">
                <label className="tower-field-label">{field.label}</label>
                <span className="tower-field-hint">{field.hint}</span>
              </div>
              <div className="tower-field-input">
                <input
                  type="text"
                  className="form-input"
                  placeholder={field.label}
                  value={activeEntitlements[field.key] || ''}
                  onChange={(e) => handleInputChange(activeTower.tower_type, field.key, e.target.value)}
                />
              </div>
            </div>
          </div>
        ))}

        {entitlementFields.length === 0 && (
          <div className="tower-section">
            <div className="tower-section-content">
              <p className="tower-section-description">No entitlement fields configured for this tower.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TenantAuthorisationsStep() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [identityProvider, setIdentityProvider] = useState<string | null>(null);
  const [owners, setOwners] = useState<TenantOwnerResponse[]>([]);
  const [identityProviders, setIdentityProviders] = useState<IdentityProviderItem[]>([]);
  const [idpDropdownOpen, setIdpDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchItem[]>([]);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      setLoading(true);
      try {
        const [authRes, idpRes] = await Promise.all([
          get_tenant_authorisations(id),
          list_identity_providers(),
        ]);
        setIdentityProvider(authRes.identity_provider);
        setOwners(authRes.owners);
        setIdentityProviders(idpRes.providers);
      } catch (error) {
        console.error('Failed to load authorisation data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await search_users(searchQuery);
        setSearchResults(res.users);
        setSearchDropdownOpen(true);
      } catch (error) {
        console.error('Failed to search users:', error);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleIdpChange = async (realm: string) => {
    if (!id) return;
    setIdentityProvider(realm);
    setIdpDropdownOpen(false);
    try {
      await update_tenant_authorisations(id, { identity_provider: realm });
    } catch (error) {
      console.error('Failed to update identity provider:', error);
    }
  };

  const handleAddOwner = async (user: UserSearchItem) => {
    if (!id) return;
    setSearchQuery('');
    setSearchResults([]);
    setSearchDropdownOpen(false);
    try {
      const newOwner = await add_tenant_owner(id, {
        user_name: user.user_name,
        email: user.email,
      });
      setOwners((prev) => [...prev, newOwner]);
    } catch (error) {
      console.error('Failed to add owner:', error);
    }
  };

  const handleRemoveOwner = async (ownerId: string) => {
    if (!id) return;
    try {
      await remove_tenant_owner(id, ownerId);
      setOwners((prev) => prev.filter((o) => o.id !== ownerId));
    } catch (error) {
      console.error('Failed to remove owner:', error);
    }
  };

  const handleNext = async () => {
    if (!id) return;
    setSaving(true);
    try {
      if (identityProvider) {
        await update_tenant_authorisations(id, { identity_provider: identityProvider });
      }
      navigate(`/tenants/${id}/finalise`);
    } catch (error) {
      console.error('Failed to save authorisations:', error);
    } finally {
      setSaving(false);
    }
  };

  const getIdpDisplayName = (realm: string | null) => {
    if (!realm) return 'Select identity provider';
    const idp = identityProviders.find((p) => p.realm === realm);
    return idp?.display_name || realm;
  };

  const getOwnerStatusColor = (status: OwnerStatus): string => {
    switch (status) {
      case 'Active':
        return '#27D590';
      case 'Pending':
        return '#D9A439';
      case 'Inactive':
        return '#ABB2B3';
      default:
        return '#ABB2B3';
    }
  };

  const getOwnerInitials = (name: string): string => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="wizard-content">
      <div className="wizard-content-header">
        <div className="wizard-content-title-row">
          <h1 className="wizard-content-title">Authorisations</h1>
          <div className="wizard-status-tag">
            <span className="wizard-status-dot draft" />
            <span className="wizard-status-text">Drafting</span>
          </div>
        </div>
        <p className="wizard-content-subtitle">Assign tenant owners and configure the identity provider.</p>
        <button className="btn-next" onClick={handleNext} disabled={saving}>
          {saving ? 'Saving...' : 'Next'}
        </button>
      </div>

      <div className="auth-sections">
        {/* Identity Provider Section */}
        <div className="auth-section">
          <div className="auth-section-row">
            <div className="auth-field-info">
              <label className="auth-field-label">Identity provider</label>
              <span className="auth-field-hint">Select the Keycloak realm that will handle authentication for this tenant.</span>
            </div>
            <div className="auth-field-input">
              <div className="dropdown-container">
                <button
                  type="button"
                  className="dropdown-trigger"
                  onClick={() => setIdpDropdownOpen(!idpDropdownOpen)}
                >
                  <span className={identityProvider ? 'dropdown-value' : 'dropdown-placeholder'}>
                    {getIdpDisplayName(identityProvider)}
                  </span>
                  <svg className="dropdown-chevron" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M5 7.5L10 12.5L15 7.5" stroke="#667085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {idpDropdownOpen && (
                  <div className="dropdown-menu">
                    {identityProviders.map((idp) => (
                      <div
                        key={idp.realm}
                        className={`dropdown-item ${identityProvider === idp.realm ? 'selected' : ''}`}
                        onClick={() => handleIdpChange(idp.realm)}
                      >
                        <span>{idp.display_name}</span>
                        {identityProvider === idp.realm && (
                          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                            <path d="M16.6668 5L7.50016 14.1667L3.3335 10" stroke="#7F56D9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="auth-section-divider" />
        </div>

        {/* Tenant Owners Section */}
        <div className="auth-section">
          <div className="auth-section-row">
            <div className="auth-field-info">
              <label className="auth-field-label">Tenant owners</label>
              <span className="auth-field-hint">Select the Keycloak realm that will handle authentication for this tenant.</span>
            </div>
            <div className="auth-field-input-wide">
              {/* Search Input */}
              <div className="owner-search-container">
                <div className="owner-search-input-wrapper">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#667085" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <path d="M21 21l-4.35-4.35" />
                  </svg>
                  <input
                    type="text"
                    className="owner-search-input"
                    placeholder="Search owner"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => searchResults.length > 0 && setSearchDropdownOpen(true)}
                  />
                </div>
                {searchDropdownOpen && searchResults.length > 0 && (
                  <div className="owner-search-dropdown">
                    {searchResults.map((user) => (
                      <div
                        key={user.id}
                        className="owner-search-item"
                        onClick={() => handleAddOwner(user)}
                      >
                        <div className="owner-avatar">
                          <span className="owner-avatar-initials">{getOwnerInitials(user.user_name)}</span>
                        </div>
                        <div className="owner-search-item-info">
                          <span className="owner-search-item-name">{user.user_name}</span>
                          <span className="owner-search-item-email">{user.email}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {searchLoading && (
                  <div className="owner-search-loading">Searching...</div>
                )}
              </div>

              {/* Owners Table */}
              {owners.length > 0 && (
                <div className="owners-table">
                  <div className="owners-table-header">
                    <div className="owners-table-header-cell owners-table-name">Name</div>
                    <div className="owners-table-header-cell owners-table-status">Status</div>
                    <div className="owners-table-header-cell owners-table-actions"></div>
                  </div>
                  {owners.map((owner) => (
                    <div key={owner.id} className="owners-table-row">
                      <div className="owners-table-cell owners-table-name">
                        <div className="owner-info">
                          <div className="owner-avatar">
                            <span className="owner-avatar-initials">{getOwnerInitials(owner.user_name)}</span>
                          </div>
                          <div className="owner-details">
                            <span className="owner-name">{owner.user_name}</span>
                            <span className="owner-email">{owner.email}</span>
                          </div>
                        </div>
                      </div>
                      <div className="owners-table-cell owners-table-status">
                        <div className="owner-status-tag">
                          <span
                            className="owner-status-dot"
                            style={{ background: getOwnerStatusColor(owner.status) }}
                          />
                          <span className="owner-status-text">{owner.status}</span>
                        </div>
                      </div>
                      <div className="owners-table-cell owners-table-actions">
                        <button
                          className="owner-delete-btn"
                          onClick={() => handleRemoveOwner(owner.id)}
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#98A2B3" strokeWidth="2">
                            <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14zM10 11v6M14 11v6" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="auth-section-divider" />
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <div className="app">
      <div className="bg-effects">
        <div className="bg-blob bg-blob-1" />
        <div className="bg-blob bg-blob-2" />
        <div className="bg-blob bg-blob-3" />
      </div>
      <Sidebar />
      <main className="main-content">
        <Header />
        <Routes>
          <Route path="/" element={<TenantDashboard />} />
          <Route path="/tenants/:id/*" element={<TenantWizardLayout />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;