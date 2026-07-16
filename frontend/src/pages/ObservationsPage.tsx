import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_observations, create_observation, update_observation, delete_observation, get_patients } from '../api-client';
import type { ObservationResponse, ObservationRequest, ObservationListParams, PatientResponse, ObservationType } from '../types';
import { OBSERVATION_TYPE_OPTIONS } from '../types';

export default function ObservationsPage() {
  const [observations, setObservations] = useState<ObservationResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingObservation, setEditingObservation] = useState<ObservationResponse | null>(null);
  const [filters, setFilters] = useState<ObservationListParams>({});
  const [form, setForm] = useState<ObservationRequest>({
    patient_id: '',
    observation_type: 'vital_signs',
    value: ''
  });

  const loadData = async (params: ObservationListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_observations(params);
      setObservations(response.observations);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 });
      setPatients(response.patients);
    } catch (e) {
      console.error('Failed to load patients:', e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadPatients();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (field: keyof ObservationListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingObservation) {
        const updated = await update_observation(editingObservation.id, form);
        setObservations(prev => prev.map(o => o.id === updated.id ? updated : o));
        setToast('Observation updated successfully');
      } else {
        const created = await create_observation(form);
        setObservations(prev => [created, ...prev]);
        setToast('Observation created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this observation?')) return;
    try {
      await delete_observation(id);
      setObservations(prev => prev.filter(o => o.id !== id));
      setToast('Observation deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingObservation(null);
    setForm({
      patient_id: '',
      observation_type: 'vital_signs',
      value: ''
    });
    setShowModal(true);
  };

  const openEditModal = (observation: ObservationResponse) => {
    setEditingObservation(observation);
    setForm({
      patient_id: observation.patient_id,
      observation_type: observation.observation_type,
      code: observation.code || '',
      display: observation.display || '',
      value: observation.value,
      unit: observation.unit || '',
      notes: observation.notes || '',
      recorded_by: observation.recorded_by || '',
      recorded_at: observation.recorded_at || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingObservation(null);
  };

  const getPatientName = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient';
  };

  const columns: Column<ObservationResponse>[] = [
    {
      key: 'patient_id',
      header: 'Patient Name',
      render: (value) => getPatientName(String(value))
    },
    {
      key: 'observation_type',
      header: 'Type',
      render: (value) => (
        <span style={{ textTransform: 'capitalize' }}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'display',
      header: 'Display Name',
      render: (value) => String(value || 'N/A')
    },
    {
      key: 'value',
      header: 'Value + Unit',
      render: (_, row) => `${row.value}${row.unit ? ' ' + row.unit : ''}`
    },
    {
      key: 'recorded_by',
      header: 'Recorded By',
      render: (value) => String(value || 'N/A')
    },
    {
      key: 'recorded_at',
      header: 'Recorded At',
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Clinical Charting</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Observation
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select
            className="select"
            value={filters.patient_id || ''}
            onChange={(e) => handleFilterChange('patient_id', e.target.value)}
          >
            <option value="">All Patients</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.first_name} {patient.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Observation Type</label>
          <select
            className="select"
            value={filters.observation_type || ''}
            onChange={(e) => handleFilterChange('observation_type', e.target.value)}
          >
            <option value="">All Types</option>
            {OBSERVATION_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>
                {type.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input
            type="date"
            className="input"
            value={filters.start_date || ''}
            onChange={(e) => handleFilterChange('start_date', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input
            type="date"
            className="input"
            value={filters.end_date || ''}
            onChange={(e) => handleFilterChange('end_date', e.target.value)}
          />
        </div>
      </div>

      <DataTable
        data={observations}
        columns={columns}
        loading={loading}
        emptyMessage="No observations recorded"
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingObservation ? 'Edit Observation' : 'Add Observation'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">Patient</label>
                    <select
                      className="select"
                      value={form.patient_id}
                      onChange={(e) => setForm(prev => ({ ...prev, patient_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Observation Type</label>
                    <select
                      className="select"
                      value={form.observation_type}
                      onChange={(e) => setForm(prev => ({ ...prev, observation_type: e.target.value as ObservationType }))}
                      required
                    >
                      {OBSERVATION_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Code</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="LOINC code"
                      value={form.code || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, code: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Display Name</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="Human readable name"
                      value={form.display || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, display: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Value</label>
                    <input
                      type="text"
                      className="input"
                      value={form.value}
                      onChange={(e) => setForm(prev => ({ ...prev, value: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="e.g., mmHg, °F, mg/dL"
                      value={form.unit || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, unit: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Recorded By</label>
                    <input
                      type="text"
                      className="input"
                      value={form.recorded_by || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, recorded_by: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Recorded At</label>
                    <input
                      type="datetime-local"
                      className="input"
                      value={form.recorded_at || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, recorded_at: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Notes</label>
                    <textarea
                      className="input"
                      rows={3}
                      value={form.notes || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingObservation ? 'Update' : 'Create'}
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