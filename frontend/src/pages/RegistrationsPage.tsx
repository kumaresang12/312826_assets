import { useState, useEffect } from 'react';
import { get_registrations, create_registration, delete_registration, get_webinars } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { RegistrationResponse, RegistrationListParams, CreateRegistrationInput, WebinarResponse } from '../types';
import { LANGUAGE_OPTIONS } from '../types';

export default function RegistrationsPage() {
  const [registrations, setRegistrations] = useState<RegistrationResponse[]>([]);
  const [webinars, setWebinars] = useState<WebinarResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RegistrationListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [createForm, setCreateForm] = useState<CreateRegistrationInput>({
    webinar_id: '',
    email: '',
    first_name: '',
    last_name: '',
    company: null,
    phone: null,
    language: 'en',
    utm_source: null,
    utm_medium: null,
    utm_campaign: null
  });

  const loadRegistrations = async (params: RegistrationListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_registrations(params);
      setRegistrations(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadWebinars = async () => {
    try {
      const response = await get_webinars();
      setWebinars(response.data);
    } catch (err) {
      console.error('Failed to load webinars:', err);
    }
  };

  useEffect(() => {
    loadRegistrations(filters);
  }, [filters]);

  useEffect(() => {
    loadWebinars();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newRegistration = await create_registration(createForm);
      setRegistrations(prev => [newRegistration, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        webinar_id: '',
        email: '',
        first_name: '',
        last_name: '',
        company: null,
        phone: null,
        language: 'en',
        utm_source: null,
        utm_medium: null,
        utm_campaign: null
      });
      setToast('Registration created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (registration: RegistrationResponse) => {
    if (!window.confirm(`Cancel registration for ${registration.first_name} ${registration.last_name}?`)) return;
    try {
      await delete_registration(registration.id);
      setRegistrations(prev => prev.filter(r => r.id !== registration.id));
      setToast('Registration cancelled successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getWebinarTitle = (webinarId: string) => {
    const webinar = webinars.find(w => w.id === webinarId);
    return webinar ? webinar.title : 'Unknown Webinar';
  };

  const columns: Column<RegistrationResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { 
      key: 'company', 
      header: 'Company',
      render: (value) => String(value || '-')
    },
    { 
      key: 'webinar_id', 
      header: 'Webinar',
      render: (value) => getWebinarTitle(String(value))
    },
    { 
      key: 'language', 
      header: 'Language',
      render: (value) => <span className={`language-badge lang-${value}`}>{String(value).toUpperCase()}</span>
    },
    { 
      key: 'created_at', 
      header: 'Registered',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Cancel
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Registrations</h1>
        <p className="page-subtitle">Manage webinar registrations and attendees</p>
      </div>

      <div className="filters">
        <select 
          className="filter-select"
          value={filters.webinar_id || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, webinar_id: e.target.value || undefined }))}
        >
          <option value="">All Webinars</option>
          {webinars.map(webinar => (
            <option key={webinar.id} value={webinar.id}>{webinar.title}</option>
          ))}
        </select>

        <input
          type="email"
          placeholder="Search by email..."
          className="filter-input"
          value={filters.email || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, email: e.target.value || undefined }))}
        />

        <select 
          className="filter-select"
          value={filters.language || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, language: e.target.value as any || undefined }))}
        >
          <option value="">All Languages</option>
          {LANGUAGE_OPTIONS.map(language => (
            <option key={language} value={language}>{language.toUpperCase()}</option>
          ))}
        </select>

        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Registration
        </button>

        <button className="btn btn-secondary" onClick={() => loadRegistrations(filters)}>
          Refresh
        </button>
      </div>

      <DataTable
        data={registrations}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No registrations found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Registration</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Webinar *</label>
                <select
                  className="form-select"
                  value={createForm.webinar_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, webinar_id: e.target.value }))}
                  required
                >
                  <option value="">Select a webinar</option>
                  {webinars.map(webinar => (
                    <option key={webinar.id} value={webinar.id}>{webinar.title}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={createForm.email}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.first_name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.last_name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Company</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.company || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, company: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={createForm.phone || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value || null }))}
                  pattern="^\+[1-9]\d{1,14}$"
                  placeholder="+1234567890"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Language</label>
                <select
                  className="form-select"
                  value={createForm.language}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, language: e.target.value as any }))}
                >
                  {LANGUAGE_OPTIONS.map(language => (
                    <option key={language} value={language}>{language.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">UTM Source</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.utm_source || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, utm_source: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">UTM Medium</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.utm_medium || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, utm_medium: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">UTM Campaign</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.utm_campaign || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, utm_campaign: e.target.value || null }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Registration'}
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