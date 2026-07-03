import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_companies, create_company, update_company } from '../api-client';
import { COMPANY_SIZE_OPTIONS } from '../types';
import type { CompanyResponse, CompanyRequest, CompanyListParams, CompanySize } from '../types';

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CompanyListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyResponse | null>(null);
  const [formData, setFormData] = useState<CompanyRequest>({
    name: '',
    email: '',
    industry: '',
    size: 'startup',
    location: '',
    website: null,
    description: null,
    logo_url: null,
    founded_year: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadCompanies = async (params: CompanyListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_companies(params);
      setCompanies(response.companies);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof CompanyListParams, value: string | CompanySize) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingCompany) {
        const updated = await update_company(editingCompany.id, formData);
        setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Company updated successfully');
        setEditingCompany(null);
      } else {
        const created = await create_company(formData);
        setCompanies(prev => [...prev, created]);
        setToast('Company created successfully');
        setShowCreateModal(false);
      }
      setFormData({
        name: '',
        email: '',
        industry: '',
        size: 'startup',
        location: '',
        website: null,
        description: null,
        logo_url: null,
        founded_year: null,
      });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (company: CompanyResponse) => {
    setFormData({
      name: company.name,
      email: company.email,
      industry: company.industry,
      size: company.size,
      location: company.location,
      website: company.website,
      description: company.description,
      logo_url: company.logo_url,
      founded_year: company.founded_year,
    });
    setEditingCompany(company);
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingCompany(null);
    setFormData({
      name: '',
      email: '',
      industry: '',
      size: 'startup',
      location: '',
      website: null,
      description: null,
      logo_url: null,
      founded_year: null,
    });
  };

  const columns: Column<CompanyResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'industry', header: 'Industry' },
    {
      key: 'size',
      header: 'Size',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { key: 'location', header: 'Location' },
    {
      key: 'founded_year',
      header: 'Founded',
      render: (value) => value || 'N/A'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            className="btn btn-sm btn-secondary"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(row);
            }}
          >
            Edit
          </button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Companies</h1>
        <p className="page-subtitle">Manage company profiles and recruitment partnerships</p>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="card filters-card">
        <div className="filters-header">
          <h3 className="filters-title">Filters</h3>
        </div>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search companies..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Industry</label>
            <input
              type="text"
              className="form-input"
              placeholder="Filter by industry..."
              value={filters.industry || ''}
              onChange={(e) => handleFilterChange('industry', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Company Size</label>
            <select
              className="form-select"
              value={filters.size || ''}
              onChange={(e) => handleFilterChange('size', e.target.value as CompanySize)}
            >
              <option value="">All Sizes</option>
              {COMPANY_SIZE_OPTIONS.map(size => (
                <option key={size} value={size}>
                  {size.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="actions-bar">
        <div className="actions-left">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Company
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => loadCompanies(filters)}
            disabled={loading}
          >
            {loading ? <div className="loading-spinner"></div> : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={companies}
          columns={columns}
          loading={loading}
          emptyMessage="No companies found"
        />
      </div>

      {(showCreateModal || editingCompany) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCompany ? 'Edit Company' : 'Add New Company'}
              </h2>
              <button
                className="btn btn-sm btn-secondary"
                onClick={closeModal}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Industry *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.industry}
                      onChange={(e) => setFormData(prev => ({ ...prev, industry: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Size *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.size}
                      onChange={(e) => setFormData(prev => ({ ...prev, size: e.target.value as CompanySize }))}
                    >
                      {COMPANY_SIZE_OPTIONS.map(size => (
                        <option key={size} value={size}>
                          {size.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.location}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Founded Year</label>
                    <input
                      type="number"
                      min="1800"
                      max="2024"
                      className="form-input"
                      value={formData.founded_year || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, founded_year: e.target.value ? Number(e.target.value) : null }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Website</label>
                  <input
                    type="url"
                    className="form-input"
                    value={formData.website || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? <div className="loading-spinner"></div> : (editingCompany ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}