import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_positions, create_position, update_position } from '../api-client';
import type { PositionResponse, PositionRequest, PositionListParams } from '../types';
import { POSITION_STATUS_OPTIONS, POSITION_TIER_OPTIONS } from '../types';

export default function PositionsPage() {
  const [positions, setPositions] = useState<PositionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PositionListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingPosition, setEditingPosition] = useState<PositionResponse | null>(null);
  const [form, setForm] = useState<PositionRequest>({
    title: '',
    department: '',
    tier: 'entry',
    status: 'open',
    hiring_manager: '',
    headcount: 1,
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadPositions();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPositions = async () => {
    try {
      setLoading(true);
      const response = await get_positions(filters);
      setPositions(response.positions);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePosition = async () => {
    try {
      const newPosition = await create_position(form);
      setPositions(prev => [newPosition, ...prev]);
      setShowModal(false);
      resetForm();
      setToast('Position created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditPosition = async () => {
    if (!editingPosition) return;
    try {
      const updated = await update_position(editingPosition.id, form);
      setPositions(prev => prev.map(p => p.id === updated.id ? updated : p));
      setShowModal(false);
      setEditingPosition(null);
      resetForm();
      setToast('Position updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      title: '',
      department: '',
      tier: 'entry',
      status: 'open',
      hiring_manager: '',
      headcount: 1,
    });
  };

  const openEditModal = (position: PositionResponse) => {
    setEditingPosition(position);
    setForm({
      title: position.title,
      department: position.department,
      tier: position.tier,
      status: position.status || 'open',
      hiring_manager: position.hiring_manager,
      description: position.description,
      requirements: position.requirements,
      salary_min: position.salary_min,
      salary_max: position.salary_max,
      target_hire_date: position.target_hire_date,
      headcount: position.headcount || 1,
    });
    setShowModal(true);
  };

  const columns: Column<PositionResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'department', header: 'Department' },
    {
      key: 'tier',
      header: 'Tier',
      render: (value) => <span className={`tier-badge tier-${value}`}>{value}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{value}</span>,
    },
    { key: 'hiring_manager', header: 'Hiring Manager' },
    { key: 'candidate_count', header: 'Candidates' },
    {
      key: 'target_hire_date',
      header: 'Target Hire Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : '',
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Positions</h1>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="btn btn-primary">
          + Add Position
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
          >
            <option value="">All Statuses</option>
            {POSITION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Tier</label>
          <select
            className="form-select"
            value={filters.tier || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, tier: e.target.value as any }))}
          >
            <option value="">All Tiers</option>
            {POSITION_TIER_OPTIONS.map(tier => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Department</label>
          <input
            type="text"
            className="form-input"
            value={filters.department || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, department: e.target.value }))}
            placeholder="Filter by department..."
          />
        </div>
      </div>

      <DataTable
        data={positions}
        columns={columns}
        loading={loading}
        emptyMessage="No positions found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPosition ? 'Edit Position' : 'Add Position'}
              </h2>
            </div>
            <div className="modal-content">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.title}
                    onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Department *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.department}
                      onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tier *</label>
                    <select
                      className="form-select"
                      value={form.tier}
                      onChange={(e) => setForm(prev => ({ ...prev, tier: e.target.value as any }))}
                      required
                    >
                      {POSITION_TIER_OPTIONS.map(tier => (
                        <option key={tier} value={tier}>{tier}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status || 'open'}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {POSITION_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Headcount</label>
                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      value={form.headcount || 1}
                      onChange={(e) => setForm(prev => ({ ...prev, headcount: Number(e.target.value) }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Hiring Manager *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.hiring_manager}
                    onChange={(e) => setForm(prev => ({ ...prev, hiring_manager: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Salary Min</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      value={form.salary_min || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, salary_min: Number(e.target.value) || undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Salary Max</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      value={form.salary_max || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, salary_max: Number(e.target.value) || undefined }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.target_hire_date || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, target_hire_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Job description..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Requirements</label>
                  <textarea
                    className="form-textarea"
                    value={form.requirements || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, requirements: e.target.value }))}
                    placeholder="Job requirements..."
                  />
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button
                onClick={editingPosition ? handleEditPosition : handleCreatePosition}
                className="btn btn-primary"
              >
                {editingPosition ? 'Update' : 'Create'}
              </button>
            </div>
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