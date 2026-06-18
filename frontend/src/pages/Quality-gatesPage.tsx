import React, { useState, useEffect } from 'react';
import { list_quality_gates, create_quality_gate, update_quality_gate, delete_quality_gate, list_waves } from '../api-client';
import type { QualityGateResponse, QualityGateCreate, QualityGateUpdate, QualityGateStatus, MetricType, WaveResponse, QualityGateListParams } from '../types';
import { QUALITY_GATE_STATUS_OPTIONS, METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const getStatusPillClass = (status: QualityGateStatus) => {
  switch (status) {
    case 'pending': return 'pill pill-gray';
    case 'passed': return 'pill pill-green';
    case 'failed': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
};
export default function QualityGatesPage() {
  const [gates, setGates] = useState<QualityGateResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityGateListParams>({
    wave_id: '',
    status: undefined,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGate, setEditingGate] = useState<QualityGateResponse | null>(null);
  const [form, setForm] = useState<QualityGateCreate>({
    wave_id: '',
    name: '',
    description: '',
    metric_type: 'test_coverage',
    threshold: 80,
    current_value: 0,
    status: 'pending',
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadGates = async () => {
    setLoading(true);
    setError(null);
    try {
      const cleanParams: QualityGateListParams = {};
      if (filters.wave_id) cleanParams.wave_id = filters.wave_id;
      if (filters.status) cleanParams.status = filters.status;
      const data = await list_quality_gates(cleanParams);
      setGates(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      console.error('Failed to load waves:', e);
    }
  };
  useEffect(() => {
    loadWaves();
  }, []);
  useEffect(() => {
    loadGates();
  }, [filters.wave_id, filters.status]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditingGate(null);
    setForm({
      wave_id: waves.length > 0 ? waves[0].id : '',
      name: '',
      description: '',
      metric_type: 'test_coverage',
      threshold: 80,
      current_value: 0,
      status: 'pending',
    });
    setModalOpen(true);
  };
  const openEditModal = (gate: QualityGateResponse) => {
    setEditingGate(gate);
    setForm({
      wave_id: gate.wave_id,
      name: gate.name,
      description: gate.description || '',
      metric_type: gate.metric_type,
      threshold: gate.threshold,
      current_value: gate.current_value || 0,
      status: gate.status,
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingGate) {
        const updateData: QualityGateUpdate = {
          name: form.name,
          description: form.description,
          metric_type: form.metric_type,
          threshold: form.threshold,
          current_value: form.current_value,
          status: form.status,
        };
        const updated = await update_quality_gate(editingGate.id, updateData);
        setGates(gates.map(g => g.id === updated.id ? updated : g));
        setToast('Quality gate updated successfully');
      } else {
        const created = await create_quality_gate(form);
        setGates([...gates, created]);
        setToast('Quality gate created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this quality gate?')) return;
    try {
      await delete_quality_gate(id);
      setGates(gates.filter(g => g.id !== id));
      setToast('Quality gate deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatMetricType = (type: MetricType) => {
    switch (type) {
      case 'test_coverage': return 'Test Coverage';
      case 'performance_lcp': return 'Performance LCP';
      case 'bundle_size': return 'Bundle Size';
      case 'e2e_pass_rate': return 'E2E Pass Rate';
      default: return type;
    }
  };
  const columns: Column<QualityGateResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_name', header: 'Wave' },
    {
      key: 'metric_type',
      header: 'Metric Type',
      render: (value) => formatMetricType(value as MetricType),
    },
    { key: 'threshold', header: 'Threshold' },
    {
      key: 'current_value',
      header: 'Current Value',
      render: (value) => value !== null ? String(value) : '-',
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={getStatusPillClass(value as QualityGateStatus)}>{value}</span>,
    },
    {
      key: 'checked_at',
      header: 'Checked At',
      render: (value) => value ? new Date(value as string).toLocaleString() : '-',
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Gates</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={loadGates}>🔄</button>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Add Quality Gate</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id}
            onChange={e => setFilters({ ...filters, wave_id: e.target.value })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''}
            onChange={e => setFilters({ ...filters, status: e.target.value as QualityGateStatus || undefined })}>
            <option value="">All</option>
            {QUALITY_GATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading quality gates...</div>
        ) : error ? (
          <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>
        ) : (
          <DataTable data={gates} columns={columns} keyField="id" />
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingGate ? 'Edit Quality Gate' : 'Create Quality Gate'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-select" value={form.wave_id}
                    onChange={e => setForm({ ...form, wave_id: e.target.value })} required>
                    <option value="">Select a wave</option>
                    {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" maxLength={150} value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" maxLength={500} value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Metric Type</label>
                  <select className="form-select" value={form.metric_type}
                    onChange={e => setForm({ ...form, metric_type: e.target.value as MetricType })} required>
                    {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{formatMetricType(m)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Threshold</label>
                  <input type="number" className="form-input" step="0.01" value={form.threshold}
                    onChange={e => setForm({ ...form, threshold: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Current Value</label>
                  <input type="number" className="form-input" step="0.01" value={form.current_value}
                    onChange={e => setForm({ ...form, current_value: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value as QualityGateStatus })}>
                    {QUALITY_GATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingGate ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}