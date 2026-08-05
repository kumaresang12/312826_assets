import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, Status, IntakeChannel } from '../types';
import { STATUS_OPTIONS, INTAKE_CHANNEL_OPTIONS, GPA_SCALE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<Status, string> = {
  draft: 'pill-gray',
  submitted: 'pill-blue',
  under_review: 'pill-yellow',
  approved: 'pill-green',
  rejected: 'pill-red',
  withdrawn: 'pill-gray'
};
const eligibilityPillClass: Record<string, string> = {
  pending: 'pill-gray',
  passed: 'pill-green',
  failed: 'pill-red',
  needs_review: 'pill-yellow'
};
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({
    first_name: '',
    last_name: '',
    email: '',
    date_of_birth: '',
    intake_channel: 'manual_entry'
  });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      date_of_birth: '',
      intake_channel: 'manual_entry'
    });
    setShowModal(true);
  };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setForm({
      first_name: item.first_name,
      last_name: item.last_name,
      email: item.email,
      phone: item.phone,
      ssn_last_four: item.ssn_last_four,
      date_of_birth: item.date_of_birth,
      intake_channel: item.intake_channel,
      previous_institution: item.previous_institution,
      previous_gpa: item.previous_gpa,
      gpa_scale: item.gpa_scale as ApplicationCreate['gpa_scale'],
      intended_major: item.intended_major,
      notes: item.notes
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_application(editItem.id, form as ApplicationUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Application updated successfully');
      } else {
        const created = await create_application(form);
        setItems([created, ...items]);
        setTotal(t => t + 1);
        setToast('Application created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_application(id);
      setItems(items.filter(i => i.id !== id));
      setTotal(t => t - 1);
      setToast('Application deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ApplicationResponse>[] = [
    {
      key: 'application_number',
      header: 'App #',
      render: (_, row) => (
        <span className="link" onClick={() => navigate(`/applications/${row.id}`)}>
          {row.application_number}
        </span>
      )
    },
    {
      key: 'first_name',
      header: 'Applicant',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'email', header: 'Email' },
    {
      key: 'intake_channel',
      header: 'Channel',
      render: (v) => String(v).replace(/_/g, ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`pill ${statusPillClass[v as Status]}`}>{String(v).replace(/_/g, ' ')}</span>
    },
    {
      key: 'eligibility_status',
      header: 'Eligibility',
      render: (v) => v ? <span className={`pill ${eligibilityPillClass[String(v)]}`}>{String(v).replace(/_/g, ' ')}</span> : '—'
    },
    {
      key: 'submitted_at',
      header: 'Submitted',
      render: (v) => v ? new Date(String(v)).toLocaleDateString() : '—'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${row.id}`)}>View</button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Application</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or email..."
          value={searchInput}
          onChange={e => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as Status || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.intake_channel || ''}
          onChange={e => setFilters(f => ({ ...f, intake_channel: e.target.value as IntakeChannel || undefined, page: 1 }))}
        >
          <option value="">All Channels</option>
          {INTAKE_CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading applications...</div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyField="id" />
            <div className="pagination">
              <div className="pagination-info">Showing {items.length} of {total} applications</div>
              <div className="pagination-buttons">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === 1}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={items.length < (filters.page_size || 20)}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'New Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.first_name}
                      onChange={e => setForm({ ...form, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.last_name}
                      onChange={e => setForm({ ...form, last_name: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.phone || ''}
                      onChange={e => setForm({ ...form, phone: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SSN (last 4)</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={4}
                      value={form.ssn_last_four || ''}
                      onChange={e => setForm({ ...form, ssn_last_four: e.target.value || null })}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={form.date_of_birth}
                      onChange={e => setForm({ ...form, date_of_birth: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Intake Channel</label>
                    <select
                      className="form-select"
                      required
                      value={form.intake_channel}
                      onChange={e => setForm({ ...form, intake_channel: e.target.value as IntakeChannel })}
                    >
                      {INTAKE_CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Previous Institution</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.previous_institution || ''}
                    onChange={e => setForm({ ...form, previous_institution: e.target.value || null })}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Previous GPA</label>
                    <input
                      type="number"
                      className="form-input"
                      step="0.01"
                      min="0"
                      max="5"
                      value={form.previous_gpa ?? ''}
                      onChange={e => setForm({ ...form, previous_gpa: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">GPA Scale</label>
                    <select
                      className="form-select"
                      value={form.gpa_scale || ''}
                      onChange={e => setForm({ ...form, gpa_scale: e.target.value as ApplicationCreate['gpa_scale'] || null })}
                    >
                      <option value="">Select scale</option>
                      {GPA_SCALE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Intended Major</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.intended_major || ''}
                    onChange={e => setForm({ ...form, intended_major: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes || ''}
                    onChange={e => setForm({ ...form, notes: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>{toast}</div>}
    </div>
  );
}