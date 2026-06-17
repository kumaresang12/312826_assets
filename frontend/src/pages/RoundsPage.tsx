import { useState, useEffect } from 'react';
import { list_rounds, create_round, update_round, delete_round, list_patients } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Round, RoundCreate, RoundUpdate, RoundListParams, Patient } from '../types';

export default function RoundsPage() {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RoundListParams>({ patient_id: '', date: '', has_alerts: undefined, page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Round | null>(null);
  const [form, setForm] = useState<RoundCreate>({ patient_id: '', nurse_name: '', round_time: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);

  const loadData = async (params: RoundListParams) => {
    setLoading(true);
    try {
      const res = await list_rounds(params);
      setRounds(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const res = await list_patients({ status: 'admitted', page_size: 100 });
      setPatients(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadPatients();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ patient_id: '', nurse_name: '', round_time: new Date().toISOString().slice(0, 16), temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '' });
    setModalOpen(true);
  };

  const openEditModal = (round: Round) => {
    setEditItem(round);
    setForm({ patient_id: round.patient_id, nurse_name: round.nurse_name, round_time: round.round_time.slice(0, 16), temperature: round.temperature, blood_pressure_systolic: round.blood_pressure_systolic, blood_pressure_diastolic: round.blood_pressure_diastolic, heart_rate: round.heart_rate, respiratory_rate: round.respiratory_rate, oxygen_saturation: round.oxygen_saturation, pain_level: round.pain_level, assessment_notes: round.assessment_notes || '' });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: RoundUpdate = { temperature: form.temperature, blood_pressure_systolic: form.blood_pressure_systolic, blood_pressure_diastolic: form.blood_pressure_diastolic, heart_rate: form.heart_rate, respiratory_rate: form.respiratory_rate, oxygen_saturation: form.oxygen_saturation, pain_level: form.pain_level, assessment_notes: form.assessment_notes || null };
        await update_round(editItem.id, updateData);
        setToast('Round updated successfully');
      } else {
        await create_round({ ...form, round_time: new Date(form.round_time).toISOString(), assessment_notes: form.assessment_notes || null });
        setToast('Round documented successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this round?')) return;
    try {
      await delete_round(id);
      setToast('Round deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Round>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'nurse_name', header: 'Nurse' },
    { key: 'round_time', header: 'Time', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'temperature', header: 'Temp', render: (v) => v ? `${v}°F` : '-' },
    { key: 'heart_rate', header: 'HR', render: (v) => v ? `${v}` : '-' },
    { key: 'blood_pressure_systolic', header: 'BP', render: (_, row) => row.blood_pressure_systolic ? `${row.blood_pressure_systolic}/${row.blood_pressure_diastolic}` : '-' },
    { key: 'oxygen_saturation', header: 'SpO2', render: (v) => v ? `${v}%` : '-' },
    { key: 'has_alerts', header: 'Alert', render: (v) => v ? <span className="alert-icon">⚠️</span> : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Nurse Rounds</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Document Round</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Patient</label>
          <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value, page: 1 }))}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Date</label>
          <input className="filter-input" type="date" value={filters.date || ''} onChange={e => setFilters(f => ({ ...f, date: e.target.value, page: 1 }))} />
        </div>
        <div className="filter-checkbox">
          <input type="checkbox" id="alerts" checked={filters.has_alerts === true} onChange={e => setFilters(f => ({ ...f, has_alerts: e.target.checked ? true : undefined, page: 1 }))} />
          <label htmlFor="alerts">Alerts Only</label>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={rounds} columns={columns} keyExtractor={r => r.id} />
            <div className="pagination">
              <span className="pagination-info">Showing {rounds.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={rounds.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Round' : 'Document Round'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Patient</label>
                <select className="form-select" value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} disabled={!!editItem}>
                  <option value="">Select Patient</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Nurse Name</label>
                <input className="form-input" value={form.nurse_name} onChange={e => setForm({ ...form, nurse_name: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Round Time</label>
                <input className="form-input" type="datetime-local" value={form.round_time} onChange={e => setForm({ ...form, round_time: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label">Temperature (°F)</label>
                <input className="form-input" type="number" step="0.1" value={form.temperature ?? ''} onChange={e => setForm({ ...form, temperature: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">BP Systolic</label>
                  <input className="form-input" type="number" value={form.blood_pressure_systolic ?? ''} onChange={e => setForm({ ...form, blood_pressure_systolic: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">BP Diastolic</label>
                  <input className="form-input" type="number" value={form.blood_pressure_diastolic ?? ''} onChange={e => setForm({ ...form, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Heart Rate (bpm)</label>
                <input className="form-input" type="number" value={form.heart_rate ?? ''} onChange={e => setForm({ ...form, heart_rate: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Respiratory Rate</label>
                <input className="form-input" type="number" value={form.respiratory_rate ?? ''} onChange={e => setForm({ ...form, respiratory_rate: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Oxygen Saturation (%)</label>
                <input className="form-input" type="number" value={form.oxygen_saturation ?? ''} onChange={e => setForm({ ...form, oxygen_saturation: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Pain Level (0-10)</label>
                <select className="form-select" value={form.pain_level ?? ''} onChange={e => setForm({ ...form, pain_level: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Select</option>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assessment Notes</label>
                <textarea className="form-textarea" value={form.assessment_notes || ''} onChange={e => setForm({ ...form, assessment_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}