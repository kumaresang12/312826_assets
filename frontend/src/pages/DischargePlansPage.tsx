import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { DischargePlanResponse, DischargePlanRequest, DischargePlanListParams, PatientResponse, DischargeStatus } from '../types';
import { get_discharge_plans, create_discharge_plan, update_discharge_plan, get_patients } from '../api-client';
import { DISCHARGE_DESTINATION_OPTIONS, DISCHARGE_STATUS_OPTIONS } from '../types';

export default function DischargePlansPage() {
  const [dischargePlans, setDischargePlans] = useState<DischargePlanResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<DischargePlanResponse | null>(null);
  const [filters, setFilters] = useState<DischargePlanListParams>({});
  const [form, setForm] = useState<DischargePlanRequest>({
    patient_id: '',
    admission_id: null,
    discharge_destination: 'home',
    target_discharge_date: null,
    discharge_barriers: null,
    post_discharge_needs: null,
    discharge_medications: null,
    follow_up_appointments: null,
    discharge_instructions: null,
    transportation_arranged: false,
    equipment_needed: null,
    plan_notes: null,
  });

  const loadDischargePlans = async (params: DischargePlanListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_discharge_plans(params);
      setDischargePlans(response.discharge_plans);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 });
      setPatients(response.patients);
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  };

  useEffect(() => {
    loadDischargePlans(filters);
  }, [filters]);

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setEditingPlan(null);
    setForm({
      patient_id: '',
      admission_id: null,
      discharge_destination: 'home',
      target_discharge_date: null,
      discharge_barriers: null,
      post_discharge_needs: null,
      discharge_medications: null,
      follow_up_appointments: null,
      discharge_instructions: null,
      transportation_arranged: false,
      equipment_needed: null,
      plan_notes: null,
    });
    setShowModal(true);
  };

  const handleEdit = (plan: DischargePlanResponse) => {
    setEditingPlan(plan);
    setForm({
      patient_id: plan.patient_id,
      admission_id: plan.admission_id,
      discharge_destination: plan.discharge_destination,
      target_discharge_date: plan.target_discharge_date,
      discharge_barriers: plan.discharge_barriers,
      post_discharge_needs: plan.post_discharge_needs,
      discharge_medications: plan.discharge_medications,
      follow_up_appointments: plan.follow_up_appointments,
      discharge_instructions: plan.discharge_instructions,
      transportation_arranged: plan.transportation_arranged,
      equipment_needed: plan.equipment_needed,
      plan_notes: plan.plan_notes,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPlan) {
        const updated = await update_discharge_plan(editingPlan.id, form);
        setDischargePlans(dischargePlans.map(p => p.id === updated.id ? updated : p));
        setToast('Discharge plan updated successfully');
      } else {
        const created = await create_discharge_plan(form);
        setDischargePlans([created, ...dischargePlans]);
        setToast('Discharge plan created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'draft': return 'badge-secondary';
      case 'in_progress': return 'badge-info';
      case 'ready': return 'badge-success';
      case 'completed': return 'badge-secondary';
      default: return 'badge-secondary';
    }
  };

  const columns: Column<DischargePlanResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    {
      key: 'target_discharge_date',
      header: 'Target Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'discharge_destination',
      header: 'Destination',
      render: (value) => String(value).replace('_', ' ').toUpperCase()
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${getStatusBadgeClass(String(value))}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { key: 'created_by', header: 'Created By' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleEdit(row)}>
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Discharge Planning</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={handleCreate}>
            + New Discharge Plan
          </button>
          <button className="icon-btn" onClick={() => loadDischargePlans(filters)}>
            🔄
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value as DischargeStatus) || undefined })}
          >
            <option value="">All Statuses</option>
            {DISCHARGE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ').toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable 
          data={dischargePlans}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No discharge plans found"
        />
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content" style={{ maxWidth: '800px' }}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingPlan ? 'Edit Discharge Plan' : 'New Discharge Plan'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select
                      className="form-select"
                      value={form.patient_id}
                      onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name} ({patient.mrn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Discharge Destination *</label>
                    <select
                      className="form-select"
                      value={form.discharge_destination}
                      onChange={(e) => setForm({ ...form, discharge_destination: e.target.value as any })}
                      required
                    >
                      {DISCHARGE_DESTINATION_OPTIONS.map(dest => (
                        <option key={dest} value={dest}>
                          {dest.replace('_', ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Target Discharge Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.target_discharge_date || ''}
                      onChange={(e) => setForm({ ...form, target_discharge_date: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      <input
                        type="checkbox"
                        checked={form.transportation_arranged}
                        onChange={(e) => setForm({ ...form, transportation_arranged: e.target.checked })}
                      />
                      Transportation Arranged
                    </label>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Discharge Instructions</label>
                  <textarea
                    className="form-textarea"
                    value={form.discharge_instructions || ''}
                    onChange={(e) => setForm({ ...form, discharge_instructions: e.target.value || null })}
                    style={{ minHeight: '100px' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Plan Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.plan_notes || ''}
                    onChange={(e) => setForm({ ...form, plan_notes: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPlan ? 'Update' : 'Create'}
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