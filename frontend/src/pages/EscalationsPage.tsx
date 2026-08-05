import { useState, useEffect } from 'react';
import { get_escalations, update_escalation } from '../api-client';
import { DataTable, type Column } from '../components/DataTable';
import type { EscalationResponse, EscalationListParams, EscalationStatus } from '../types';
import { ESCALATION_STATUS_OPTIONS } from '../types';

export function EscalationsPage() {
  const [escalations, setEscalations] = useState<EscalationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EscalationListParams>({});
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [selectedEscalation, setSelectedEscalation] = useState<EscalationResponse | null>(null);
  const [notes, setNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadEscalations = async () => {
    setLoading(true);
    try {
      const data = await get_escalations(filters);
      setEscalations(data.escalations);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEscalations();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof EscalationListParams, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleAcknowledge = async (escalation: EscalationResponse) => {
    setProcessingId(escalation.id);
    try {
      const updated = await update_escalation(escalation.id, { status: 'acknowledged' });
      setEscalations(prev => prev.map(esc => esc.id === updated.id ? updated : esc));
      setToast('Escalation acknowledged');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleResolve = (escalation: EscalationResponse) => {
    setSelectedEscalation(escalation);
    setNotes('');
    setShowNotesModal(true);
  };

  const submitResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEscalation) return;
    
    setProcessingId(selectedEscalation.id);
    try {
      const updated = await update_escalation(selectedEscalation.id, { 
        status: 'resolved', 
        notes: notes || undefined 
      });
      setEscalations(prev => prev.map(esc => esc.id === updated.id ? updated : esc));
      setShowNotesModal(false);
      setSelectedEscalation(null);
      setNotes('');
      setToast('Escalation resolved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status: EscalationStatus) => {
    const classes = {
      pending: 'badge-warning',
      acknowledged: 'badge-primary',
      resolved: 'badge-success',
    };
    return <span className={`badge ${classes[status]}`}>{status}</span>;
  };

  const getLevelBadge = (level: number) => {
    const classes = {
      1: 'badge-warning',
      2: 'badge-warning',
      3: 'badge-danger',
      4: 'badge-danger',
    };
    return <span className={`badge ${classes[level as keyof typeof classes]}`}>Level {level}</span>;
  };

  const columns: Column<EscalationResponse>[] = [
    { key: 'escalation_level', header: 'Level', render: (value) => getLevelBadge(value as number) },
    { key: 'employee_name', header: 'Employee' },
    { key: 'course_name', header: 'Course' },
    { key: 'manager_email', header: 'Manager' },
    { key: 'escalated_date', header: 'Escalated' },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(value as EscalationStatus) },
    {
      key: 'days_overdue',
      header: 'Days Overdue',
      render: (value) => <span className="overdue-text">{value}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          {row.status === 'pending' && (
            <>
              <button 
                onClick={() => handleAcknowledge(row)} 
                className="btn btn-sm btn-warning"
                disabled={processingId === row.id}
              >
                {processingId === row.id ? 'Processing...' : 'Acknowledge'}
              </button>
              <button 
                onClick={() => handleResolve(row)} 
                className="btn btn-sm btn-success"
                disabled={processingId === row.id}
              >
                Resolve
              </button>
            </>
          )}
          {row.status === 'acknowledged' && (
            <button 
              onClick={() => handleResolve(row)} 
              className="btn btn-sm btn-success"
              disabled={processingId === row.id}
            >
              {processingId === row.id ? 'Processing...' : 'Resolve'}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Escalations</h1>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Escalation Level</label>
          <select
            className="form-control"
            value={filters.escalation_level || ''}
            onChange={(e) => handleFilterChange('escalation_level', e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">All levels</option>
            <option value={1}>Level 1</option>
            <option value={2}>Level 2</option>
            <option value={3}>Level 3</option>
            <option value={4}>Level 4</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Manager Email</label>
          <input
            type="email"
            className="form-control"
            placeholder="Filter by manager email"
            value={filters.manager_email || ''}
            onChange={(e) => handleFilterChange('manager_email', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-control"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All statuses</option>
            {ESCALATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : error ? (
        <div className="error-message">Error: {error}</div>
      ) : (
        <DataTable data={escalations} columns={columns} />
      )}

      {showNotesModal && selectedEscalation && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Resolve Escalation</h3>
              <button className="modal-close" onClick={() => setShowNotesModal(false)}>×</button>
            </div>
            <form onSubmit={submitResolve}>
              <div className="modal-body">
                <p><strong>Employee:</strong> {selectedEscalation.employee_name}</p>
                <p><strong>Course:</strong> {selectedEscalation.course_name}</p>
                <p><strong>Days Overdue:</strong> {selectedEscalation.days_overdue}</p>
                <div className="form-group">
                  <label className="form-label">Resolution Notes</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional notes about the resolution..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowNotesModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={processingId === selectedEscalation.id}>
                  {processingId === selectedEscalation.id ? 'Resolving...' : 'Resolve'}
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