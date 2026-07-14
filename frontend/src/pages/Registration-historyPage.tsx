import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_patient_history, get_patient } from '../api-client';
import type { AuditLogResponse, PatientResponse } from '../types';

export default function RegistrationHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [history, setHistory] = useState<AuditLogResponse[]>([]);
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id, page]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const [historyResponse, patientResponse] = await Promise.all([
        get_patient_history(id, { page, page_size: 10 }),
        get_patient(id)
      ]);
      setHistory(historyResponse.data);
      setTotalPages(historyResponse.pagination.total_pages);
      setPatient(patientResponse);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const formatChanges = (changes: Record<string, unknown>) => {
    const entries = Object.entries(changes);
    if (entries.length === 0) return 'No changes recorded';
    
    return entries.map(([key, value]) => {
      if (typeof value === 'object' && value !== null && 'old' in value && 'new' in value) {
        const change = value as { old: unknown; new: unknown };
        return `${key}: ${String(change.old)} → ${String(change.new)}`;
      }
      return `${key}: ${String(value)}`;
    }).join(', ');
  };

  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (value) => new Date(value as string).toLocaleString()
    },
    {
      key: 'action',
      header: 'Action',
      render: (value) => (
        <span className={`status-badge ${value === 'created' ? 'status-active' : value === 'updated' ? 'status-inactive' : 'status-discharged'}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'performed_by', header: 'Performed By' },
    {
      key: 'performed_by_role',
      header: 'Role',
      render: (value) => value ? (
        <span className={`role-badge role-${value}`}>
          {String(value)}
        </span>
      ) : '-'
    },
    {
      key: 'field_changes',
      header: 'Changes',
      render: (value) => (
        <div className="truncate" style={{ maxWidth: '300px' }} title={formatChanges(value as Record<string, unknown>)}>
          {formatChanges(value as Record<string, unknown>)}
        </div>
      )
    }
  ];

  if (!id) {
    return <div className="error">Patient ID is required</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Registration History</h1>
          {patient && (
            <p className="text-sm" style={{ color: 'var(--gray-600)', marginTop: '0.5rem' }}>
              Patient: {patient.first_name} {patient.last_name} (MRN: {patient.mrn})
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate(`/patients/${id}`)} className="btn btn-secondary">
            Back to Patient
          </button>
          <button onClick={loadData} className="btn btn-secondary">
            Refresh
          </button>
        </div>
      </div>

      <DataTable
        data={history}
        columns={columns}
        loading={loading}
        emptyMessage="No history records found."
      />

      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">
            Page {page} of {totalPages}
          </div>
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
            className="btn btn-sm btn-secondary"
          >
            Previous
          </button>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page === totalPages}
            className="btn btn-sm btn-secondary"
          >
            Next
          </button>
        </div>
      )}

      {toast && (
        <div className={`toast error`}>
          {toast}
        </div>
      )}
    </div>
  );
}