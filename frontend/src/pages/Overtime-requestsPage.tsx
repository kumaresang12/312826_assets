import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_overtime_requests, create_overtime_request, update_overtime_request, get_employees } from '../api-client';
import type { 
  OvertimeRequestResponse, 
  OvertimeRequestListParams, 
  CreateOvertimeRequestInput,
  EmployeeResponse,
  OvertimeStatus,
  OvertimeUrgency 
} from '../types';
import { OVERTIME_STATUS_OPTIONS, OVERTIME_URGENCY_OPTIONS } from '../types';

function OvertimeRequestsPage() {
  const [requests, setRequests] = useState<OvertimeRequestResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<OvertimeRequestListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreateOvertimeRequestInput>({
    employee_id: '',
    request_date: '',
    overtime_hours: 0,
    reason: '',
    urgency: 'medium'
  });
  const [toast, setToast] = useState<string | null>(null);
  const [approving, setApproving] = useState<string | null>(null);

  const loadRequests = async (params: OvertimeRequestListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_overtime_requests(params);
      setRequests(response.requests);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const response = await get_employees({ page_size: 1000 });
      setEmployees(response.employees);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadRequests(filters);
  }, [filters]);

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleFilterChange = (key: keyof OvertimeRequestListParams, value: string | string[]) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_overtime_request(form);
      setRequests(prev => [created, ...prev]);
      setToast('Overtime request submitted successfully');
      setShowModal(false);
      resetForm();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      setApproving(id);
      const updated = await update_overtime_request(id, { status: 'approved' });
      setRequests(prev => prev.map(req => req.id === updated.id ? updated : req));
      setToast('Overtime request approved');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setApproving(null);
    }
  };

  const handleReject = async (id: string) => {
    if (window.confirm('Are you sure you want to reject this overtime request?')) {
      try {
        setApproving(id);
        const updated = await update_overtime_request(id, { status: 'rejected' });
        setRequests(prev => prev.map(req => req.id === updated.id ? updated : req));
        setToast('Overtime request rejected');
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setApproving(null);
      }
    }
  };

  const resetForm = () => {
    setForm({
      employee_id: '',
      request_date: '',
      overtime_hours: 0,
      reason: '',
      urgency: 'medium'
    });
  };

  const getStatusPill = (status: OvertimeStatus) => {
    const colors: Record<OvertimeStatus, string> = {
      pending: 'pill-yellow',
      approved: 'pill-green',
      rejected: 'pill-red'
    };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };

  const getUrgencyPill = (urgency: OvertimeUrgency) => {
    const colors: Record<OvertimeUrgency, string> = {
      low: 'pill-gray',
      medium: 'pill-blue',
      high: 'pill-red'
    };
    return <span className={`pill ${colors[urgency]}`}>{urgency}</span>;
  };

  const columns: Column<OvertimeRequestResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'request_date', header: 'Date' },
    { 
      key: 'overtime_hours', 
      header: 'Hours',
      render: (value) => Number(value).toFixed(2)
    },
    { key: 'reason', header: 'Reason' },
    { 
      key: 'urgency', 
      header: 'Urgency',
      render: (value) => getUrgencyPill(value as OvertimeUrgency)
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(value as OvertimeStatus)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {row.status === 'pending' && (
            <>
              <button 
                className="btn btn-sm btn-success" 
                onClick={() => handleApprove(row.id)}
                disabled={approving === row.id}
              >
                {approving === row.id ? 'Approving...' : 'Approve'}
              </button>
              <button 
                className="btn btn-sm btn-danger" 
                onClick={() => handleReject(row.id)}
                disabled={approving === row.id}
              >
                {approving === row.id ? 'Rejecting...' : 'Reject'}
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Overtime Requests</h1>
        <p className="page-subtitle">Submit and manage overtime requests</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Overtime Requests</h2>
            <button 
              className="btn btn-primary" 
              onClick={() => { resetForm(); setShowModal(true); }}
            >
              + Request Overtime
            </button>
          </div>
        </div>

        <div className="card-content">
          <div className="filters-row">
            <div className="filter-group">
              <label className="filter-label">Employee</label>
              <select
                className="form-select"
                value={filters.employee_id || ''}
                onChange={(e) => handleFilterChange('employee_id', e.target.value)}
              >
                <option value="">All Employees</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="form-select"
                value={filters.status?.[0] || ''}
                onChange={(e) => handleFilterChange('status', e.target.value ? [e.target.value as OvertimeStatus] : [])}
              >
                <option value="">All Statuses</option>
                {OVERTIME_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>

          <DataTable
            data={requests}
            columns={columns}
            loading={loading}
            emptyMessage="No overtime requests found."
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Request Overtime</h3>
              <button 
                className="modal-close" 
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Employee *</label>
                  <select
                    className="form-select"
                    required
                    value={form.employee_id}
                    onChange={(e) => setForm(prev => ({ ...prev, employee_id: e.target.value }))}
                  >
                    <option value="">Select Employee</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Request Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={form.request_date}
                    onChange={(e) => setForm(prev => ({ ...prev, request_date: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Overtime Hours *</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.25"
                    className="form-input"
                    required
                    value={form.overtime_hours}
                    onChange={(e) => setForm(prev => ({ ...prev, overtime_hours: Number(e.target.value) }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={form.reason}
                    onChange={(e) => setForm(prev => ({ ...prev, reason: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Urgency *</label>
                  <select
                    className="form-select"
                    required
                    value={form.urgency}
                    onChange={(e) => setForm(prev => ({ ...prev, urgency: e.target.value as OvertimeUrgency }))}
                  >
                    {OVERTIME_URGENCY_OPTIONS.map(urgency => (
                      <option key={urgency} value={urgency}>{urgency}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default OvertimeRequestsPage;