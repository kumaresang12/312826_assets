import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_leads, create_lead, update_lead, delete_lead } from '../api-client';
import { LeadResponse, LeadRequest, LeadUpdateRequest, LeadsListParams, SOURCE_OPTIONS, STATUS_OPTIONS, Source, Status } from '../types';

export default function LeadsPage() {
  const [data, setData] = useState<LeadResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadResponse | null>(null);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<LeadRequest>({
    email: '',
    first_name: '',
    last_name: '',
    company: '',
    phone: '',
    source: 'hero_cta',
    utm_campaign: '',
    utm_source: '',
    utm_medium: '',
  });
  const [editForm, setEditForm] = useState<LeadUpdateRequest>({
    status: 'new',
    notes: '',
  });

  const loadLeads = async () => {
    try {
      setLoading(true);
      const params: LeadsListParams = {};
      if (selectedStatuses.length > 0) params.status = selectedStatuses;
      if (selectedSources.length > 0) params.source = selectedSources;
      if (search) params.search = search;
      const response = await get_leads(params);
      setData(response.leads);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, [selectedStatuses, selectedSources, search]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setEditingLead(null);
    setForm({
      email: '',
      first_name: '',
      last_name: '',
      company: '',
      phone: '',
      source: 'hero_cta',
      utm_campaign: '',
      utm_source: '',
      utm_medium: '',
    });
    setShowModal(true);
  };

  const handleEdit = (lead: LeadResponse) => {
    setEditingLead(lead);
    setEditForm({
      status: lead.status,
      notes: lead.notes || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingLead) {
        const updated = await update_lead(editingLead.id, editForm);
        setData(data.map(l => l.id === updated.id ? updated : l));
        setToast('Lead updated successfully');
      } else {
        const created = await create_lead(form);
        setData([...data, created]);
        setToast('Lead created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this lead?')) return;
    try {
      await delete_lead(id);
      setData(data.filter(l => l.id !== id));
      setToast('Lead deleted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleStatusChange = async (lead: LeadResponse, newStatus: Status) => {
    try {
      const updated = await update_lead(lead.id, { status: newStatus });
      setData(data.map(l => l.id === updated.id ? updated : l));
      setToast('Lead status updated');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleStatusFilter = (status: string) => {
    if (selectedStatuses.includes(status)) {
      setSelectedStatuses(selectedStatuses.filter(s => s !== status));
    } else {
      setSelectedStatuses([...selectedStatuses, status]);
    }
  };

  const handleSourceFilter = (source: string) => {
    if (selectedSources.includes(source)) {
      setSelectedSources(selectedSources.filter(s => s !== source));
    } else {
      setSelectedSources([...selectedSources, source]);
    }
  };

  const columns: Column<LeadResponse>[] = [
    {
      key: 'email',
      header: 'Email',
    },
    {
      key: 'first_name',
      header: 'First Name',
    },
    {
      key: 'last_name',
      header: 'Last Name',
    },
    {
      key: 'company',
      header: 'Company',
    },
    {
      key: 'source',
      header: 'Source',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className="select"
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value as Status)}
        >
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Lead Management</h1>
        <p className="page-subtitle">Track and manage your leads</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <div className="checkbox-group">
              {STATUS_OPTIONS.map(status => (
                <label key={status} className="checkbox-item">
                  <input
                    className="checkbox"
                    type="checkbox"
                    checked={selectedStatuses.includes(status)}
                    onChange={() => handleStatusFilter(status)}
                  />
                  <span className="checkbox-label">{status}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label className="filter-label">Source</label>
            <div className="checkbox-group">
              {SOURCE_OPTIONS.map(source => (
                <label key={source} className="checkbox-item">
                  <input
                    className="checkbox"
                    type="checkbox"
                    checked={selectedSources.includes(source)}
                    onChange={() => handleSourceFilter(source)}
                  />
                  <span className="checkbox-label">{source.replace('_', ' ')}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              className="input"
              type="text"
              placeholder="Search leads..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={handleCreate}>
            Add Lead
          </button>
          <button className="btn btn-secondary" onClick={loadLeads}>
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <DataTable data={data} columns={columns} />
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingLead ? 'Edit Lead' : 'Create Lead'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {editingLead ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select
                        className="select"
                        value={editForm.status}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value as Status })}
                      >
                        {STATUS_OPTIONS.map(status => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Notes</label>
                      <textarea
                        className="textarea"
                        value={editForm.notes}
                        onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label required">Email</label>
                      <input
                        className="input"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input
                        className="input"
                        type="text"
                        value={form.first_name}
                        onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        className="input"
                        type="text"
                        value={form.last_name}
                        onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Company</label>
                      <input
                        className="input"
                        type="text"
                        value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input
                        className="input"
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Source</label>
                      <select
                        className="select"
                        value={form.source}
                        onChange={(e) => setForm({ ...form, source: e.target.value as Source })}
                        required
                      >
                        {SOURCE_OPTIONS.map(source => (
                          <option key={source} value={source}>{source.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">UTM Campaign</label>
                      <input
                        className="input"
                        type="text"
                        value={form.utm_campaign}
                        onChange={(e) => setForm({ ...form, utm_campaign: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">UTM Source</label>
                      <input
                        className="input"
                        type="text"
                        value={form.utm_source}
                        onChange={(e) => setForm({ ...form, utm_source: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">UTM Medium</label>
                      <input
                        className="input"
                        type="text"
                        value={form.utm_medium}
                        onChange={(e) => setForm({ ...form, utm_medium: e.target.value })}
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingLead ? 'Update' : 'Create'}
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