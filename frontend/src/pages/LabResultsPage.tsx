import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_lab_results, create_lab_result, update_lab_result, get_patients, get_staff } from '../api-client';
import type { LabResultResponse, LabResultRequest, LabResultListParams, PatientResponse, StaffResponse } from '../types';
import { LAB_RESULT_STATUS_OPTIONS } from '../types';

export default function LabResultsPage() {
  const navigate = useNavigate();
  const [labResults, setLabResults] = useState<LabResultResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<LabResultListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingResult, setEditingResult] = useState<LabResultResponse | null>(null);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [doctors, setDoctors] = useState<StaffResponse[]>([]);
  const [form, setForm] = useState<LabResultRequest>({
    patient_id: '',
    ordered_by: '',
    test_type: '',
    test_description: '',
    specimen_type: '',
    collection_date: '',
    results: '',
    reference_range: '',
    abnormal_flag: false,
    notes: '',
    status: 'pending'
  });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadLabResults = async (params: LabResultListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_lab_results({ ...params, page });
      setLabResults(response.results);
      setTotal(response.total);
    } catch (error) {
      setToast((error as Error).message);
    }
    setLoading(false);
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 1000 });
      setPatients(response.patients);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadDoctors = async () => {
    try {
      const response = await get_staff({ page_size: 1000 });
      setDoctors(response.staff.filter(s => s.role === 'doctor' || s.role === 'lab_tech'));
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadLabResults(filters);
  }, [filters, page]);

  useEffect(() => {
    loadPatients();
    loadDoctors();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof LabResultListParams, value: string | boolean) => {
    if (key === 'test_type') {
      if (debounceTimer) clearTimeout(debounceTimer);
      setDebounceTimer(setTimeout(() => {
        setFilters(prev => ({ ...prev, [key]: value === true ? undefined : value || undefined }));
        setPage(1);
      }, 500));
    } else {
      setFilters(prev => ({ ...prev, [key]: value || undefined }));
      setPage(1);
    }
  };

  const handleCreateResult = () => {
    setEditingResult(null);
    setForm({
      patient_id: '',
      ordered_by: '',
      test_type: '',
      test_description: '',
      specimen_type: '',
      collection_date: '',
      results: '',
      reference_range: '',
      abnormal_flag: false,
      notes: '',
      status: 'pending'
    });
    setShowModal(true);
  };

  const handleEditResult = (result: LabResultResponse) => {
    setEditingResult(result);
    setForm({
      patient_id: result.patient_id,
      ordered_by: result.ordered_by,
      test_type: result.test_type,
      test_description: result.test_description || '',
      specimen_type: result.specimen_type || '',
      collection_date: result.collection_date || '',
      results: result.results || '',
      reference_range: result.reference_range || '',
      abnormal_flag: result.abnormal_flag,
      notes: result.notes || '',
      status: result.status
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingResult) {
        const updated = await update_lab_result(editingResult.id, form);
        setLabResults(prev => prev.map(r => r.id === updated.id ? updated : r));
        setToast('Lab result updated successfully');
      } else {
        const created = await create_lab_result(form);
        setLabResults(prev => [created, ...prev]);
        setToast('Lab result created successfully');
      }
      setShowModal(false);
    } catch (error) {
      setToast((error as Error).message);
    }
    setSubmitting(false);
  };

  const handleStatusChange = async (result: LabResultResponse, status: string) => {
    try {
      const updated = await update_lab_result(result.id, { 
        ...result, 
        status: status as 'pending' | 'completed' | 'cancelled'
      });
      setLabResults(prev => prev.map(r => r.id === updated.id ? updated : r));
      setToast('Status updated');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<LabResultResponse>[] = [
    { key: 'test_id', header: 'Test ID' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'test_type', header: 'Test Type' },
    {
      key: 'collection_date',
      header: 'Collection Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : ''
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${value}`}
        >
          {LAB_RESULT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      )
    },
    {
      key: 'abnormal_flag',
      header: 'Abnormal',
      render: (value) => (
        <span className={`abnormal-indicator abnormal-${value}`}>
          {value ? '⚠️ Abnormal' : '✓ Normal'}
        </span>
      )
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
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => handleEditResult(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => navigate(`/lab-results/${row.id}`)}
          >
            View Details
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Lab Results</h1>
        <button className="btn btn-primary" onClick={handleCreateResult}>
          + Order Test
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Patient Name</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by patient name"
            onChange={(e) => handleFilterChange('patient_id', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Test Type</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by test type"
            onChange={(e) => handleFilterChange('test_type', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {LAB_RESULT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-input"
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-input"
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-checkbox">
            <input
              type="checkbox"
              onChange={(e) => handleFilterChange('status', e.target.checked ? 'abnormal' : '')}
            />
            Abnormal Only
          </label>
        </div>
      </div>

      <DataTable data={labResults} columns={columns} loading={loading} />

      <div className="pagination">
        <div className="pagination-info">
          Showing {labResults.length} of {total} lab results
        </div>
        <div className="pagination-controls">
          <button 
            className="btn btn-secondary" 
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
          >
            Previous
          </button>
          <span>Page {page}</span>
          <button 
            className="btn btn-secondary" 
            disabled={labResults.length < 20}
            onClick={() => setPage(p => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingResult ? 'Edit Lab Result' : 'Order Test'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select
                      className="form-select"
                      required
                      value={form.patient_id}
                      onChange={(e) => setForm(prev => ({ ...prev, patient_id: e.target.value }))}
                    >
                      <option value="">Select Patient</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ordered By *</label>
                    <select
                      className="form-select"
                      required
                      value={form.ordered_by}
                      onChange={(e) => setForm(prev => ({ ...prev, ordered_by: e.target.value }))}
                    >
                      <option value="">Select Doctor/Lab Tech</option>
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>{d.first_name} {d.last_name} ({d.role})</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Type *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.test_type}
                      onChange={(e) => setForm(prev => ({ ...prev, test_type: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specimen Type</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.specimen_type}
                      onChange={(e) => setForm(prev => ({ ...prev, specimen_type: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Collection Date</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={form.collection_date}
                      onChange={(e) => setForm(prev => ({ ...prev, collection_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reference Range</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.reference_range}
                      onChange={(e) => setForm(prev => ({ ...prev, reference_range: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Test Description</label>
                    <textarea
                      className="form-textarea"
                      value={form.test_description}
                      onChange={(e) => setForm(prev => ({ ...prev, test_description: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Results</label>
                    <textarea
                      className="form-textarea"
                      value={form.results}
                      onChange={(e) => setForm(prev => ({ ...prev, results: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={form.notes}
                      onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-checkbox">
                      <input
                        type="checkbox"
                        checked={form.abnormal_flag}
                        onChange={(e) => setForm(prev => ({ ...prev, abnormal_flag: e.target.checked }))}
                      />
                      Abnormal Flag
                    </label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : (editingResult ? 'Update' : 'Order')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </>
  );
}