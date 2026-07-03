import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_technicians, create_technician, update_technician } from '../api-client';
import type { TechnicianResponse, TechnicianListParams, TechnicianCreate, TechnicianUpdate, TechnicianStatus } from '../types';
import { TECHNICIAN_STATUS_OPTIONS } from '../types';

export default function TechniciansPage() {
  const [technicians, setTechnicians] = useState<TechnicianResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TechnicianListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTechnician, setEditingTechnician] = useState<TechnicianResponse | null>(null);
  const [createForm, setCreateForm] = useState<TechnicianCreate>({
    name: '',
    email: '',
    phone: '',
    skills: []
  });
  const [editForm, setEditForm] = useState<TechnicianUpdate>({});

  const loadTechnicians = async (params: TechnicianListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_technicians(params);
      setTechnicians(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTechnicians(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTechnician = await create_technician(createForm);
      setTechnicians([newTechnician, ...technicians]);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', phone: '', skills: [] });
      setToast('Technician created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTechnician) return;
    try {
      const updated = await update_technician(editingTechnician.id, editForm);
      setTechnicians(technicians.map(t => t.id === updated.id ? updated : t));
      setShowEditModal(false);
      setEditingTechnician(null);
      setEditForm({});
      setToast('Technician updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusToggle = async (technician: TechnicianResponse) => {
    const newStatus: TechnicianStatus = technician.status === 'active' ? 'inactive' : 'active';
    try {
      const updated = await update_technician(technician.id, { status: newStatus });
      setTechnicians(technicians.map(t => t.id === updated.id ? updated : t));
      setToast(`Technician ${newStatus}`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (technician: TechnicianResponse) => {
    setEditingTechnician(technician);
    setEditForm({
      name: technician.name,
      email: technician.email,
      phone: technician.phone,
      skills: technician.skills,
      hourly_rate: technician.hourly_rate,
      status: technician.status
    });
    setShowEditModal(true);
  };

  const columns: Column<TechnicianResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <button 
          className={`status-pill status-${value}`}
          onClick={() => handleStatusToggle(row)}
          style={{ cursor: 'pointer', border: 'none' }}
        >
          {String(value)}
        </button>
      )
    },
    { key: 'total_assignments', header: 'Assignments' },
    {
      key: 'rating',
      header: 'Rating',
      render: (value) => value ? Number(value).toFixed(1) : 'N/A'
    },
    {
      key: 'hourly_rate',
      header: 'Rate',
      render: (value) => value ? `$${Number(value)}/hr` : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-secondary" onClick={() => openEditModal(row)}>
          Edit
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Technicians</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Technician
        </button>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as TechnicianStatus || undefined})}
          >
            <option value="">All</option>
            {TECHNICIAN_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Skill</label>
          <input 
            className="form-input"
            placeholder="Search skills..."
            value={filters.skill || ''}
            onChange={(e) => setFilters({...filters, skill: e.target.value || undefined})}
          />
        </div>
        <button className="btn btn-secondary" onClick={() => loadTechnicians(filters)}>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="card">
          <div className="card-body loading-skeleton" style={{height: '200px'}}></div>
        </div>
      ) : error ? (
        <div className="card">
          <div className="card-body">
            <p style={{color: 'var(--error-color)'}}>{error}</p>
          </div>
        </div>
      ) : (
        <DataTable data={technicians} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add New Technician</h3>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input 
                      className="form-input"
                      value={createForm.name}
                      onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input 
                      className="form-input"
                      type="email"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({...createForm, email: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input 
                      className="form-input"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({...createForm, phone: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hourly Rate</label>
                    <input 
                      className="form-input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={createForm.hourly_rate || ''}
                      onChange={(e) => setCreateForm({...createForm, hourly_rate: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Skills (JSON array) *</label>
                    <textarea 
                      className="form-input"
                      rows={3}
                      placeholder='["CCTV Installation", "Network Setup", "Maintenance"]'
                      value={JSON.stringify(createForm.skills)}
                      onChange={(e) => {
                        try {
                          const parsed = JSON.parse(e.target.value);
                          setCreateForm({...createForm, skills: Array.isArray(parsed) ? parsed : []});
                        } catch {
                          // Invalid JSON, keep current state
                        }
                      }}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Technician
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingTechnician && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Technician</h3>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input 
                      className="form-input"
                      value={editForm.name || ''}
                      onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input 
                      className="form-input"
                      type="email"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input 
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select 
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm({...editForm, status: e.target.value as TechnicianStatus})}
                    >
                      {TECHNICIAN_STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Technician
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}